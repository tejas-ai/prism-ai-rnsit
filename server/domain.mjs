export const DEFAULT_LEVELS = [
  { name: "Prompt Pioneer", threshold: 0 },
  { name: "AI Explorer", threshold: 250 },
  { name: "AI Innovator", threshold: 1000 },
  { name: "Prompt Master", threshold: 2500 },
];
export const POINT_CATEGORIES = [
  "PromptVerse",
  "Competitions",
  "Hackathons",
  "Workshops",
  "Projects",
  "Research",
  "Open Source",
  "Event Participation",
];
export function isPublished(record, at = Date.now()) {
  if (!record) return false;
  if (
    ["draft", "archived", "unpublished"].includes(
      String(record.publicationStatus).toLowerCase(),
    )
  )
    return false;
  if (
    ["draft", "archived", "unpublished"].includes(
      String(record.status).toLowerCase(),
    )
  )
    return false;
  if (record.approvalStatus && record.approvalStatus !== "approved")
    return false;
  if (
    record.publishAt &&
    (!Number.isFinite(Date.parse(record.publishAt)) ||
      Date.parse(record.publishAt) > at)
  )
    return false;
  if (
    record.expiresAt &&
    (!Number.isFinite(Date.parse(record.expiresAt)) ||
      Date.parse(record.expiresAt) <= at)
  )
    return false;
  return true;
}
export function eventPhase(record, at = Date.now()) {
  if (record.status === "cancelled") return "cancelled";
  if (record.status === "completed") return "past";
  const start = Date.parse(record.startsAt),
    end = Date.parse(record.endsAt);
  if (Number.isFinite(end) && end <= at) return "past";
  if (Number.isFinite(start) && start <= at)
    return Number.isFinite(end) && end > at ? "ongoing" : "past";
  return "upcoming";
}
export function publicContent(catalog, at = Date.now()) {
  return Object.fromEntries(
    Object.entries(catalog).map(([collection, records]) => [
      collection,
      records
        .filter((record) => isPublished(record, at))
        .map((record) =>
          collection === "events"
            ? {
                ...record,
                status: eventPhase(record, at),
                timezone: record.timezone || "Asia/Kolkata",
              }
            : record,
        ),
    ]),
  );
}
export function getLevels(db) {
  const row = db
    .prepare("SELECT value FROM platform_settings WHERE key=?")
    .get("xpLevels");
  return row ? JSON.parse(row.value) : DEFAULT_LEVELS;
}
export function migratePlatform(db) {
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS platform_settings (key TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS project_submissions (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),data TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',review_note TEXT NOT NULL DEFAULT '',reviewed_by TEXT REFERENCES users(id),published_id TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS project_submission_owner ON project_submissions(user_id,created_at);
      CREATE TABLE IF NOT EXISTS mission_enrollments (user_id TEXT NOT NULL REFERENCES users(id),mission_id TEXT NOT NULL,joined_at TEXT NOT NULL,PRIMARY KEY(user_id,mission_id));
      CREATE TABLE IF NOT EXISTS xp_transactions (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),delta INTEGER NOT NULL CHECK(delta!=0),category TEXT NOT NULL,source TEXT NOT NULL,source_id TEXT NOT NULL,reason TEXT NOT NULL,evidence_url TEXT NOT NULL DEFAULT '',actor_id TEXT REFERENCES users(id),reversal_of TEXT UNIQUE REFERENCES xp_transactions(id),created_at TEXT NOT NULL,UNIQUE(source,source_id));
      CREATE INDEX IF NOT EXISTS xp_owner_time ON xp_transactions(user_id,created_at);
      CREATE TABLE IF NOT EXISTS community_reports (id TEXT PRIMARY KEY,post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,reporter_id TEXT NOT NULL REFERENCES users(id),reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',reviewed_by TEXT REFERENCES users(id),created_at TEXT NOT NULL,UNIQUE(post_id,reporter_id));
    `);
    if (
      !db
        .prepare("PRAGMA table_info(users)")
        .all()
        .some((column) => column.name === "leaderboard_visible")
    )
      db.exec(
        "ALTER TABLE users ADD COLUMN leaderboard_visible INTEGER NOT NULL DEFAULT 0 CHECK(leaderboard_visible IN (0,1))",
      );
    const version = "2026-10-platform-workflows-v1";
    if (
      !db
        .prepare("SELECT version FROM schema_migrations WHERE version=?")
        .get(version)
    ) {
      const stamp = new Date().toISOString();
      db.prepare(
        "INSERT OR IGNORE INTO platform_settings(key,value) VALUES(?,?)",
      ).run("xpLevels", JSON.stringify(DEFAULT_LEVELS));
      db.exec(
        "INSERT OR IGNORE INTO mission_enrollments(user_id,mission_id,joined_at) SELECT user_id,mission_id,created_at FROM submissions",
      );
      const insert = db.prepare(
        "INSERT OR IGNORE INTO xp_transactions(id,user_id,delta,category,source,source_id,reason,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
      );
      for (const row of db
        .prepare("SELECT * FROM submissions WHERE awarded=1 AND points>0")
        .all())
        insert.run(
          `mission-${row.id}`,
          row.user_id,
          row.points,
          "PromptVerse",
          "mission",
          row.id,
          "Migrated existing reviewed mission award",
          row.reviewed_by,
          row.created_at,
        );
      for (const user of db.prepare("SELECT id,points FROM users").all()) {
        const sum = db
          .prepare(
            "SELECT COALESCE(SUM(delta),0) AS value FROM xp_transactions WHERE user_id=?",
          )
          .get(user.id).value;
        if (user.points !== sum)
          insert.run(
            `opening-${user.id}`,
            user.id,
            user.points - sum,
            "Legacy balance",
            "migration",
            user.id,
            "Preserved pre-ledger balance; historical evidence not supplied",
            null,
            stamp,
          );
      }
      db.prepare(
        "INSERT INTO schema_migrations(version,applied_at) VALUES(?,?)",
      ).run(version, stamp);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
