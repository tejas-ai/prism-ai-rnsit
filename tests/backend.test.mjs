import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, unlinkSync, rmdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/app.mjs";
import { migratePlatform, eventPhase, isPublished } from "../server/domain.mjs";
import { publishBuild } from "../scripts/build.mjs";
import { mkdir, mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { resolve, relative } from "node:path";

async function fixture(t, overrides = {}) {
  const adminEmail = "admin@example.test",
    adminPassword = randomUUID() + "!";
  const app = createApp({
    seed: false,
    adminEmail,
    adminPassword,
    authRateLimit: 1000,
    rateLimit: 5000,
    ...overrides,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    await new Promise((r) => server.close(r));
    app.locals.close();
  });
  function client() {
    let cookie = "";
    return {
      get cookie() {
        return cookie;
      },
      set cookie(v) {
        cookie = v;
      },
      async request(
        path,
        body,
        method = body === undefined ? "GET" : "POST",
        extra = {},
      ) {
        const res = await fetch(origin + path, {
          method,
          headers: {
            Origin: overrides.appOrigin || origin,
            ...(body !== undefined
              ? { "Content-Type": "application/json" }
              : {}),
            ...(cookie ? { Cookie: cookie } : {}),
            ...extra,
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        const data = await res.json();
        const set = res.headers.get("set-cookie");
        if (set) cookie = set.split(";")[0];
        return { status: res.status, data, headers: res.headers };
      },
    };
  }
  const admin = client();
  assert.equal(
    (
      await admin.request("/api/auth/login", {
        email: adminEmail,
        password: adminPassword,
      })
    ).status,
    200,
  );
  async function member(name = "QA Member", secret = randomUUID() + "!") {
    const c = client();
    const email = `${randomUUID()}@example.test`;
    const result = await c.request("/api/auth/register", {
      name,
      email,
      password: secret,
      role: "admin",
      points: 9999,
    });
    assert.equal(result.status, 201);
    return Object.assign(c, {
      user: result.data.user,
      email,
      password: secret,
    });
  }
  async function content(collection, record) {
    const result = await admin.request(`/api/admin/content/${collection}`, {
      title: "QA item",
      description: "Test content only",
      category: "Testing",
      ...record,
    });
    assert.equal(result.status, 201, JSON.stringify(result.data));
    return result.data.record;
  }
  return { app, origin, client, admin, member, content };
}
const future = () => new Date(Date.now() + 86400000 * 30).toISOString();

test("publication gates hide drafts, future schedules and expired records from public content and actions", async (t) => {
  const f = await fixture(t),
    student = await f.member();
  assert.equal(
    (
      await f.admin.request("/api/admin/content/events", {
        title: "Ambiguous time",
        description: "A timestamp without a timezone should not be accepted.",
        category: "Testing",
        startsAt: "2026-11-01T10:00:00",
      })
    ).status,
    400,
  );
  const draft = await f.content("events", {
    publicationStatus: "draft",
    startsAt: future(),
  });
  const scheduled = await f.content("announcements", {
    publicationStatus: "published",
    publishAt: future(),
  });
  await f.content("announcements", {
    publicationStatus: "published",
    expiresAt: new Date(Date.now() - 1000).toISOString(),
  });
  const live = await f.content("events", {
    status: "upcoming",
    startsAt: new Date(Date.now() - 1000).toISOString(),
    endsAt: future(),
  });
  const closed = await f.content("events", {
    startsAt: future(),
    registrationDeadline: new Date(Date.now() - 1000).toISOString(),
  });
  const content = (await f.client().request("/api/content")).data;
  assert.equal(
    content.events.some((item) => item.id === draft.id),
    false,
  );
  assert.equal(content.announcements.length, 0);
  assert.equal(
    content.events.find((item) => item.id === live.id).status,
    "ongoing",
  );
  assert.equal(
    (await student.request(`/api/events/${draft.id}/register`, {})).status,
    404,
  );
  assert.equal(
    (await student.request(`/api/events/${closed.id}/register`, {})).status,
    409,
  );
  await f.admin.request(
    `/api/admin/content/announcements/${scheduled.id}`,
    { publishAt: new Date(Date.now() - 1000).toISOString() },
    "PATCH",
  );
  assert.equal(
    (await f.client().request("/api/content")).data.announcements.length,
    1,
  );
  assert.equal(
    eventPhase(
      {
        startsAt: "2026-10-01T09:00:00+05:30",
        endsAt: "2026-10-01T10:00:00+05:30",
      },
      Date.parse("2026-10-01T09:30:00+05:30"),
    ),
    "ongoing",
  );
  assert.equal(
    eventPhase({ status: "cancelled", startsAt: future() }),
    "cancelled",
  );
  assert.equal(
    isPublished({ publicationStatus: "published", status: "archived" }),
    false,
  );
});

test("legacy migration preserves pre-ledger balances without inventing evidence or awarding them twice", async (t) => {
  const f = await fixture(t),
    student = await f.member();
  const db = f.app.locals.db;
  db.prepare("UPDATE users SET points=175 WHERE id=?").run(student.user.id);
  db.prepare("DELETE FROM schema_migrations WHERE version=?").run(
    "2026-10-platform-workflows-v1",
  );
  migratePlatform(db);
  migratePlatform(db);
  const me = (await student.request("/api/me")).data;
  assert.equal(me.user.points, 175);
  assert.equal(me.pointsLedger.length, 1);
  assert.equal(me.pointsLedger[0].delta, 175);
  assert.equal(me.pointsLedger[0].evidence_url, "");
  assert.match(me.pointsLedger[0].reason, /historical evidence not supplied/);
});

test("student projects stay private until admin review and can be unpublished without losing the submission", async (t) => {
  const f = await fixture(t),
    a = await f.member(),
    b = await f.member();
  const body = {
    title: "Accessible research assistant",
    description: "A student prototype with documented sources and limitations.",
    category: "AI Agents",
    problem:
      "Students need to navigate many different campus knowledge sources.",
    solution:
      "An accessible retrieval interface with attribution and evaluation.",
    technologies: "Python, React",
    team: "Test student",
    github: "https://example.test/project",
  };
  assert.equal(
    (await f.client().request("/api/projects/submit", body)).status,
    401,
  );
  const result = await a.request("/api/projects/submit", body);
  assert.equal(result.status, 201);
  const id = result.data.projectSubmission.id;
  assert.equal((await a.request("/api/projects/submit", body)).status, 409);
  assert.equal(
    (await f.client().request("/api/content")).data.projects.length,
    0,
  );
  assert.equal((await b.request("/api/projects/mine")).data.projects.length, 0);
  assert.equal(
    (
      await a.request(
        `/api/admin/projects/${id}`,
        { status: "approved" },
        "PATCH",
      )
    ).status,
    403,
  );
  const approved = await f.admin.request(
    `/api/admin/projects/${id}`,
    { status: "approved", note: "Evidence and contributor names reviewed." },
    "PATCH",
  );
  assert.equal(approved.status, 200);
  assert.equal(
    (await f.client().request("/api/content")).data.projects[0].approvalStatus,
    "approved",
  );
  await f.admin.request(
    `/api/admin/projects/${id}`,
    { status: "rejected", note: "Withdrawn pending a correction." },
    "PATCH",
  );
  assert.equal(
    (await f.client().request("/api/content")).data.projects.length,
    0,
  );
  assert.equal(
    (await a.request("/api/projects/mine")).data.projects[0].status,
    "rejected",
  );
});

test("verified XP ledger supports idempotent awards, consent, configurable levels, single reversals and safe migration reruns", async (t) => {
  const f = await fixture(t),
    student = await f.member();
  const body = {
    userId: student.user.id,
    points: 300,
    category: "Projects",
    evidenceUrl: "https://example.test/evidence",
    reason: "Reviewed the project evidence and contributor credit.",
    idempotencyKey: randomUUID(),
  };
  assert.equal((await student.request("/api/admin/points", body)).status, 403);
  const first = await f.admin.request("/api/admin/points", body);
  assert.equal(first.status, 200);
  const second = await f.admin.request("/api/admin/points", body);
  assert.equal(first.data.entry.id, second.data.entry.id);
  assert.equal((await student.request("/api/me")).data.user.points, 300);
  assert.equal(
    (await f.client().request("/api/leaderboard")).data.members.length,
    0,
  );
  await student.request("/api/profile", { leaderboardVisible: true }, "PATCH");
  const board = (await f.client().request("/api/leaderboard")).data.members;
  assert.equal(board[0].points, 300);
  assert.equal(board[0].email, undefined);
  await f.admin.request(
    "/api/admin/gamification",
    { thresholds: [0, 100, 200, 300] },
    "PATCH",
  );
  assert.equal(
    (await student.request("/api/me")).data.user.rank,
    "Prompt Master",
  );
  migratePlatform(f.app.locals.db);
  assert.equal((await student.request("/api/me")).data.pointsLedger.length, 1);
  const reversePath = `/api/admin/points/${first.data.entry.id}/reverse`;
  assert.equal(
    (
      await f.admin.request(reversePath, {
        reason: "Correction requested after the evidence was withdrawn.",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await f.admin.request(reversePath, {
        reason: "Repeated correction should not modify the balance.",
      })
    ).status,
    409,
  );
  const me = (await student.request("/api/me")).data;
  assert.equal(me.user.points, 0);
  assert.equal(me.pointsLedger.length, 2);
  assert.equal(
    me.pointsLedger.reduce((sum, entry) => sum + entry.delta, 0),
    0,
  );
  assert.equal(
    (await f.admin.request("/api/admin/audit")).data.entries.some(
      (entry) => entry.action === "reverse_points",
    ),
    true,
  );
});

test("community edits enforce ownership and reports are visible only to moderators", async (t) => {
  const f = await fixture(t),
    a = await f.member(),
    b = await f.member();
  const created = await a.request("/api/community", {
    title: "Find a research collaborator",
    body: "A project idea with a documented evaluation plan.",
    category: "Collaboration",
  });
  const id = created.data.post.id;
  assert.equal(
    (
      await b.request(
        `/api/community/${id}`,
        { title: "Unauthorized replacement" },
        "PATCH",
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await a.request(
        `/api/community/${id}`,
        { title: "Find a project collaborator" },
        "PATCH",
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await b.request(`/api/community/${id}/report`, {
        reason: "Please review this discussion for attribution.",
      })
    ).status,
    201,
  );
  assert.equal((await a.request("/api/admin/reports")).status, 403);
  const reports = (await f.admin.request("/api/admin/reports")).data.reports;
  assert.equal(reports.length, 1);
  assert.equal(
    (
      await f.admin.request(
        `/api/admin/reports/${reports[0].id}`,
        { status: "resolved" },
        "PATCH",
      )
    ).status,
    200,
  );
});

test("atomic asset publication retains earlier lazy chunks; missing assets are 404 and route metadata is unique", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "prism-build-test-"));
  const staging = join(root, "staging"),
    destination = join(root, "dist");
  await mkdir(join(staging, "assets"), { recursive: true });
  await mkdir(join(destination, "assets"), { recursive: true });
  await writeFile(
    join(destination, "assets", "old-lazy.js"),
    "export default 1;",
  );
  await writeFile(join(staging, "assets", "new-lazy.js"), "export default 2;");
  await writeFile(
    join(staging, "index.html"),
    '<html><head><title>old</title></head><body><div id="root"></div></body></html>',
  );
  await publishBuild(staging, destination);
  assert.equal(
    await readFile(join(destination, "assets", "old-lazy.js"), "utf8"),
    "export default 1;",
  );
  const f = await fixture(t, {
    distPath: destination,
    appOrigin: "https://prism.example.test",
  });
  const missing = await fetch(f.origin + "/assets/no-longer-exists.js");
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get("content-type"), /text\/plain/);
  const page = await fetch(f.origin + "/events");
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /Events &amp; workshops \| PRISM AI/);
  assert.match(html, /rel="canonical"/);
  assert.equal((await fetch(f.origin + "/not-a-real-page")).status, 404);
  assert.match(
    await (await fetch(f.origin + "/robots.txt")).text(),
    /Disallow: \/\n/,
  );
  t.after(async () => {
    const target = resolve(root);
    if (
      target.startsWith(resolve(tmpdir()) + "\\") &&
      relative(tmpdir(), target).startsWith("prism-build-test-")
    )
      await rm(target, { recursive: true });
  });
});

test("auth, cookie flags, role isolation, origin checks and session revocation", async (t) => {
  const f = await fixture(t),
    guest = f.client(),
    member = await f.member();
  assert.equal(member.user.role, "student");
  assert.equal(member.user.points, 0);
  assert.equal(member.user.password_hash, undefined);
  assert.equal((await guest.request("/api/admin")).status, 401);
  assert.equal((await member.request("/api/admin")).status, 403);
  assert.equal(
    (
      await guest.request(
        "/api/auth/register",
        { name: "Test", email: "a@example.test", password: "LongEnough!42" },
        "POST",
        { Origin: "https://evil.example" },
      )
    ).status,
    403,
  );
  const login = await member.request("/api/auth/login", {
    email: member.email,
    password: member.password,
  });
  assert.equal(login.status, 200);
  assert.match(login.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(login.headers.get("set-cookie"), /SameSite=Strict/i);
  const old = member.cookie;
  await member.request("/api/auth/logout", {});
  member.cookie = old;
  assert.equal((await member.request("/api/me")).status, 401);
});

test("password whitespace is preserved between registration and sign-in", async (t) => {
  const f = await fixture(t),
    member = await f.member("Whitespace Member", "  a-long-secret-password!  ");
  await member.request("/api/auth/logout", {});
  assert.equal(
    (
      await member.request("/api/auth/login", {
        email: member.email,
        password: member.password,
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await f.client().request("/api/auth/login", {
        email: member.email,
        password: member.password.trim(),
      })
    ).status,
    401,
  );
});

test("event registration enforces capacity, uniqueness and a future start", async (t) => {
  const f = await fixture(t),
    a = await f.member("Member One"),
    b = await f.member("Member Two");
  const event = await f.content("events", {
    startsAt: future(),
    capacity: 1,
    registrationOpen: true,
    status: "upcoming",
  });
  assert.equal(
    (await a.request(`/api/events/${event.id}/register`, {})).status,
    201,
  );
  assert.equal(
    (await a.request(`/api/events/${event.id}/register`, {})).status,
    409,
  );
  assert.equal(
    (await b.request(`/api/events/${event.id}/register`, {})).status,
    409,
  );
  const unscheduled = await f.content("events", {
    status: "upcoming",
    registrationOpen: true,
  });
  assert.equal(
    (await a.request(`/api/events/${unscheduled.id}/register`, {})).status,
    409,
  );
  assert.equal((await b.request("/api/me")).data.registrations.length, 0);
});

test("mission review awards XP only once and never accepts client-awarded points", async (t) => {
  const f = await fixture(t),
    member = await f.member();
  const mission = await f.content("missions", {
    status: "active",
    deadline: future(),
    maxPoints: 100,
  });
  const body = {
    title: "Grounded campus assistant",
    url: "https://example.test/solution",
    description: "A documented prototype with its sources and limitations.",
    points: 9000,
    status: "approved",
  };
  assert.equal(
    (await member.request(`/api/missions/${mission.id}/submit`, body)).status,
    409,
  );
  assert.equal(
    (await member.request(`/api/missions/${mission.id}/join`, {})).status,
    200,
  );
  const response = await member.request(
    `/api/missions/${mission.id}/submit`,
    body,
  );
  assert.equal(response.status, 201);
  assert.equal(response.data.submission.points, 0);
  const id = response.data.submission.id;
  assert.equal(
    (
      await member.request(
        `/api/admin/submissions/${id}`,
        { status: "approved", points: 100 },
        "PATCH",
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.admin.request(
        `/api/admin/submissions/${id}`,
        { status: "approved", points: 101 },
        "PATCH",
      )
    ).status,
    400,
  );
  for (let i = 0; i < 2; i++)
    assert.equal(
      (
        await f.admin.request(
          `/api/admin/submissions/${id}`,
          { status: "approved", points: 100 },
          "PATCH",
        )
      ).status,
      200,
    );
  assert.equal((await member.request("/api/me")).data.user.points, 100);
  assert.equal(
    (
      await f.admin.request(
        `/api/admin/submissions/${id}`,
        { status: "rejected", points: 0 },
        "PATCH",
      )
    ).status,
    409,
  );
  assert.equal(
    (await member.request(`/api/missions/${mission.id}/submit`, body)).status,
    409,
  );
  const publicBoard = (await f.client().request("/api/leaderboard")).data;
  assert.equal(publicBoard.members.length, 0);
  await member.request("/api/profile", { leaderboardVisible: true }, "PATCH");
  assert.equal(
    (await f.client().request("/api/leaderboard")).data.members[0].email,
    undefined,
  );
  const award = (await member.request("/api/me")).data.pointsLedger[0];
  assert.equal(
    (
      await f.admin.request(`/api/admin/points/${award.id}/reverse`, {
        reason: "Reviewed submission evidence was withdrawn.",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await f.admin.request(
        `/api/admin/submissions/${id}`,
        { status: "approved", points: 100 },
        "PATCH",
      )
    ).status,
    409,
  );
  assert.equal((await member.request("/api/me")).data.user.points, 0);
});

test("applications and discussions enforce owner boundaries and safe links", async (t) => {
  const f = await fixture(t),
    a = await f.member("First Member"),
    b = await f.member("Second Member");
  const body = {
    team: "Webmaster",
    portfolio: "https://example.test/portfolio",
    motivation: "I would like to build accessible experiences for the club.",
  };
  assert.equal(
    (
      await a.request("/api/applications", {
        ...body,
        portfolio: "javascript:alert(1)",
      })
    ).status,
    400,
  );
  assert.equal((await a.request("/api/applications", body)).status, 201);
  assert.equal((await a.request("/api/applications", body)).status, 409);
  assert.equal((await b.request("/api/me")).data.applications.length, 0);
  const post = (
    await a.request("/api/community", {
      title: "A new collaboration",
      body: "Let us build an accessible campus helper.",
    })
  ).data.post;
  assert.equal(
    (await b.request(`/api/community/${post.id}`, {}, "DELETE")).status,
    403,
  );
  assert.equal(
    (
      await b.request(`/api/community/${post.id}/reply`, {
        body: "Happy to help.",
      })
    ).status,
    201,
  );
  const publicPost = (await f.client().request("/api/community")).data.posts[0];
  assert.equal(publicPost.author, "First Member");
  assert.equal(publicPost.replies[0].author, "Second Member");
  assert.equal(publicPost.email, undefined);
  assert.equal(
    (await a.request(`/api/community/${post.id}`, {}, "DELETE")).status,
    200,
  );
  assert.equal(
    (await f.client().request("/api/community")).data.posts.length,
    0,
  );
});

test("subscription ownership prevents silent overwrite and false saved preferences", async (t) => {
  const f = await fixture(t),
    owner = await f.member();
  const guest = f.client();
  assert.equal(
    (
      await guest.request("/api/subscribe", {
        email: owner.email,
        categories: ["Events"],
      })
    ).status,
    200,
  );
  const result = await guest.request("/api/subscribe", {
    email: owner.email,
    categories: ["Results"],
  });
  assert.equal(result.data.subscription, undefined);
  assert.deepEqual((await owner.request("/api/me")).data.notifications, [
    "Events",
  ]);
  await owner.request("/api/subscribe", {
    email: owner.email,
    categories: ["Results"],
  });
  assert.deepEqual((await owner.request("/api/me")).data.notifications, [
    "Results",
  ]);
  await owner.request("/api/subscribe", {}, "DELETE");
  assert.deepEqual((await owner.request("/api/me")).data.notifications, []);
});

test("certificates need verified attendance and a real event", async (t) => {
  const f = await fixture(t),
    member = await f.member();
  for (const demo of [true, false]) {
    const event = await f.content("events", {
      startsAt: future(),
      capacity: 10,
      registrationOpen: true,
      status: "upcoming",
      demo,
    });
    const registration = (
      await member.request(`/api/events/${event.id}/register`, {})
    ).data.registration;
    assert.equal(
      (
        await f.admin.request(
          `/api/admin/registrations/${registration.id}/certificate`,
          {},
        )
      ).status,
      409,
    );
    await f.admin.request(
      `/api/admin/registrations/${registration.id}`,
      { status: "attended" },
      "PATCH",
    );
    const issued = await f.admin.request(
      `/api/admin/registrations/${registration.id}/certificate`,
      {},
    );
    assert.equal(issued.status, demo ? 409 : 201);
    if (!demo) {
      assert.equal(
        (
          await member.request(
            `/api/certificates/${issued.data.certificate.id}`,
          )
        ).status,
        200,
      );
      assert.equal(
        (
          await f.admin.request(
            `/api/admin/registrations/${registration.id}`,
            { status: "cancelled" },
            "PATCH",
          )
        ).status,
        409,
      );
    }
  }
});

test("catalog rejects unsafe links and invalid event chronology", async (t) => {
  const f = await fixture(t);
  const base = {
    title: "Test event",
    description: "A test description",
    category: "Test",
  };
  for (const fields of [
    { url: "javascript:alert(1)" },
    { capacity: -1 },
    { startsAt: "not-a-date" },
    { startsAt: "2030-01-02T12:00:00Z", endsAt: "2030-01-01T12:00:00Z" },
    { demo: "false" },
  ]) {
    const result = await f.admin.request("/api/admin/content/events", {
      ...base,
      ...fields,
    });
    assert.equal(result.status, 400, JSON.stringify(fields));
  }
});

test("SQLite records persist when the application restarts", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "prism-test-")),
    db = join(dir, "store.sqlite");
  let app = createApp({ databasePath: db, seed: false });
  app.locals.db
    .prepare("INSERT INTO meta(key,value) VALUES (?,?)")
    .run("test-persist", "yes");
  app.locals.close();
  app = createApp({ databasePath: db, seed: false });
  assert.equal(
    app.locals.db
      .prepare("SELECT value FROM meta WHERE key=?")
      .get("test-persist").value,
    "yes",
  );
  app.locals.close();
  for (const suffix of ["", "-wal", "-shm"])
    if (existsSync(db + suffix)) unlinkSync(db + suffix);
  rmdirSync(dir);
});

test("optional project lists accept empty fields and trailing separators without weakening entry validation", async (t) => {
  const f = await fixture(t),
    member = await f.member();
  const base = {
    title: "Optional project fields",
    description: "A useful project with a meaningful description.",
    category: "Research",
    problem: "A well documented problem that students can explore.",
    solution: "A practical and accessible solution with testable outcomes.",
  };
  const empty = await member.request("/api/projects/submit", {
    ...base,
    technologies: "",
    team: "  ",
  });
  assert.equal(empty.status, 201);
  assert.deepEqual(empty.data.projectSubmission.data.technologies, []);
  const trailing = await member.request("/api/projects/submit", {
    ...base,
    title: "Trailing separators",
    technologies: "Python, React, ",
    team: "Student, ",
  });
  assert.equal(trailing.status, 201);
  assert.deepEqual(trailing.data.projectSubmission.data.technologies, [
    "Python",
    "React",
  ]);
  const invalid = await member.request("/api/projects/submit", {
    ...base,
    title: "Invalid objects",
    technologies: [{}],
  });
  assert.equal(invalid.status, 400);
});

test("catalog preview status follows remaining demonstration records", async (t) => {
  const f = await fixture(t);
  const guest = f.client();
  assert.equal((await guest.request("/api/content")).data.demo, false);
  const event = await f.content("events", { demo: true });
  assert.equal((await guest.request("/api/content")).data.demo, true);
  await f.admin.request(
    `/api/admin/content/events/${event.id}`,
    { demo: false },
    "PATCH",
  );
  assert.equal((await guest.request("/api/content")).data.demo, false);
});

test("club guide reflects an empty catalog and current verified content", async (t) => {
  const f = await fixture(t);
  const guest = f.client();
  const emptyEvents = await guest.request("/api/chat", {
    message: "Upcoming events",
  });
  assert.match(emptyEvents.data.reply, /no upcoming events/i);
  const emptyMission = await guest.request("/api/chat", {
    message: "PromptVerse mission",
  });
  assert.match(emptyMission.data.reply, /no active mission/i);
  const emptyLearning = await guest.request("/api/chat", {
    message: "Learning resources",
  });
  assert.doesNotMatch(emptyLearning.data.reply, /eight learning paths/);
  await f.content("events", {
    title: "Verified robotics workshop",
    startsAt: future(),
    status: "upcoming",
    demo: false,
  });
  await f.content("missions", {
    title: "Closed prototype challenge",
    status: "closed",
    deadline: future(),
  });
  await f.content("missions", {
    title: "Verified active challenge",
    status: "active",
    deadline: future(),
    demo: false,
  });
  const events = await guest.request("/api/chat", {
    message: "Upcoming events",
  });
  assert.match(events.data.reply, /Verified robotics workshop/);
  assert.doesNotMatch(events.data.reply, /illustrative|demonstration/);
  const mission = await guest.request("/api/chat", {
    message: "PromptVerse mission",
  });
  assert.match(mission.data.reply, /Verified active challenge/);
  assert.doesNotMatch(mission.data.reply, /Closed prototype|demonstration/);
});
