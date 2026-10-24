// Disposable browser-test server. Never opens the club's database or .env file.
import { createApp } from "../server/app.mjs";
import { seedContent } from "../server/seed.mjs";

if (!process.env.PRISM_TEST_ADMIN_PASSWORD)
  throw new Error("Start the disposable server through Playwright.");

// Keep workflow fixtures open after the editorial demonstration dates expire.
// This module mutates only this process's seed objects, never the source or live DB.
for (const [index, event] of seedContent.events.entries()) {
  const startsAt = new Date(Date.now() + (index + 1) * 7 * 86400000);
  event.startsAt = startsAt.toISOString();
  event.endsAt = new Date(startsAt.getTime() + 3 * 3600000).toISOString();
  event.date = event.startsAt.slice(0, 10);
}
for (const mission of seedContent.missions)
  mission.deadline = new Date(Date.now() + 30 * 86400000).toISOString();

const app = createApp({
  databasePath: ":memory:",
  rateLimit: 100000,
  authRateLimit: 1000,
  adminEmail: "browser-admin@example.test",
  adminPassword: process.env.PRISM_TEST_ADMIN_PASSWORD,
});
const server = app.listen(4180, "127.0.0.1", () =>
  console.log("Isolated test platform: http://127.0.0.1:4180"),
);
const close = () =>
  server.close(() => {
    app.locals.close();
    process.exit(0);
  });
process.once("SIGINT", close);
process.once("SIGTERM", close);
