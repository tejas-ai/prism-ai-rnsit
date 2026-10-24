import { randomUUID } from "node:crypto";
import {
  DEFAULT_LEVELS,
  POINT_CATEGORIES,
  getLevels,
  isPublished,
} from "./domain.mjs";

export function writeXp(db, entry) {
  const existing = db
    .prepare("SELECT * FROM xp_transactions WHERE source=? AND source_id=?")
    .get(entry.source, entry.sourceId);
  if (existing) return existing;
  const row = {
    id: randomUUID(),
    ...entry,
    createdAt: new Date().toISOString(),
  };
  const changed = db
    .prepare("UPDATE users SET points=points+? WHERE id=? AND points+?>=0")
    .run(row.delta, row.userId, row.delta);
  if (!changed.changes)
    throw new Error("The points correction would produce an invalid balance.");
  db.prepare(
    "INSERT INTO xp_transactions(id,user_id,delta,category,source,source_id,reason,evidence_url,actor_id,reversal_of,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
  ).run(
    row.id,
    row.userId,
    row.delta,
    row.category,
    row.source,
    row.sourceId,
    row.reason,
    row.evidenceUrl || "",
    row.actorId,
    row.reversalOf || null,
    row.createdAt,
  );
  return db.prepare("SELECT * FROM xp_transactions WHERE id=?").get(row.id);
}

