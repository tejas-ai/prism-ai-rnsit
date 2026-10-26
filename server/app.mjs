import express from "express";
import compression from "compression";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { seedContent, collections } from "./seed.mjs";
import {
  migratePlatform,
  publicContent,
  isPublished,
  eventPhase,
  getLevels,
  DEFAULT_LEVELS,
  POINT_CATEGORIES,
} from "./domain.mjs";
import { installPlatform, writeXp } from "./platform.mjs";
import { installPublicSite } from "./public-site.mjs";

const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const cookieName = "prism_session";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const now = () => new Date().toISOString();
const tokenHash = (value) => createHash("sha256").update(value).digest("hex");
const hashPassword = (password) => {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
};
const verifyPassword = (password, stored) => {
  const [salt, key] = stored.split(":");
  const expected = Buffer.from(key, "hex");
  return timingSafeEqual(scryptSync(password, salt, 64), expected);
};
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new HttpError(status, message);
};
function text(value, label, min = 0, max = 200, fallback = "") {
  if (value === undefined || value === null) value = fallback;
  if (typeof value !== "string") fail(400, `${label} must be text.`);
  const clean = value.trim();
  if (clean.length < min || clean.length > max)
    fail(400, `${label} must be between ${min} and ${max} characters.`);
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(clean))
    fail(400, `${label} contains unsupported characters.`);
  return clean;
}
function email(value) {
  const result = text(value, "Email", 3, 254).toLowerCase();
  if (!emailPattern.test(result)) fail(400, "Enter a valid email address.");
  return result;
}
function password(value) {
  if (typeof value !== "string" || value.length < 12 || value.length > 256)
    fail(400, "Use a password between 12 and 256 characters.");
  return value;
}
function link(value, label, required = false) {
  const result = text(value, label, required ? 1 : 0, 2000);
  if (!result) return "";
  let parsed;
  try {
    parsed = new URL(result);
  } catch {
    fail(400, `${label} must be a valid HTTPS URL.`);
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password)
    fail(400, `${label} must be a valid HTTPS URL.`);
  return parsed.href;
}
function list(value, label, limit = 20) {
  const values =
    typeof value === "string"
      ? value.split(",").filter((entry) => entry.trim().length > 0)
      : (value ?? []);
  if (!Array.isArray(values) || values.length > limit)
    fail(400, `${label} must contain at most ${limit} entries.`);
  return [...new Set(values.map((entry) => text(entry, label, 1, 80)))];
}
function serializeUser(row, levels) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    points: row.points,
    branch: row.branch,
    year: row.year,
    skills: JSON.parse(row.skills),
    github: row.github,
    linkedin: row.linkedin,
    bio: row.bio,
    createdAt: row.created_at,
    leaderboardVisible: Boolean(row.leaderboard_visible),
    rank: rank(row.points, levels),
    badges: levels
      .slice(1)
      .filter((level) => row.points >= level.threshold)
      .map((level) => level.name),
  };
}
function rank(points, levels = DEFAULT_LEVELS) {
  return (
    [...levels].reverse().find((level) => points >= level.threshold)?.name ||
    levels[0].name
  );
}
function safeContent(value, depth = 0) {
  if (depth > 5) fail(400, "Content is nested too deeply.");
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) fail(400, "Invalid number.");
    return value;
  }
  if (typeof value === "string") return text(value, "Content", 0, 12000);
  if (Array.isArray(value)) {
    if (value.length > 100) fail(400, "Too many entries.");
    return value.map((item) => safeContent(item, depth + 1));
  }
  if (!value || typeof value !== "object") fail(400, "Invalid content.");
  const result = {};
  for (const [key, item] of Object.entries(value)) {
    if (
      !/^[a-zA-Z][a-zA-Z0-9_]{0,40}$/.test(key) ||
      ["constructor", "prototype", "__proto__"].includes(key)
    )
      fail(400, "Invalid content field.");
    result[key] = safeContent(item, depth + 1);
    if (
      typeof result[key] === "string" &&
      /^(url|href|github|linkedin|demoUrl|researchUrl|sourceUrl|image|imageUrl|tutorial)$/i.test(
        key,
      ) &&
      result[key]
    ) {
      if (
        ["image", "imageUrl"].includes(key) &&
        /^\/(?!\/)[a-zA-Z0-9/_ .-]+$/.test(result[key])
      )
        continue;
      result[key] = link(result[key], key);
    }
  }
  return result;
}

