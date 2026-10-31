# PRISM AI

## Latest screenshots

Captured on **31 October 2026** from the local production build at commit `99be6aa`, including the responsive header gap fix. These show the current source build; they do not certify that Vercel has been updated.

![PRISM AI homepage on desktop](docs/screenshots/desktop-home.png)

| Tablet | Phone |
| --- | --- |
| ![PRISM AI homepage on tablet](docs/screenshots/tablet-home.png) | ![PRISM AI homepage on phone](docs/screenshots/phone-home.png) |

[View the latest screenshot gallery and responsive gap checks](docs/screenshots/README.md).

## About the project

A PRISM AI club platform built with React, TypeScript, Vite, Express, and Node's SQLite module. The cinematic design combines original prism artwork, a dark neon palette, expressive typography, an interactive canvas, and scoped GSAP scroll motion. Supplied PRISM AI and RNSIT branding remains intact.

The application includes public discovery pages and a persistent local API for member workflows. Seed content is demonstration content and must be reviewed before public launch. A temporary public preview is available through Cloudflare Tunnel; permanent production hosting is still to be configured.

The [stabilization report](docs/stabilization-report.md) records the latest route diagnostics, real before/after captures, performance measurements and outstanding launch dependencies. The current [21-requirement acceptance matrix](docs/master-requirements-audit.md) separates completed, partial, future and blocked work.

## Run locally

Use Node.js **24.14 or later** and npm.

```powershell
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

When port 5173 is available, open [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite proxies `/api` requests to the Express service on port 3001. Keep the terminal running while using the app. If another application owns port 5173, leave it running and use `npm run build` followed by `npm start` to preview PRISM AI at [http://127.0.0.1:3001](http://127.0.0.1:3001).

If port 3001 belongs to another application, select a free API port and point Vite at it. The current local preview uses:

```powershell
$env:PORT = '4311'
$env:PRISM_API_ORIGIN = 'http://127.0.0.1:4311'
npm run dev
```

Create an ordinary member account through the site's sign-in dialog. Passwords require at least 12 characters. Server records persist in the SQLite database between restarts; clearing browser storage does not erase them.

## Administrator setup

Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters in your local `.env`, then restart the API. Use the configured account to sign in and access the admin route. There is no shared default administrator password. Keep `.env` and the database out of version control, and use a deployment secret manager for hosted credentials.

These variables provision a new administrator; changing `ADMIN_PASSWORD` does not rotate an existing account's password. Self-service password recovery, password changes, and email verification are not yet implemented.

## Production build

```powershell
npm run build
npm start
```

The Express service serves the compiled `dist` frontend and its API. Deploy with a persistent writable disk for the SQLite database. Use HTTPS, production environment settings, and a reverse proxy or hosting platform configured for the application's port. Read [launch readiness](docs/launch-readiness.md) before publishing.

## Temporary public preview

The PowerShell 7 helper starts the compiled application on loopback port 4312 and exposes it through an HTTPS Cloudflare Quick Tunnel. It uses the existing database and sets secure cookies and the public origin check. Only the compiled app and API are served; the project folder and development server are not exposed.

```powershell
npm run build
pwsh -File scripts/public-preview.ps1
```

The helper prints the public URL and records the running process IDs and address in ignored `.local-preview/public.json`. The official `cloudflared` executable must be installed at `%LOCALAPPDATA%\PRISM\tools\cloudflared.exe`; the current installation is version 2026.10.2, verified against the official release checksum.

Keep the computer online, the D: drive attached, and both helper processes running. Restarting the tunnel generates a different URL. This is a development preview with no uptime guarantee, not permanent production hosting. Stop it without stopping other applications:

```powershell
pwsh -File scripts/public-preview.ps1 -Action Stop
```

Access to the existing `tejas-ai-6791s-projects/prism-ai-rnsit` Vercel project was verified, including the MCP connection on 29 October 2026. The existing production domain has not been replaced. This SQLite-backed app requires persistent Node hosting or a shared database adaptation before a permanent serverless deployment. See [persistent hosting preparation](docs/PERMANENT-HOSTING.md) and the [30 October verification report](docs/FINAL-STABILIZATION-2026-10-30.md). The Vercel build guard intentionally prevents publishing static API fixtures as a working backend.

## Verification

```powershell
npm run check
npm test
npm run build
npm run test:e2e
```

The browser suite starts its own disposable in-memory API on port **4180** and serves the compiled build. It never opens the club's database or `.env`. Microsoft Edge is the default browser on this Windows workspace. To use downloaded Chromium instead:

```powershell
npx playwright install chromium
$env:PLAYWRIGHT_CHANNEL = 'chromium'
npm run test:e2e
```

Playwright checks 20 routes at nine viewport widths, all 17 reported internal routes with refresh, browser history, member/admin workflows, project approval, XP corrections and opt-in privacy, dialogs, spectrum motion, and automated accessibility. It writes a report to `playwright-report/` and retains screenshots and traces for failed tests.

The build stages complete assets before switching the HTML entrypoint and retains earlier hashed modules for existing tabs. Deploy the full `dist` directory, including retained assets. Missing asset URLs correctly return 404 rather than application HTML. Review `docs/master-transformation-report.md` for migration, release scope and remaining service dependencies.

The same atomic entrypoint also contains a build-time anonymous homepage shell and its matching CSS. Express serves this shell only for `/`; React hydrates it while catalog and private account data continue to come from the API. A failed lazy-module download permits one automatic document reload per minute in a tab, preserving the deep URL. Persistent failures retain the manual recovery screen. CSS stays in the main stylesheet so blocking a separate page stylesheet cannot reject the lazy JavaScript import.

Content creation uses collection-specific fields, native date/time inputs, switches and repeatable speaker/schedule rows. Pickers use the displayed device timezone and save explicit UTC timestamps; unchanged existing timestamps and unexposed record fields are preserved. No raw JSON is required in the editor.

With the compiled app available on port 3001, `node scripts/accessibility.mjs` audits public pages and overlays. `node scripts/performance.mjs` starts an isolated in-memory application and records separate Lighthouse mobile and desktop reports in `artifacts/`; set `PRISM_PERF_DIR` to retain separate runs. Set `PRISM_BASE_URL` only when measuring another running PRISM instance. `scripts/stabilization-routes.mjs` reads the managed public preview address (or `PRISM_AUDIT_BASE_URL`) and checks direct visits, refreshes and real internal links in a fresh browser context for each route. These audit scripts default to Edge.

## Project layout

- `src/`: React application, public pages, member interactions, and visual system.
- `server/`: Express API, validation, authentication, persistence, and seed content.
- `public/brand/`: supplied PRISM AI and RNSIT branding.
- `public/art/`: original AI-generated prism artwork, compressed for desktop and mobile.
- `tests/`: backend integration and Playwright browser checks.
- `docs/`: architecture decisions and launch requirements.

See [architecture](docs/architecture.md) for deployment assumptions and [launch readiness](docs/launch-readiness.md) for the external services and real club content still needed for launch.

See [redesign review](docs/redesign-review.md) for the creative direction, implementation decisions, and measured verification results.

The [Good Company update](docs/good-company-design.md) adds layered community visuals, compact mobile collections, and grouped navigation. The subsequent [Spectrum Journey redesign](docs/spectrum-journey.md) connects Explore, Innovate, and Impact through native scroll navigation and an interactive optical installation. Use `node scripts/capture-experience.mjs` to capture the current desktop and phone views.
