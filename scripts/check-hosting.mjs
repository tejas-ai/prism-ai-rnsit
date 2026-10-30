// The current persistence layer is synchronous local SQLite. A successful
// static build is not a working deployment of accounts, admin and submissions.
if (process.env.VERCEL === '1') {
  console.error('Deployment blocked: PRISM AI requires a persistent Node service and SQLite volume. Do not publish static API fixtures or an in-memory serverless database. See docs/PERMANENT-HOSTING.md.');
  process.exitCode = 1;
}
