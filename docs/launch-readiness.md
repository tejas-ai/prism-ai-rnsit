# PRISM AI launch readiness

This repository is a fresh implementation. Development examples are not evidence of real club events, awards, student achievements, registrations, or partnerships. Keep demonstration content labeled until club administrators replace it with approved information.

## Before a public launch

1. Confirm club ownership and publication permission for the supplied branding, faculty details, team biographies, project material, and event photography.
2. Replace demonstration content with approved dates, venues, registration rules, speaker details, project links, and social accounts. Check event time zones and submission deadlines.
3. Set deployment environment variables using the hosting provider's secret manager. Provision a named administrator through `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD`; do not commit credentials.
4. Serve the app over HTTPS. Keep the database on persistent storage and arrange backups and recovery testing. A container's temporary filesystem is not persistent storage.
5. Test signup, logout, registration, submission, and administration using a non-admin account and a separate administrator account on the deployed origin.
6. Configure an email or web-push provider before promising outgoing notifications. Saved subscription preferences alone do not deliver messages.
7. Add an approved AI provider and server-side API credentials before describing the club assistant or playground as model-powered. Do not expose provider keys to browser code.
8. Publish privacy, retention, moderation, contact, and event-specific policies appropriate to the real service. Define who can review student data and delete it on request.
9. Run the automated tests and inspect the deployed site at phone, tablet, and desktop sizes, with keyboard navigation and reduced motion enabled.

## Deployment boundary

The default architecture is a single Node application with a local SQLite database. It is suitable for local development and a single persistent application instance. Multiple application replicas require a shared persistence design and coordination for sessions, rate limits, and background work.

The repository does not itself provision a domain, hosting account, email delivery service, push notification service, object storage, AI credits, or institutional identity provider. A successful production build validates compilation; it does not establish that these external services are configured.

## Verification scope

The backend integration suite exercises server behavior in isolated test databases. The browser suite starts a disposable server with an in-memory database on port 4180 and serves the compiled frontend. It creates test accounts and contributions without opening the club's saved database. Build before running the browser suite.

New production databases start without example events or missions unless `DEMO_CONTENT=1` is explicitly configured. Existing database content is preserved, so switching to production does not remove previously seeded examples. The Dockerfile provides a non-root Node runtime and a database volume; container deployment still requires the environment and persistent storage described above.