export function installPlatform(
  app,
  { db, signedIn, admin, fail, text, link, list, audit, getRecord, userById },
) {
  const stamp = () => new Date().toISOString();
  const transaction = (operation) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = operation();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };
  const projectRows = (userId) =>
    db
      .prepare(
        "SELECT * FROM project_submissions WHERE user_id=? ORDER BY created_at DESC LIMIT 100",
      )
      .all(userId)
      .map((row) => ({ ...row, data: JSON.parse(row.data) }));

  app.post("/api/projects/submit", signedIn, (req, res) => {
    const input = req.body;
    const data = {
      title: text(input.title, "Project title", 3, 180),
      description: text(input.description, "Description", 20, 3000),
      category: text(input.category, "Category", 2, 80),
      problem: text(input.problem, "Problem statement", 20, 6000),
      solution: text(input.solution, "Solution", 20, 6000),
      technologies: list(input.technologies, "Technologies"),
      team: list(input.team, "Team members"),
      github: link(input.github, "GitHub repository"),
      demoUrl: link(input.demoUrl, "Demo URL"),
      researchUrl: link(input.researchUrl, "Research URL"),
      futureScope: text(input.futureScope, "Future scope", 0, 3000),
      status: "Student submission",
    };
    const duplicate = db
      .prepare(
        "SELECT id FROM project_submissions WHERE user_id=? AND json_extract(data,'$.title')=? AND status!='rejected'",
      )
      .get(req.user.id, data.title);
    if (duplicate)
      fail(409, "You already have a project submission with this title.");
    const id = randomUUID();
    db.prepare(
      "INSERT INTO project_submissions(id,user_id,data,created_at,updated_at) VALUES(?,?,?,?,?)",
    ).run(id, req.user.id, JSON.stringify(data), stamp(), stamp());
    res
      .status(201)
      .json({
        projectSubmission: projectRows(req.user.id).find(
          (row) => row.id === id,
        ),
      });
  });
  app.get("/api/projects/mine", signedIn, (req, res) =>
    res.json({ projects: projectRows(req.user.id) }),
  );
  app.get("/api/admin/projects", admin, (_req, res) =>
    res.json({
      projects: db
        .prepare(
          "SELECT p.*,u.name AS author FROM project_submissions p JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 300",
        )
        .all()
        .map((row) => ({ ...row, data: JSON.parse(row.data) })),
    }),
  );
  app.patch("/api/admin/projects/:id", admin, (req, res) => {
    const row = db
      .prepare("SELECT * FROM project_submissions WHERE id=?")
      .get(req.params.id);
    if (!row) fail(404, "Project submission not found.");
    const status = text(req.body.status, "Decision", 1, 30);
    if (!["pending", "approved", "rejected"].includes(status))
      fail(400, "Choose pending, approved, or rejected.");
    const note = text(req.body.note, "Review note", 0, 3000);
    const result = transaction(() => {
      let publishedId = row.published_id;
      if (status === "approved") {
        publishedId ||= randomUUID();
        const record = {
          ...JSON.parse(row.data),
          id: publishedId,
          approvalStatus: "approved",
          publicationStatus: "published",
          publishedAt: stamp(),
          demo: false,
          submitterId: row.user_id,
        };
        // Research and patent claims remain unverified until an editor checks their evidence.
        record.patent = "No verified patent information published.";
        db.prepare(
          "INSERT INTO content(collection,id,data,updated_at) VALUES(?,?,?,?) ON CONFLICT(collection,id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at",
        ).run("projects", publishedId, JSON.stringify(record), stamp());
      } else if (publishedId) {
        const existing = getRecord("projects", publishedId);
        if (existing)
          db.prepare(
            "UPDATE content SET data=?,updated_at=? WHERE collection=? AND id=?",
          ).run(
            JSON.stringify({
              ...existing,
              approvalStatus: status,
              publicationStatus: "draft",
            }),
            stamp(),
            "projects",
            publishedId,
          );
      }
      db.prepare(
        "UPDATE project_submissions SET status=?,review_note=?,reviewed_by=?,published_id=?,updated_at=? WHERE id=?",
      ).run(status, note, req.user.id, publishedId, stamp(), row.id);
      audit(req.user.id, "review_project", row.id);
      return { id: row.id, status, publishedId, note };
    });
    res.json({ projectSubmission: result });
  });

  app.post("/api/missions/:id/join", signedIn, (req, res) => {
    const mission = getRecord("missions", req.params.id);
    if (!isPublished(mission)) fail(404, "Mission not found.");
    if (
      mission.status !== "active" ||
      !(Date.parse(mission.deadline) > Date.now())
    )
      fail(409, "This mission is closed.");
    db.prepare(
      "INSERT OR IGNORE INTO mission_enrollments(user_id,mission_id,joined_at) VALUES(?,?,?)",
    ).run(req.user.id, mission.id, stamp());
    res.json({
      enrollment: db
        .prepare(
          "SELECT * FROM mission_enrollments WHERE user_id=? AND mission_id=?",
        )
        .get(req.user.id, mission.id),
    });
  });

  app.get("/api/admin/points", admin, (req, res) => {
    const page = Math.max(1, Math.min(10000, Number(req.query.page) || 1));
    res.json({
      entries: db
        .prepare(
          "SELECT x.*,u.name AS member FROM xp_transactions x JOIN users u ON u.id=x.user_id ORDER BY x.created_at DESC,x.rowid DESC LIMIT 100 OFFSET ?",
        )
        .all((Math.trunc(page) - 1) * 100),
      categories: POINT_CATEGORIES,
      levels: getLevels(db),
    });
  });
  app.post("/api/admin/points", admin, (req, res) => {
    const userId = text(req.body.userId, "Member", 1, 80);
    const member = db
      .prepare("SELECT id FROM users WHERE id=? AND role='student'")
      .get(userId);
    if (!member) fail(404, "Student not found.");
    const points = req.body.points;
    if (!Number.isInteger(points) || points < 1 || points > 1000)
      fail(400, "Award between 1 and 1000 whole points.");
    const category = text(req.body.category, "Category", 1, 80);
    if (!POINT_CATEGORIES.includes(category))
      fail(400, "Choose a contribution category.");
    const reason = text(req.body.reason, "Verification reason", 10, 1000);
    const evidenceUrl = link(req.body.evidenceUrl, "Evidence URL", true);
    const key = text(req.body.idempotencyKey, "Award reference", 16, 80);
    const existing = db
      .prepare(
        "SELECT * FROM xp_transactions WHERE source='manual' AND source_id=?",
      )
      .get(key);
    if (
      existing &&
      (existing.user_id !== userId ||
        existing.delta !== points ||
        existing.category !== category)
    )
      fail(409, "This award reference was already used for a different award.");
    const entry = transaction(() => {
      const result = writeXp(db, {
        userId,
        delta: points,
        category,
        source: "manual",
        sourceId: key,
        reason,
        evidenceUrl,
        actorId: req.user.id,
      });
      if (!existing) audit(req.user.id, "award_points", result.id);
      return result;
    });
    res.json({ entry, user: userById(userId) });
  });
  app.post("/api/admin/points/:id/reverse", admin, (req, res) => {
    const original = db
      .prepare("SELECT * FROM xp_transactions WHERE id=?")
      .get(req.params.id);
    if (!original || original.delta <= 0)
      fail(404, "Reversible award not found.");
    const reason = text(req.body.reason, "Correction reason", 10, 1000);
    if (
      db
        .prepare("SELECT id FROM xp_transactions WHERE reversal_of=?")
        .get(original.id)
    )
      fail(409, "This award has already been reversed.");
    const balance = db
      .prepare("SELECT points FROM users WHERE id=?")
      .get(original.user_id).points;
    if (balance < original.delta)
      fail(409, "This correction would make the member balance negative.");
    const entry = transaction(() => {
      const result = writeXp(db, {
        userId: original.user_id,
        delta: -original.delta,
        category: original.category,
        source: "reversal",
        sourceId: original.id,
        reversalOf: original.id,
        reason,
        actorId: req.user.id,
      });
      if (original.source === "mission")
        db.prepare("UPDATE submissions SET status='revoked' WHERE id=?").run(
          original.source_id,
        );
      audit(req.user.id, "reverse_points", original.id);
      return result;
    });
    res.json({ entry });
  });
  app.patch("/api/admin/gamification", admin, (req, res) => {
    const values = req.body.thresholds;
    if (
      !Array.isArray(values) ||
      values.length !== 4 ||
      values[0] !== 0 ||
      values.some(
        (value, index) =>
          !Number.isInteger(value) ||
          value < 0 ||
          value > 1000000 ||
          (index > 0 && value <= values[index - 1]),
      )
    )
      fail(400, "Provide four increasing whole thresholds, beginning at zero.");
    const levels = DEFAULT_LEVELS.map((level, index) => ({
      ...level,
      threshold: values[index],
    }));
    db.prepare("UPDATE platform_settings SET value=? WHERE key=?").run(
      JSON.stringify(levels),
      "xpLevels",
    );
    audit(req.user.id, "update_xp_levels", "xpLevels");
    res.json({ levels });
  });
  app.get("/api/admin/audit", admin, (req, res) => {
    const page = Math.max(1, Math.min(10000, Number(req.query.page) || 1));
    res.json({
      entries: db
        .prepare(
          "SELECT a.*,u.name AS actor FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC,a.rowid DESC LIMIT 100 OFFSET ?",
        )
        .all((Math.trunc(page) - 1) * 100),
      page: Math.trunc(page),
    });
  });

  app.patch("/api/community/:id", signedIn, (req, res) => {
    const post = db
      .prepare("SELECT * FROM posts WHERE id=?")
      .get(req.params.id);
    if (!post) fail(404, "Discussion not found.");
    if (post.user_id !== req.user.id && req.user.role !== "admin")
      fail(403, "You can only edit your own discussions.");
    const title = text(req.body.title ?? post.title, "Title", 5, 180);
    const body = text(req.body.body ?? post.body, "Message", 10, 6000);
    db.prepare("UPDATE posts SET title=?,body=? WHERE id=?").run(
      title,
      body,
      post.id,
    );
    audit(req.user.id, "edit_discussion", post.id);
    res.json({ success: true });
  });
  app.post("/api/community/:id/report", signedIn, (req, res) => {
    if (!db.prepare("SELECT id FROM posts WHERE id=?").get(req.params.id))
      fail(404, "Discussion not found.");
    if (
      db
        .prepare(
          "SELECT id FROM community_reports WHERE post_id=? AND reporter_id=?",
        )
        .get(req.params.id, req.user.id)
    )
      fail(409, "You have already reported this discussion.");
    const reason = text(req.body.reason, "Report reason", 10, 1500);
    db.prepare(
      "INSERT INTO community_reports(id,post_id,reporter_id,reason,created_at) VALUES(?,?,?,?,?)",
    ).run(randomUUID(), req.params.id, req.user.id, reason, stamp());
    res.status(201).json({ success: true });
  });
  app.get("/api/admin/reports", admin, (_req, res) =>
    res.json({
      reports: db
        .prepare(
          "SELECT r.*,p.title,p.body FROM community_reports r JOIN posts p ON p.id=r.post_id ORDER BY r.created_at DESC LIMIT 300",
        )
        .all(),
    }),
  );
  app.patch("/api/admin/reports/:id", admin, (req, res) => {
    if (!["open", "resolved", "dismissed"].includes(req.body.status))
      fail(400, "Choose a valid report status.");
    const changed = db
      .prepare("UPDATE community_reports SET status=?,reviewed_by=? WHERE id=?")
      .run(req.body.status, req.user.id, req.params.id);
    if (!changed.changes) fail(404, "Report not found.");
    audit(req.user.id, "review_report", req.params.id);
    res.json({ success: true });
  });
}