export function createApp(options = {}) {
  const databasePath = options.databasePath ?? ":memory:";
  if (databasePath !== ":memory:")
    mkdirSync(dirname(resolve(databasePath)), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(`PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS content (collection TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(collection,id));
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student','admin')), points INTEGER NOT NULL DEFAULT 0 CHECK(points>=0), branch TEXT NOT NULL DEFAULT '', year TEXT NOT NULL DEFAULT '', skills TEXT NOT NULL DEFAULT '[]', github TEXT NOT NULL DEFAULT '', linkedin TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS registrations (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), event_id TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'registered', verified_by TEXT REFERENCES users(id), created_at TEXT NOT NULL, UNIQUE(user_id,event_id));
    CREATE TABLE IF NOT EXISTS submissions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), mission_id TEXT NOT NULL, title TEXT NOT NULL, url TEXT NOT NULL, description TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', points INTEGER NOT NULL DEFAULT 0, awarded INTEGER NOT NULL DEFAULT 0, reviewed_by TEXT REFERENCES users(id), created_at TEXT NOT NULL, UNIQUE(user_id,mission_id));
    CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), title TEXT NOT NULL, body TEXT NOT NULL, category TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS replies (id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id), body TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS subscriptions (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, categories TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS applications (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), team TEXT NOT NULL, portfolio TEXT NOT NULL, motivation TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'submitted', created_at TEXT NOT NULL, UNIQUE(user_id,team));
    CREATE TABLE IF NOT EXISTS certificates (id TEXT PRIMARY KEY, registration_id TEXT NOT NULL UNIQUE REFERENCES registrations(id), user_id TEXT NOT NULL REFERENCES users(id), event_title TEXT NOT NULL, participant_name TEXT NOT NULL, issued_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS analytics (day TEXT NOT NULL, path TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,path));
    CREATE TABLE IF NOT EXISTS audit_log (id TEXT PRIMARY KEY, actor_id TEXT REFERENCES users(id), action TEXT NOT NULL, target TEXT NOT NULL, created_at TEXT NOT NULL);
  `);
  migratePlatform(db);
  const publicUser = (row) => serializeUser(row, getLevels(db));
  if (
    options.seed !== false &&
    !db.prepare("SELECT value FROM meta WHERE key=?").get("seeded")
  ) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const insert = db.prepare(
        "INSERT OR IGNORE INTO content (collection,id,data,updated_at) VALUES (?,?,?,?)",
      );
      for (const collection of collections)
        for (const record of seedContent[collection])
          insert.run(collection, record.id, JSON.stringify(record), now());
      db.prepare("INSERT INTO meta (key,value) VALUES (?,?)").run(
        "seeded",
        "1",
      );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  if (
    db.prepare("SELECT value FROM meta WHERE key='seeded'").get() &&
    !db
      .prepare("SELECT version FROM schema_migrations WHERE version=?")
      .get("2026-10-editorial-goals-v1")
  ) {
    db.exec("BEGIN IMMEDIATE");
    try {
      if (
        !db
          .prepare("SELECT id FROM content WHERE collection='impact' LIMIT 1")
          .get()
      )
        for (const record of seedContent.impact)
          db.prepare(
            "INSERT OR IGNORE INTO content(collection,id,data,updated_at) VALUES(?,?,?,?)",
          ).run("impact", record.id, JSON.stringify(record), now());
      db.prepare(
        "INSERT INTO schema_migrations(version,applied_at) VALUES(?,?)",
      ).run("2026-10-editorial-goals-v1", now());
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  const adminEmail = options.adminEmail ?? process.env.ADMIN_EMAIL;
  const adminPassword = options.adminPassword ?? process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const address = email(adminEmail);
    const secret = password(adminPassword);
    const existing = db
      .prepare("SELECT id,role FROM users WHERE email=?")
      .get(address);
    if (!existing)
      db.prepare(
        "INSERT INTO users (id,name,email,password_hash,role,created_at) VALUES (?,?,?,?,?,?)",
      ).run(
        randomUUID(),
        "PRISM AI Admin",
        address,
        hashPassword(secret),
        "admin",
        now(),
      );
    else if (existing.role !== "admin")
      throw new Error(
        "ADMIN_EMAIL belongs to a student account. Provision a separate administrator address.",
      );
  }
  const app = express();
  app.disable("x-powered-by");
  if (options.trustProxy ?? process.env.TRUST_PROXY === "1")
    app.set("trust proxy", 1);
  const cookieSecure =
    options.cookieSecure ?? process.env.NODE_ENV === "production";
  const cookieOptions = {
    httpOnly: true,
    sameSite: "strict",
    secure: cookieSecure,
    path: "/",
  };
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://fonts.googleapis.com",
          ],
          fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
          imgSrc: ["'self'", "data:", "blob:", "https:"],
          connectSrc: ["'self'", "blob:", "data:"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: cookieSecure ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(express.json({ limit: "48kb" }));
  app.use(cookieParser());
  app.use(
    "/api",
    rateLimit({
      windowMs: 60_000,
      limit: options.rateLimit ?? 240,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      message: { error: "Too many requests. Please try again in a minute." },
    }),
  );
  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.get("origin");
      const allowed = options.appOrigin ?? process.env.APP_ORIGIN;
      const expected = allowed
        ? new URL(allowed).origin
        : `${req.protocol}://${req.get("host")}`;
      const isLoopback =
        origin && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
      if (!origin || (origin !== expected && !isLoopback))
        return res.status(403).json({
          error: "This request must originate from the PRISM AI website.",
        });
      if (!req.is("application/json"))
        return res.status(415).json({ error: "Send JSON content." });
      if (!req.body || typeof req.body !== "object" || Array.isArray(req.body))
        return res.status(400).json({ error: "Send a JSON object." });
    }
    const token = req.cookies[cookieName];
    req.user = null;
    if (token && /^[a-f0-9]{64}$/.test(token))
      req.user =
        db
          .prepare(
            "SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?",
          )
          .get(tokenHash(token), Date.now()) ?? null;
    next();
  });
  const authLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: options.authRateLimit ?? 20,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      error: "Too many sign-in attempts. Please try again in 15 minutes.",
    },
  });
  const signedIn = (req, res, next) =>
    req.user ? next() : res.status(401).json({ error: "Sign in to continue." });
  const admin = (req, res, next) =>
    req.user?.role === "admin"
      ? next()
      : res
          .status(req.user ? 403 : 401)
          .json({ error: "Administrator access is required." });
  const audit = (actor, action, target) =>
    db
      .prepare(
        "INSERT INTO audit_log (id,actor_id,action,target,created_at) VALUES (?,?,?,?,?)",
      )
      .run(randomUUID(), actor, action, target, now());
  const getRecord = (collection, id) => {
    const row = db
      .prepare("SELECT data FROM content WHERE collection=? AND id=?")
      .get(collection, id);
    return row ? JSON.parse(row.data) : null;
  };
  const getContent = () =>
    Object.fromEntries(
      collections.map((collection) => [
        collection,
        db
          .prepare("SELECT data FROM content WHERE collection=? ORDER BY rowid")
          .all(collection)
          .map((row) => JSON.parse(row.data)),
      ]),
    );
  const establishSession = (res, userId) => {
    db.prepare("DELETE FROM sessions WHERE expires_at<=?").run(Date.now());
    const token = randomBytes(32).toString("hex");
    db.prepare(
      "INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)",
    ).run(tokenHash(token), userId, Date.now() + SESSION_MS);
    res.cookie(cookieName, token, { ...cookieOptions, maxAge: SESSION_MS });
  };
  const userById = (id) =>
    publicUser(db.prepare("SELECT * FROM users WHERE id=?").get(id));
  const visibleRecord = (collection, id) => {
    const record = getRecord(collection, id);
    return isPublished(record) ? record : null;
  };
  installPlatform(app, {
    db,
    signedIn,
    admin,
    fail,
    text,
    link,
    list,
    audit,
    getRecord,
    userById,
  });

  app.get("/api/health", (_req, res) =>
    res.json({ status: "ok", service: "prism-ai" }),
  );
  app.get("/api/content", (_req, res) => {
    const content = publicContent(getContent());
    const demo = Object.values(content).some((records) =>
      records.some((record) => record.demo === true),
    );
    res.json({
      demo,
      ...content,
      serverTime: now(),
      gamification: { levels: getLevels(db) },
    });
  });
  app.get("/api/session", (req, res) =>
    res.json({ user: publicUser(req.user) }),
  );
  app.post("/api/auth/register", authLimit, (req, res) => {
    const name = text(req.body.name, "Name", 2, 80);
    const address = email(req.body.email);
    const secret = password(req.body.password);
    const branch = text(req.body.branch, "Branch", 0, 80);
    const year = text(String(req.body.year ?? ""), "Year", 0, 30);
    if (db.prepare("SELECT id FROM users WHERE email=?").get(address))
      fail(409, "An account with this email already exists. Sign in instead.");
    const id = randomUUID();
    db.prepare(
      "INSERT INTO users (id,name,email,password_hash,branch,year,created_at) VALUES (?,?,?,?,?,?,?)",
    ).run(id, name, address, hashPassword(secret), branch, year, now());
    establishSession(res, id);
    res.status(201).json({ user: userById(id) });
  });
  // A precomputed dummy hash makes unknown emails perform the same password hashing work.
  const dummyHash = hashPassword(randomBytes(24).toString("hex"));
  app.post("/api/auth/login", authLimit, (req, res) => {
    const address = email(req.body.email);
    // Passwords are opaque secrets: registration and sign-in must hash the same bytes.
    const secret = req.body.password;
    if (typeof secret !== "string" || secret.length < 1 || secret.length > 256)
      fail(400, "Enter a password between 1 and 256 characters.");
    const user = db.prepare("SELECT * FROM users WHERE email=?").get(address);
    const valid = verifyPassword(secret, user?.password_hash ?? dummyHash);
    if (!valid || !user) fail(401, "Email or password is incorrect.");
    if (req.cookies[cookieName])
      db.prepare("DELETE FROM sessions WHERE token_hash=?").run(
        tokenHash(req.cookies[cookieName]),
      );
    establishSession(res, user.id);
    res.json({ user: publicUser(user) });
  });
  app.post("/api/auth/logout", (req, res) => {
    if (req.cookies[cookieName])
      db.prepare("DELETE FROM sessions WHERE token_hash=?").run(
        tokenHash(req.cookies[cookieName]),
      );
    res.clearCookie(cookieName, cookieOptions);
    res.json({ success: true });
  });
  app.get("/api/me", signedIn, (req, res) => {
    const registrations = db
      .prepare(
        "SELECT * FROM registrations WHERE user_id=? ORDER BY created_at DESC",
      )
      .all(req.user.id)
      .map((item) => ({
        ...item,
        event: visibleRecord("events", item.event_id),
      }));
    const submissions = db
      .prepare(
        "SELECT * FROM submissions WHERE user_id=? ORDER BY created_at DESC",
      )
      .all(req.user.id)
      .map((item) => ({
        ...item,
        mission: visibleRecord("missions", item.mission_id),
      }));
    const applications = db
      .prepare(
        "SELECT * FROM applications WHERE user_id=? ORDER BY created_at DESC",
      )
      .all(req.user.id);
    const certificates = db
      .prepare(
        "SELECT id,event_title,participant_name,created_at FROM certificates WHERE user_id=? ORDER BY created_at DESC",
      )
      .all(req.user.id);
    const subscription = db
      .prepare("SELECT categories FROM subscriptions WHERE email=?")
      .get(req.user.email);
    res.json({
      user: publicUser(req.user),
      registrations,
      submissions,
      applications,
      certificates,
      missionEnrollments: db
        .prepare("SELECT * FROM mission_enrollments WHERE user_id=?")
        .all(req.user.id),
      projects: db
        .prepare(
          "SELECT id,data,status,review_note,created_at FROM project_submissions WHERE user_id=? ORDER BY created_at DESC LIMIT 100",
        )
        .all(req.user.id)
        .map((row) => ({ ...row, data: JSON.parse(row.data) })),
      pointsLedger: db
        .prepare(
          "SELECT id,delta,category,reason,evidence_url,reversal_of,created_at FROM xp_transactions WHERE user_id=? ORDER BY created_at DESC,rowid DESC LIMIT 100",
        )
        .all(req.user.id),
      notifications: subscription ? JSON.parse(subscription.categories) : [],
    });
  });
  app.patch("/api/profile", signedIn, (req, res) => {
    const current = publicUser(req.user);
    const name = text(req.body.name ?? current.name, "Name", 2, 80);
    const branch = text(req.body.branch ?? current.branch, "Branch", 0, 80);
    const year = text(String(req.body.year ?? current.year), "Year", 0, 30);
    const skills = list(req.body.skills ?? current.skills, "Skills");
    const github = link(req.body.github ?? current.github, "GitHub profile");
    const linkedin = link(
      req.body.linkedin ?? current.linkedin,
      "LinkedIn profile",
    );
    const bio = text(req.body.bio ?? current.bio, "Bio", 0, 1000);
    const visible = req.body.leaderboardVisible ?? current.leaderboardVisible;
    if (typeof visible !== "boolean")
      fail(400, "Leaderboard visibility must be a boolean.");
    db.prepare(
      "UPDATE users SET name=?,branch=?,year=?,skills=?,github=?,linkedin=?,bio=?,leaderboard_visible=? WHERE id=?",
    ).run(
      name,
      branch,
      year,
      JSON.stringify(skills),
      github,
      linkedin,
      bio,
      visible ? 1 : 0,
      req.user.id,
    );
    res.json({ user: userById(req.user.id) });
  });
  app.post("/api/events/:id/register", signedIn, (req, res) => {
    const event = getRecord("events", req.params.id);
    if (!isPublished(event)) fail(404, "Event not found.");
    const startsAt = Date.parse(event.startsAt);
    if (
      event.registrationOpen === false ||
      eventPhase(event) !== "upcoming" ||
      (event.registrationDeadline &&
        Date.parse(event.registrationDeadline) <= Date.now()) ||
      !Number.isFinite(startsAt) ||
      startsAt <= Date.now()
    )
      fail(409, "Registration for this event is closed.");
    if (
      db
        .prepare("SELECT id FROM registrations WHERE user_id=? AND event_id=?")
        .get(req.user.id, event.id)
    )
      fail(409, "You are already registered for this event.");
    const total = db
      .prepare(
        "SELECT COUNT(*) AS count FROM registrations WHERE event_id=? AND status!='cancelled'",
      )
      .get(event.id).count;
    if (event.capacity && total >= event.capacity)
      fail(409, "This event has reached capacity.");
    const registration = {
      id: randomUUID(),
      user_id: req.user.id,
      event_id: event.id,
      name: text(req.body.name ?? req.user.name, "Name", 2, 80),
      email: email(req.body.email ?? req.user.email),
      status: "registered",
      created_at: now(),
    };
    db.prepare(
      "INSERT INTO registrations (id,user_id,event_id,name,email,created_at) VALUES (?,?,?,?,?,?)",
    ).run(
      registration.id,
      registration.user_id,
      registration.event_id,
      registration.name,
      registration.email,
      registration.created_at,
    );
    res.status(201).json({
      registration: { ...registration, event },
      message: event.demo
        ? "Registration saved for this demonstration event. The final club schedule is not yet confirmed."
        : "You are registered.",
    });
  });
  app.post("/api/missions/:id/submit", signedIn, (req, res) => {
    const mission = getRecord("missions", req.params.id);
    if (!isPublished(mission)) fail(404, "Mission not found.");
    if (
      mission.status !== "active" ||
      !mission.deadline ||
      !(Date.parse(mission.deadline) > Date.now())
    )
      fail(409, "This mission is closed.");
    if (
      !db
        .prepare(
          "SELECT user_id FROM mission_enrollments WHERE user_id=? AND mission_id=?",
        )
        .get(req.user.id, mission.id)
    )
      fail(409, "Join this mission before submitting a solution.");
    if (
      db
        .prepare("SELECT id FROM submissions WHERE user_id=? AND mission_id=?")
        .get(req.user.id, mission.id)
    )
      fail(409, "You already submitted this mission.");
    const submission = {
      id: randomUUID(),
      user_id: req.user.id,
      mission_id: mission.id,
      title: text(req.body.title, "Title", 3, 160),
      url: link(req.body.url, "Solution URL", true),
      description: text(req.body.description, "Description", 20, 6000),
      status: "pending",
      points: 0,
      created_at: now(),
    };
    db.prepare(
      "INSERT INTO submissions (id,user_id,mission_id,title,url,description,created_at) VALUES (?,?,?,?,?,?,?)",
    ).run(
      submission.id,
      submission.user_id,
      submission.mission_id,
      submission.title,
      submission.url,
      submission.description,
      submission.created_at,
    );
    res.status(201).json({ submission });
  });
  app.get("/api/leaderboard", (req, res) => {
    const category = req.query.category;
    if (category && !POINT_CATEGORIES.includes(category))
      fail(400, "Choose a contribution category.");
    const rows = category
      ? db
          .prepare(
            "SELECT u.id,u.name,u.branch,u.year,SUM(x.delta) AS points FROM users u JOIN xp_transactions x ON x.user_id=u.id WHERE u.role='student' AND u.leaderboard_visible=1 AND x.category=? GROUP BY u.id HAVING SUM(x.delta)>0 ORDER BY points DESC,u.created_at ASC LIMIT 100",
          )
          .all(category)
      : db
          .prepare(
            "SELECT id,name,points,branch,year FROM users WHERE role='student' AND points>0 AND leaderboard_visible=1 ORDER BY points DESC,created_at ASC LIMIT 100",
          )
          .all();
    const members = rows.map((member, index) => ({
      ...member,
      position: index + 1,
      rank: rank(member.points, getLevels(db)),
    }));
    res.json({ members, categories: POINT_CATEGORIES });
  });
  app.get("/api/community", (_req, res) => {
    const posts = db
      .prepare(
        "SELECT p.*,u.name AS author FROM posts p JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 100",
      )
      .all()
      .map((post) => ({
        ...post,
        replies: db
          .prepare(
            "SELECT r.*,u.name AS author FROM replies r JOIN users u ON u.id=r.user_id WHERE r.post_id=? ORDER BY r.created_at LIMIT 100",
          )
          .all(post.id),
      }));
    res.json({ posts });
  });
  app.post("/api/community", signedIn, (req, res) => {
    const post = {
      id: randomUUID(),
      user_id: req.user.id,
      title: text(req.body.title, "Title", 5, 180),
      body: text(req.body.body, "Message", 10, 6000),
      category: text(req.body.category, "Category", 1, 60, "Discussion"),
      created_at: now(),
      author: req.user.name,
      replies: [],
    };
    db.prepare(
      "INSERT INTO posts (id,user_id,title,body,category,created_at) VALUES (?,?,?,?,?,?)",
    ).run(
      post.id,
      post.user_id,
      post.title,
      post.body,
      post.category,
      post.created_at,
    );
    res.status(201).json({ post });
  });
  app.post("/api/community/:id/reply", signedIn, (req, res) => {
    if (!db.prepare("SELECT id FROM posts WHERE id=?").get(req.params.id))
      fail(404, "Discussion not found.");
    const reply = {
      id: randomUUID(),
      post_id: req.params.id,
      user_id: req.user.id,
      body: text(req.body.body, "Reply", 2, 4000),
      created_at: now(),
      author: req.user.name,
    };
    db.prepare(
      "INSERT INTO replies (id,post_id,user_id,body,created_at) VALUES (?,?,?,?,?)",
    ).run(reply.id, reply.post_id, reply.user_id, reply.body, reply.created_at);
    res.status(201).json({ reply });
  });
  app.delete("/api/community/:id", signedIn, (req, res) => {
    const post = db
      .prepare("SELECT * FROM posts WHERE id=?")
      .get(req.params.id);
    if (!post) fail(404, "Discussion not found.");
    if (post.user_id !== req.user.id && req.user.role !== "admin")
      fail(403, "You can only delete your own discussions.");
    db.prepare("DELETE FROM posts WHERE id=?").run(post.id);
    audit(req.user.id, "delete_discussion", post.id);
    res.json({ success: true });
  });
  app.post("/api/subscribe", authLimit, (req, res) => {
    const address = email(req.body.email);
    const categories = list(req.body.categories, "Categories", 10);
    if (!categories.length)
      fail(400, "Choose at least one notification category.");
    const allowedCategories = [
      "Events",
      "Registration",
      "Deadlines",
      "Results",
      "AI Tools",
      "Opportunities",
      "PromptVerse",
      "Recruitment",
      "AI News",
      "New events",
      "Registration openings",
      "Competition deadlines",
      "New AI tools",
      "PromptVerse missions",
    ];
    if (
      categories.some(
        (category) =>
          !allowedCategories.some(
            (allowed) => allowed.toLowerCase() === category.toLowerCase(),
          ),
      )
    )
      fail(400, "Choose a supported notification category.");
    // Public subscriptions never overwrite existing preferences; an authenticated owner can update them.
    const existing = db
      .prepare("SELECT id FROM subscriptions WHERE email=?")
      .get(address);
    if (!existing)
      db.prepare(
        "INSERT INTO subscriptions (id,email,categories,created_at) VALUES (?,?,?,?)",
      ).run(randomUUID(), address, JSON.stringify(categories), now());
    else if (req.user?.email === address)
      db.prepare("UPDATE subscriptions SET categories=? WHERE email=?").run(
        JSON.stringify(categories),
        address,
      );
    if (req.user?.email === address) {
      res.json({
        subscription: { email: address, categories },
        message:
          "Your preferences have been saved. Email delivery is not enabled yet.",
      });
    } else {
      // Keep the public receipt identical for new and existing addresses. Existing
      // preferences remain private and can only be changed by their signed-in owner.
      res.json({
        message:
          "Thank you for your interest. New subscription requests are recorded; sign in to manage existing preferences. Email delivery is not enabled yet.",
      });
    }
  });
  app.delete("/api/subscribe", signedIn, (req, res) => {
    db.prepare("DELETE FROM subscriptions WHERE email=?").run(req.user.email);
    res.json({ success: true });
  });
  app.post("/api/applications", signedIn, (req, res) => {
    const team = text(req.body.team, "Team", 2, 80);
    const allowed = [
      "Research & Projects",
      "Webmaster",
      "Social Media",
      "PR / Event Management",
      "Technical Team",
    ];
    if (!allowed.includes(team)) fail(400, "Choose one of the listed teams.");
    if (
      db
        .prepare("SELECT id FROM applications WHERE user_id=? AND team=?")
        .get(req.user.id, team)
    )
      fail(409, "You have already applied to this team.");
    const application = {
      id: randomUUID(),
      user_id: req.user.id,
      team,
      portfolio: link(req.body.portfolio, "Portfolio URL"),
      motivation: text(req.body.motivation, "Motivation", 30, 5000),
      status: "submitted",
      created_at: now(),
    };
    db.prepare(
      "INSERT INTO applications (id,user_id,team,portfolio,motivation,created_at) VALUES (?,?,?,?,?,?)",
    ).run(
      application.id,
      application.user_id,
      application.team,
      application.portfolio,
      application.motivation,
      application.created_at,
    );
    res.status(201).json({ application });
  });
  app.post("/api/chat", (req, res) => {
    const message = text(req.body.message, "Message", 1, 1200).toLowerCase();
    const content = publicContent(getContent());
    let reply =
      "I’m the PRISM AI club guide, a rules-based helper. I can help you find events, explain PromptVerse, explore learning resources, or join the community. I do not use a generative AI model.";
    if (/event|workshop|schedule|venue/.test(message)) {
      const upcoming = content.events
        .filter(
          (event) =>
            !["past", "cancelled"].includes(event.status) &&
            Date.parse(event.startsAt) > Date.now(),
        )
        .sort(
          (first, second) =>
            Date.parse(first.startsAt) - Date.parse(second.startsAt),
        )
        .slice(0, 3);
      reply = upcoming.length
        ? `Explore the Events hub for the latest programme. ${upcoming.map((event) => `${event.demo ? "Demo: " : ""}${event.title} — ${event.date || new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(event.startsAt))}`).join("; ")}. ${upcoming.some((event) => event.demo) ? "Demonstration events are illustrative and need club confirmation. " : ""}Open an event to check registration availability.`
        : "No upcoming events have been published yet. Check the Events hub and Announcements for the next confirmed programme.";
    } else if (/join|recruit|member|apply/.test(message))
      reply =
        "Create a free student account, then visit Join the Team to share your interests in Research & Projects, Webmaster, Social Media, PR / Event Management, or the Technical Team. Applications are saved in your dashboard. Final recruitment dates will be announced by the club.";
    else if (/promptverse|mission|point|badge|leaderboard/.test(message)) {
      const mission = content.missions.find(
        (item) =>
          item.status === "active" && Date.parse(item.deadline) > Date.now(),
      );
      reply = `PromptVerse is our creative AI challenge space. ${mission ? `The current ${mission.demo ? "demonstration " : ""}mission is “${mission.title}”. Read the brief, build a solution, and submit its HTTPS link.` : "There is no active mission at the moment. Check PromptVerse for the next challenge."} An administrator reviews submissions before awarding XP. Ranks progress from Prompt Pioneer to AI Explorer, AI Innovator, and Prompt Master.`;
    } else if (
      /learn|resource|python|roadmap|course|ml|research/.test(message)
    ) {
      const roadmapCount = content.resources.filter(
        (resource) => resource.type === "roadmap",
      ).length;
      reply = content.resources.length
        ? `Start in the Knowledge Hub to explore ${content.resources.length} published learning resources. ${roadmapCount ? `Career Roadmaps contains ${roadmapCount} learning ${roadmapCount === 1 ? "path" : "paths"} with links to original documentation. ` : ""}Start with Python, build a small project, and document what you learn.`
        : "Learning resources have not been published yet. Check the Knowledge Hub and Career Roadmaps for club-curated materials as they become available.";
    } else if (/project|collaborat|team/.test(message))
      reply = `Explore the Projects page for published project directions, then use Community to find collaborators. ${content.projects.some((project) => project.demo) ? "Projects labeled as demonstrations are concept examples, not completed club achievements. " : ""}Share a specific problem, your skills, and the help you need.`;
    else if (/certificate/.test(message))
      reply =
        "Certificates are issued only after an administrator verifies event attendance. Issued certificates appear in your student dashboard with a public verification link. Registering alone does not earn a certificate.";
    else if (/contact|faculty|coordinator/.test(message)) {
      const faculty = content.team.filter(
        (member) =>
          !member.demo &&
          /faculty|coordinator/i.test(
            `${member.category} ${member.title} ${member.role}`,
          ),
      );
      reply = faculty.length
        ? `The About page lists ${faculty.map((member) => member.name || member.title).join(", ")}. Visit it for the club's published team details.`
        : "Verified faculty coordinator and club contact details will be published on the About page. No confirmed coordinator has been published yet.";
    }
    res.json({ reply, mode: "rules-based" });
  });
  app.post("/api/analytics", (req, res) => {
    const path = text(req.body.path, "Path", 1, 180);
    if (!/^\/[a-zA-Z0-9/_-]*$/.test(path))
      fail(
        400,
        "Provide a page path without query strings or personal information.",
      );
    db.prepare(
      "INSERT INTO analytics (day,path,views) VALUES (?,?,1) ON CONFLICT(day,path) DO UPDATE SET views=views+1",
    ).run(now().slice(0, 10), path);
    res.json({ success: true });
  });
  app.get("/api/certificates/:id", (req, res) => {
    const certificate = db
      .prepare(
        "SELECT id,event_title,participant_name,created_at FROM certificates WHERE id=?",
      )
      .get(req.params.id);
    if (!certificate) fail(404, "Certificate not found.");
    res.json({ certificate });
  });

  app.get("/api/admin", admin, (_req, res) => {
    const count = (table) =>
      db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;
    res.json({
      counts: {
        members: count("users"),
        registrations: count("registrations"),
        submissions: count("submissions"),
        applications: count("applications"),
        subscribers: count("subscriptions"),
        certificates: count("certificates"),
        pageViews: db
          .prepare("SELECT COALESCE(SUM(views),0) AS count FROM analytics")
          .get().count,
      },
      collections: getContent(),
      registrations: db
        .prepare(
          "SELECT * FROM registrations ORDER BY created_at DESC LIMIT 500",
        )
        .all(),
      submissions: db
        .prepare(
          "SELECT s.*,u.name AS name FROM submissions s JOIN users u ON u.id=s.user_id ORDER BY s.created_at DESC LIMIT 500",
        )
        .all(),
      applications: db
        .prepare(
          "SELECT a.*,u.name AS name,u.email AS email FROM applications a JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 500",
        )
        .all(),
      members: db
        .prepare("SELECT * FROM users ORDER BY created_at DESC LIMIT 500")
        .all()
        .map(publicUser),
      subscribers: db
        .prepare(
          "SELECT * FROM subscriptions ORDER BY created_at DESC LIMIT 500",
        )
        .all()
        .map((row) => ({ ...row, categories: JSON.parse(row.categories) })),
      analytics: db
        .prepare("SELECT * FROM analytics ORDER BY day DESC,path LIMIT 500")
        .all(),
    });
  });
  const collectionGuard = (req, _res, next) => {
    if (!collections.includes(req.params.collection))
      fail(404, "Content collection not found.");
    next();
  };
  function validatedRecord(req, existing) {
    const record = safeContent({ ...(existing ?? {}), ...req.body });
    record.id = existing?.id ?? randomUUID();
    record.title = text(record.title, "Title", 2, 180);
    record.description = text(record.description, "Description", 2, 12000);
    record.category = text(record.category, "Category", 1, 80, "General");
    if (req.params.collection === "impact") {
      if (!Number.isFinite(record.value) || record.value < 0)
        fail(400, "Impact value must be a nonnegative number.");
      if (typeof record.verified !== "boolean")
        fail(400, "Specify whether this measure is verified or a goal.");
      if (record.verified)
        record.sourceUrl = link(record.sourceUrl, "Verification source", true);
    }
    for (const field of [
      "startsAt",
      "endsAt",
      "deadline",
      "registrationDeadline",
      "publishAt",
      "expiresAt",
    ]) {
      if (
        record[field] !== undefined &&
        record[field] !== null &&
        record[field] !== "" &&
        (typeof record[field] !== "string" ||
          !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(
            record[field],
          ) ||
          !Number.isFinite(Date.parse(record[field])))
      )
        fail(
          400,
          `${field} must be a valid ISO timestamp with a timezone offset or Z.`,
        );
    }
    if (
      record.startsAt &&
      record.endsAt &&
      Date.parse(record.endsAt) <= Date.parse(record.startsAt)
    )
      fail(400, "endsAt must be after startsAt.");
    if (
      record.publishAt &&
      record.expiresAt &&
      Date.parse(record.expiresAt) <= Date.parse(record.publishAt)
    )
      fail(400, "Expiration must be after publication.");
    if (
      record.registrationDeadline &&
      record.startsAt &&
      Date.parse(record.registrationDeadline) > Date.parse(record.startsAt)
    )
      fail(400, "Registration deadline must not follow the event start.");
    if (
      record.publicationStatus &&
      !["draft", "published", "archived"].includes(record.publicationStatus)
    )
      fail(400, "Choose draft, published, or archived.");
    if (record.timezone) {
      try {
        new Intl.DateTimeFormat("en", { timeZone: record.timezone }).format();
      } catch {
        fail(400, "Choose a valid IANA timezone.");
      }
    }
    for (const field of ["demo", "registrationOpen"])
      if (record[field] !== undefined && typeof record[field] !== "boolean")
        fail(400, `${field} must be a boolean.`);
    if (
      record.capacity !== undefined &&
      (!Number.isInteger(record.capacity) ||
        record.capacity < 1 ||
        record.capacity > 100000)
    )
      fail(400, "Capacity must be a positive whole number.");
    if (
      record.maxPoints !== undefined &&
      (!Number.isInteger(record.maxPoints) ||
        record.maxPoints < 0 ||
        record.maxPoints > 1000)
    )
      fail(400, "Mission points must be between 0 and 1000.");
    record.demo = record.demo ?? false;
    return record;
  }
  app.post(
    "/api/admin/content/:collection",
    admin,
    collectionGuard,
    (req, res) => {
      const record = validatedRecord(req);
      db.prepare(
        "INSERT INTO content (collection,id,data,updated_at) VALUES (?,?,?,?)",
      ).run(req.params.collection, record.id, JSON.stringify(record), now());
      audit(
        req.user.id,
        "create_content",
        `${req.params.collection}/${record.id}`,
      );
      res.status(201).json({ record });
    },
  );
  app.patch(
    "/api/admin/content/:collection/:id",
    admin,
    collectionGuard,
    (req, res) => {
      const existing = getRecord(req.params.collection, req.params.id);
      if (!existing) fail(404, "Content not found.");
      const record = validatedRecord(req, existing);
      db.prepare(
        "UPDATE content SET data=?,updated_at=? WHERE collection=? AND id=?",
      ).run(JSON.stringify(record), now(), req.params.collection, existing.id);
      audit(
        req.user.id,
        "update_content",
        `${req.params.collection}/${existing.id}`,
      );
      res.json({ record });
    },
  );
  app.delete(
    "/api/admin/content/:collection/:id",
    admin,
    collectionGuard,
    (req, res) => {
      if (!getRecord(req.params.collection, req.params.id))
        fail(404, "Content not found.");
      if (
        req.params.collection === "events" &&
        db
          .prepare("SELECT id FROM registrations WHERE event_id=? LIMIT 1")
          .get(req.params.id)
      )
        fail(
          409,
          "This event has registrations. Mark it cancelled instead of deleting it.",
        );
      if (
        req.params.collection === "missions" &&
        db
          .prepare("SELECT id FROM submissions WHERE mission_id=? LIMIT 1")
          .get(req.params.id)
      )
        fail(
          409,
          "This mission has submissions. Mark it closed instead of deleting it.",
        );
      db.prepare("DELETE FROM content WHERE collection=? AND id=?").run(
        req.params.collection,
        req.params.id,
      );
      audit(
        req.user.id,
        "delete_content",
        `${req.params.collection}/${req.params.id}`,
      );
      res.json({ success: true });
    },
  );
  app.patch("/api/admin/submissions/:id", admin, (req, res) => {
    const submission = db
      .prepare("SELECT * FROM submissions WHERE id=?")
      .get(req.params.id);
    if (!submission) fail(404, "Submission not found.");
    if (submission.status === "revoked")
      fail(409, "This award was reversed. Its original review is preserved.");
    const status = text(req.body.status, "Status", 1, 30);
    if (!["pending", "approved", "rejected"].includes(status))
      fail(400, "Choose pending, approved, or rejected.");
    const points = req.body.points ?? submission.points;
    const maxPoints =
      getRecord("missions", submission.mission_id)?.maxPoints ?? 250;
    if (!Number.isInteger(points) || points < 0 || points > maxPoints)
      fail(400, `Points must be a whole number between 0 and ${maxPoints}.`);
    if (
      submission.awarded &&
      (status !== "approved" || points !== submission.points)
    )
      fail(
        409,
        "An awarded submission is locked to preserve its points record.",
      );
    db.exec("BEGIN IMMEDIATE");
    try {
      if (status === "approved" && !submission.awarded) {
        if (points > 0)
          writeXp(db, {
            userId: submission.user_id,
            delta: points,
            category: "PromptVerse",
            source: "mission",
            sourceId: submission.id,
            reason: "Administrator verified this mission submission.",
            evidenceUrl: submission.url,
            actorId: req.user.id,
          });
        db.prepare(
          "UPDATE submissions SET status=?,points=?,awarded=1,reviewed_by=? WHERE id=?",
        ).run(status, points, req.user.id, submission.id);
      } else
        db.prepare(
          "UPDATE submissions SET status=?,reviewed_by=? WHERE id=?",
        ).run(status, req.user.id, submission.id);
      audit(req.user.id, "review_submission", submission.id);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    res.json({
      submission: db
        .prepare("SELECT * FROM submissions WHERE id=?")
        .get(submission.id),
    });
  });
  app.patch("/api/admin/applications/:id", admin, (req, res) => {
    const status = text(req.body.status, "Status", 1, 30);
    if (
      !["submitted", "reviewing", "interview", "accepted", "rejected"].includes(
        status,
      )
    )
      fail(400, "Choose a valid application status.");
    if (
      !db.prepare("SELECT id FROM applications WHERE id=?").get(req.params.id)
    )
      fail(404, "Application not found.");
    db.prepare("UPDATE applications SET status=? WHERE id=?").run(
      status,
      req.params.id,
    );
    audit(req.user.id, "review_application", req.params.id);
    res.json({
      application: db
        .prepare("SELECT * FROM applications WHERE id=?")
        .get(req.params.id),
    });
  });
  app.patch("/api/admin/registrations/:id", admin, (req, res) => {
    const status = text(req.body.status, "Status", 1, 30);
    if (!["registered", "attended", "cancelled"].includes(status))
      fail(400, "Choose registered, attended, or cancelled.");
    if (
      !db.prepare("SELECT id FROM registrations WHERE id=?").get(req.params.id)
    )
      fail(404, "Registration not found.");
    if (
      status !== "attended" &&
      db
        .prepare("SELECT id FROM certificates WHERE registration_id=?")
        .get(req.params.id)
    )
      fail(409, "Attendance is locked after a certificate is issued.");
    db.prepare(
      "UPDATE registrations SET status=?,verified_by=? WHERE id=?",
    ).run(status, status === "attended" ? req.user.id : null, req.params.id);
    audit(req.user.id, "verify_attendance", req.params.id);
    res.json({
      registration: db
        .prepare("SELECT * FROM registrations WHERE id=?")
        .get(req.params.id),
    });
  });
  app.post("/api/admin/registrations/:id/certificate", admin, (req, res) => {
    const registration = db
      .prepare("SELECT * FROM registrations WHERE id=?")
      .get(req.params.id);
    if (!registration) fail(404, "Registration not found.");
    if (registration.status !== "attended" || !registration.verified_by)
      fail(409, "Verify attendance before issuing a certificate.");
    const event = getRecord("events", registration.event_id);
    if (event?.demo)
      fail(
        409,
        "Certificates cannot be issued for demonstration events. Publish a verified real event first.",
      );
    const existing = db
      .prepare(
        "SELECT id,event_title,participant_name,created_at FROM certificates WHERE registration_id=?",
      )
      .get(registration.id);
    if (existing) return res.json({ certificate: existing });
    const certificate = {
      id: randomUUID(),
      event_title: event?.title ?? "PRISM AI event",
      participant_name: registration.name,
      created_at: now(),
    };
    db.prepare(
      "INSERT INTO certificates (id,registration_id,user_id,event_title,participant_name,issued_by,created_at) VALUES (?,?,?,?,?,?,?)",
    ).run(
      certificate.id,
      registration.id,
      registration.user_id,
      certificate.event_title,
      certificate.participant_name,
      req.user.id,
      certificate.created_at,
    );
    audit(req.user.id, "issue_certificate", certificate.id);
    res.status(201).json({ certificate });
  });
  app.use("/api", (_req, res) =>
    res.status(404).json({ error: "API endpoint not found." }),
  );
  const distPath = options.distPath ?? resolve("dist");
  // Compress only public static responses; private API data stays no-store.
  app.use(compression());
  installPublicSite(app, {
    distPath,
    getContent: () => publicContent(getContent()),
    origin: options.appOrigin ?? process.env.APP_ORIGIN,
    indexable: process.env.INDEXABLE === "true",
  });
  app.use((error, _req, res, _next) => {
    if (error.type === "entity.too.large")
      return res.status(413).json({ error: "This request is too large." });
    if (error instanceof SyntaxError && "body" in error)
      return res.status(400).json({ error: "Invalid JSON." });
    if (error instanceof HttpError)
      return res.status(error.status).json({ error: error.message });
    console.error("[PRISM API]", error.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  });
  app.locals.db = db;
  app.locals.close = () => db.close();
  return app;
}
