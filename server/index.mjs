import { resolve } from "node:path";
import { createApp } from "./app.mjs";

try {
  process.loadEnvFile();
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error("PORT must be a valid port number.");
if (process.env.NODE_ENV === "production" && !process.env.APP_ORIGIN)
  throw new Error(
    "Set APP_ORIGIN to the public HTTPS origin before production deployment.",
  );
if (
  process.env.NODE_ENV === "production" &&
  !process.env.APP_ORIGIN?.startsWith("https://")
)
  throw new Error("Production APP_ORIGIN must use HTTPS.");
if (Boolean(process.env.ADMIN_EMAIL) !== Boolean(process.env.ADMIN_PASSWORD))
  throw new Error(
    "Set both ADMIN_EMAIL and ADMIN_PASSWORD to provision an administrator.",
  );
const app = createApp({
  databasePath: resolve(process.env.DATABASE_PATH ?? "data/prism.sqlite"),
  seed:
    process.env.DEMO_CONTENT === "1" ||
    (process.env.DEMO_CONTENT !== "0" && process.env.NODE_ENV !== "production"),
});
const server = app.listen(port, process.env.HOST ?? "127.0.0.1", () => {
  console.log(
    `PRISM AI API listening on http://${process.env.HOST ?? "127.0.0.1"}:${port}`,
  );
  if (!process.env.ADMIN_EMAIL)
    console.log(
      "No administrator credentials configured. Set ADMIN_EMAIL and ADMIN_PASSWORD before using the admin dashboard.",
    );
});
function shutdown() {
  server.close(() => {
    app.locals.close();
    process.exit(0);
  });
  server.closeIdleConnections();
  setTimeout(() => process.exit(1), 10000).unref();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
