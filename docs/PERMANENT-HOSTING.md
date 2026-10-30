# Permanent hosting boundary

The full platform needs **one persistent Node 24 service**, HTTPS, and a durable
SQLite volume. A Cloudflare Quick Tunnel depends on this computer and changes
address. A static Vercel deployment cannot run these account/admin workflows.

The existing Vercel project is `prism-ai-rnsit`. Do not create a duplicate. The
build guard deliberately rejects that target until a durable backend is wired
in; static `/api/content` and `/api/session` fixtures must not replace real data.
No hosting purchase or production migration is performed by this configuration.

## Deploy on an existing Docker host

1. Set APP_ORIGIN to the final HTTPS origin and provision ADMIN_EMAIL and a unique
   ADMIN_PASSWORD (12+ characters) through the host's secret manager. Never send
   these credentials in chat or commit them.
2. Run `docker compose up --build -d` from this repository. The service binds to
   loopback port 3001; put **one** trusted HTTPS reverse proxy in front of it.
   Forward the original host and client address. Do not expose the Node port
   directly to the internet. TRUST_PROXY assumes one proxy hop.
3. Keep the `prism-data` named volume between updates. Never run `down --volumes`.
   New production catalogs start empty; publish approved club content in Admin.
4. Use the included WAL-aware backup command with a fresh destination:
   `docker compose exec prism node scripts/backup.mjs /app/data/prism.sqlite /app/data/backup-2026-10-29.sqlite`.
   It refuses to overwrite an existing backup and verifies SQLite integrity.
   Store encrypted copies off-host. Test restoring
   a backup on a separate instance before launch. Do not copy a live database
   file by itself while writes are in progress.
5. Verify a disposable member signup/login/logout, event registration, project
   submission and admin approval on the real HTTPS origin. Restart the service
   and confirm the account/submission remain. Verify deep URLs and refreshes.
6. Configure uptime monitoring, disk usage alerts and operating-system updates.
   Enable indexing only after approved content and privacy/contact policies are
   ready. Email delivery/account recovery remain separate unfinished work.

Docker is not installed in the current workstation, so the container build and
host persistence cannot be claimed as verified here. The local Node tests use
isolated databases, including a real on-disk restart persistence test.

## Launch decision

The checked-in Vercel routing rule now targets `/` when `cleanUrls` is enabled,
instead of `/index.html`, following [Vercel's Vite SPA instructions](https://vercel.com/docs/frameworks/frontend/vite).
This corrects a configuration mismatch found during investigation of direct-route
404s. It has not been deployed or verified on Vercel. Do not bypass the hosting
guard to publish the full platform without its persistent API. If retaining Vercel
for the frontend later, explicitly route `/api` to the durable service and verify
cookies, origin checks and caching on that final architecture.

Use a fresh container build for launch. Local `dist` retains old hashed assets for
open browser tabs; it is not a substitute for a clean deployment artifact.

Do not call the site 100% ready while direct URLs fail, workflow tests fail,
accounts can disappear, or the deployment lacks persistent storage. A passing
build or a permanent-looking URL is not evidence of service reliability.
