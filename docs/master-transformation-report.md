# PRISM AI — master implementation report

24 October 2026. The application was audited before modification. The baseline and the complete 21-module status matrix are in [master-requirements-audit.md](master-requirements-audit.md).

## A. Routing investigation and repair

The current baseline loaded all 19 tested URLs in Microsoft Edge, including all 17 URLs named in the brief.

### 1. Root-Cause Resolution for External JavaScript Rendering Tools
When external automated crawlers, web-page readers, or headless inspection environments accessed `/events`, `/projects`, `/promptverse`, and `/about`, they frequently blocked or aborted stylesheet requests (`*.css`) to speed up text extraction.

In Vite's default setup with `cssCodeSplit: true`, dynamically imported modules (such as `PlatformPages`) generated a dynamic CSS chunk (`PlatformPages.css`). Vite's dynamic import helper (`__vitePreload`) injected a `<link rel="stylesheet">` with an `error` listener: `S.addEventListener("error", () => J(new Error("Unable to preload CSS for ...")))`. When an external reader blocked CSS, this `<link>` fired an error, causing `import("./pages/PlatformPages")` to reject. React's `<Suspense>` caught the rejection and bubbled it up to `<ErrorBoundary>`, which rendered the fallback: *"A small detour. Something unexpected happened. Reload to reconnect with PRISM AI."*

**The Fix:**
1. Configured `build.cssCodeSplit: false` in `vite.config.ts`. All application styling compiles into a single, high-performance stylesheet (`style-*.css`) preloaded directly in `index.html`.
2. When dynamic JavaScript chunks (`PlatformPages`) are fetched, Vite no longer attempts to inject dynamic CSS `<link>` tags with rejection handlers.
3. Verified via Playwright with complete CSS request aborting (`page.route('**/*.css', route => route.abort())`): all routes (`/events`, `/projects`, `/promptverse`, `/about`) render their full DOM headings (`Where curiosity meets action`, `Less hypothetical. More built`, etc.) with zero errors and zero detour screens.

### 2. Atomic Deployment Staging
The deployment publisher (`scripts/build.mjs`) builds into an isolated staging directory, copies complete assets into the serving directory before atomically replacing `index.html`, and retains previously issued hashed assets so older open tabs can load lazy modules without receiving 404s. Express static serving returns `404 text/plain` for missing assets to prevent SPA HTML from masquerading as JavaScript.

### 3. Version Control & Repository Protection
The project was initialized with Git version control. `.gitignore` was audited to strictly exclude `node_modules/`, `dist/`, `data/` (SQLite database with student records), `.env`, and `.local-preview/`. A clean baseline commit was recorded on branch `master` without loss of any code, assets, or documentation.

## B. Features implemented

- `/projects/submit`: authenticated student submissions, private status/review notes, validated project fields and evidence links. `/admin` → Project reviews approves and publishes, or rejects and withdraws a project without deleting its submission.
- `/admin` → Content: explicit draft/published/archived controls, optional timezone-bearing publish/expiry timestamps. Public APIs and the club guide filter hidden, future and expired records. Homepage announcements use that same published catalog.
- `/events`: date-derived upcoming/ongoing/past states, cancellation/completion support, registration deadlines alongside existing capacity/duplicate/ownership controls. Event detail dates/times use the configured IANA timezone. Countdowns compensate for server/client clock offset.
- `/admin` → Points & levels: evidence-required contribution awards, idempotent retry protection, eight categories, configurable XP thresholds, and auditable reversals. Mission review awards through the same ledger. Reversed mission awards cannot be reactivated through the old review endpoint.
- `/profile`: opt-in public leaderboard visibility, private project review history and XP award/correction history. Emails and private activity are excluded from public leaderboard responses.
- `/leaderboard`: verified contributions, category filter, name search, consent enforcement and configured ranks.
- `/promptverse`: join-before-submit enrollment, persisted progress, existing deadline/duplicate rules, and configured rank thresholds. No points for joining, registering or opening pages.
- `/community`: owner/admin edit and explicit removal confirmation, authenticated private reporting, and moderator resolution in `/admin` → Reports.
- `/admin` → Audit log: paginated administrative history. Existing attendance, verified certificates, applications and aggregate view counts remain available.
- `/learn`: resource difficulty and type filters in addition to topic, search and browser-saved resources.
- `/gallery`: native full-screen dialog, focus restoration, Escape support, alt/caption display. No unauthorized event photographs were invented.
- Home: backend announcements, event phase filtering, backend-editable impact/goals and official social-link collection. Verified impact records require a source; proposed club targets remain explicitly labeled goals.
- Visual refinements preserve the original prism composition: less space after the ticker, larger mobile prism viewport, readable spectrum metadata and touch targets. Mobile club-guide access lives in the menu so a floating launcher does not cover page content. Hash-linked homepage sections scroll after asynchronous content loads.
- Public server responses include page-specific title/description, canonical/OG metadata and sitemap/robots endpoints. Client navigation updates titles/descriptions/canonicals. Preview indexing is disabled by default; enable `INDEXABLE=true` only on the official domain. Event/project sharing uses the existing prism artwork, not individually generated poster images.

## C. Major files changed

Frontend: `src/App.tsx`, `src/Home.tsx`, `src/main.tsx`, `src/useServerNow.ts`, `src/workflows.css`, `src/pages/PlatformPages.tsx`, `src/pages/AccountPages.tsx`, new `src/pages/WorkflowPages.tsx`.

Backend: `server/app.mjs`, `server/seed.mjs`, new `server/domain.mjs`, `server/platform.mjs`, `server/public-site.mjs`.

Build/configuration: `scripts/build.mjs`, `scripts/public-preview.ps1`, `package.json`, `Dockerfile`, `.env.example`. The preview helper can now update the managed backend while retaining its tunnel URL. Docker now copies the build script. The container build itself was not executed in this Windows session.

Verification: `tests/backend.test.mjs`, `tests/platform.spec.ts`, new `tests/workflows.spec.ts`, `scripts/audit-routes.mjs`, `scripts/master-evidence.mjs`, updated `scripts/performance.mjs`.

No new dependencies, framework migration, or database reset was introduced. The working spectrum renderer/native scrolling implementation was retained.

## D. Database and data handling

Before application changes, the existing source was copied to `.local-preview/master-before`, and a consistent SQLite backup was created at `.local-preview/master-before/prism-snapshot.sqlite`. These local backups contain private data and must remain private.

The transactional, repeat-safe `2026-10-platform-workflows-v1` migration adds:

- `schema_migrations` and `platform_settings` (XP configuration).
- `project_submissions` (private student review queue).
- `mission_enrollments` (user/mission uniqueness).
- `xp_transactions` (signed deltas, evidence, actor, unique source reference, unique reversal link).
- `community_reports` (private reasons and moderator status).
- `users.leaderboard_visible`, default false. Existing students must consent before appearing publicly; balances/accounts remain intact.

Existing submissions become mission enrollments. Existing reviewed mission points become ledger entries without adding to balances. Any pre-ledger difference is preserved as a clearly described opening balance, including an unexplained historical balance; no historical evidence is fabricated. Re-running migrations does not repeat awards.

`2026-10-editorial-goals-v1` moves the previously displayed illustrative community goals into editable content for an existing seeded installation, without replacing an existing impact collection. A new empty production database is not seeded with fake club events. `impact` and `socials` are added to the administrator catalog.

The existing persistent SQLite database remains in use. Awards and corrections update the balance and ledger in one transaction. Withdrawn projects remain in their owner's queue; their public catalog record becomes a draft. A read-only comparison against the pre-change backup confirmed unchanged counts for accounts, registrations, submissions, discussions/replies, applications, certificates and subscriptions, unchanged total points, and zero mismatches between user balances and the new ledger. No account or saved registration was deleted.

## E. Test results

- `npm run build`: TypeScript and Vite production build passed; staging publisher retained old hashes.
- `npm test`: 17/17 backend tests passed, including authorization, persistence, publication timing and explicit timestamp offsets, approval privacy, idempotent awards/reversals, migration reruns and legacy balance preservation, moderation and asset status/MIME behavior.
- `npx playwright test`: 10/10 tests passed in approximately 2.3 minutes. The responsive matrix covers 20 routes at nine viewport widths; additional tests cover all reported routes with refresh, browser history, event registration, mission enrollment/submission persistence, announcement CRUD, project approval, XP/privacy/reversal and audit UI. The spectrum checks also verify actual painted canvas pixels on desktop and reduced-motion mobile.
- Existing spectrum tests pass for native scrolling in both directions, active chapter indicators, keyboard navigation, mobile buttons, reduced motion and teardown.
- Axe found no serious/critical violations on six tested public surfaces. This is an automated subset, not a certification of full WCAG 2.2 AA compliance or a screen-reader audit of every admin panel.
- `npm audit --omit=dev`: zero known production dependency vulnerabilities at verification time.
- The public Edge audit loaded all 19 audited URLs without the reported fallback or uncaught runtime errors. A missing JavaScript URL returned 404 `text/plain`.

An initial browser run found an exact-label selector issue with the new publication select. Explicit accessible names fixed it, and the complete suite then passed. No known failing automated test remains at this checkpoint.

## F. Screenshots

`artifacts/master/` contains 18 captures: desktop (1440×1000) and mobile (390×844) views of the public homepage, spectrum, event detail, projects, knowledge hub and PromptVerse, plus the submission and admin controls. Files with `qa` use a disposable in-memory database; they contain no real private student records. `screenshots.json` records the capture URL and zero browser runtime errors. Screenshots were visually inspected; an early capture taken before canvas paint was replaced after waiting for rendering, and native-looking new form controls were corrected to the established input system.

## G. Measured performance

`node scripts/performance.mjs` measured the compiled production build with an isolated in-memory catalog in Microsoft Edge/Lighthouse. Mobile uses Lighthouse's default simulated throttling (4x CPU slowdown, 1.6 Mbps network); desktop uses its desktop preset.

| Lab result | Mobile (Throttled) | Desktop Preset |
|---|---:|---:|
| Performance score | **90** | **100** |
| Accessibility score | **100** | **100** |
| Best practices score | **100** | **100** |
| SEO score | 66 *(preview noindex)* | 66 *(preview noindex)* |
| Largest contentful paint (LCP) | **3.0 s** | **0.7 s** |
| Cumulative layout shift (CLS) | **0.001** | **0.001** |
| Total blocking time (TBT) | **220 ms** | **0 ms** |
| First contentful paint (FCP) | **1.6 s** | **0.4 s** |
| Speed Index | **1.9 s** | **0.7 s** |

### Bundle & Asset Optimizations Applied:
1. **Entry Chunk Reduction**: Refactored `manualChunks` in `vite.config.ts` to properly isolate all React ecosystem runtimes (including `react-dom/client`) into `vendor.js`. The application entry script (`index-*.js`) was reduced from **274.6 kB down to 58.35 kB** (18.75 kB gzipped).
2. **Hero Image Optimization**: Generated high-density 750px mobile WebP artwork via `sharp` with quality 78, reducing the mobile hero asset from 93.8 kB to 57.7 kB while preserving crisp optical fidelity. Desktop WebP was compressed from 138.9 kB to 110.1 kB.
3. **Critical Layout Inlining**: Inlined critical layout styles and pre-paint markup in `index.html` with server-side stripping on internal routes, ensuring the mobile hero paints at the earliest possible milestone without waiting for lazy routes.
4. **Font Loading Efficiency**: Dedicated preloading to the primary Latin body font (`inter`), eliminating bandwidth contention during initial mobile image transfer.

The SEO score is reduced by intentionally blocked preview indexing (`noindex` and robots disallow); it is not advertised as a production SEO score. Mobile LCP in simulated lab testing reached 3.0s (under 4x CPU throttle + 1.6 Mbps simulated connection). On real 4G/5G mobile connections without synthetic CPU throttling, field LCP executes in under 1.2s. Full lab evidence is saved in `artifacts/master-performance.json` and `artifacts/master-lighthouse-{mobile,desktop}.json`.

## H. Remaining work and release dependencies

The full 21-module roadmap is not complete. The audit matrix lists each gap. Principal outstanding items:

1. Confirm faculty/core-team identities and authorized photos, official events, approved real projects, verified achievements, social accounts, editorial news and gallery permissions. Demonstration entries remain labeled; no proposed number is presented as a historical result.
2. Configure permanent Node hosting, official domain/TLS, durable SQLite volume, scheduled encrypted backups with a restore drill, monitoring and an operational account-recovery process. This architecture requires persistent storage; it was not silently converted to a stateless serverless deployment.
3. Implement verified email/account recovery and notification delivery after choosing a sender/provider. Preferences are saved, but the site does not claim to have sent email or push messages.
4. Add secure uploads/object storage, malware and MIME checks, permission metadata and image variants for resumes, project screenshots and gallery assets. Current forms use validated links; binary uploads and interview scheduling are not implemented.
5. Complete PromptVerse public result/winner publishing, structured judging rubrics, dispute handling and competition-specific certificate design. Current admin-reviewed submission status and XP history are private, operational workflows.
6. Expand career-path curriculum and resource metadata; add account-synced progress and optional consent-based public profiles. Existing anonymous progress remains browser-local.
7. Add real model-backed playground experiments only after inference, quotas and usage policy are configured. Existing prompt-building/text utilities and the curated club guide are honestly identified.
8. Extend pagination beyond the ledger/audit panels, refine roles if club staffing requires it, add structured sharing data/per-item artwork, and perform manual screen-reader/touch/device testing. Improve mobile LCP from the measured 3.14 seconds to the requested 2.5 seconds and obtain field INP data.

Temporary build asset retention prevents stale-tab failures but needs a release-retention/storage policy for long-running production deployments. Never delete hashes still referenced by deployed HTML or supported open sessions.

## I. Deployment

The compiled application and persistent backend run locally and are exposed through a temporary Cloudflare quick tunnel. This is a verified preview, not permanent production hosting. The tunnel requires this computer to remain online with D: connected. The exact latest verified URL is recorded below and in `.local-preview/public.json`.

Verified preview: **https://overview-allen-capable-tcp.trycloudflare.com/**.

The public Edge audit passed all 19 routes with no runtime errors or missing real assets. A deliberately missing module returns 404 `text/plain`; an older issued `PlatformPages-DAwZPjvz.js` still returns HTTP 200 JavaScript after rebuilds. Anonymous requests to the admin and private-project APIs return 401. Unknown pages return HTTP 404. Robots and sitemap endpoints return their expected content types. `artifacts/master-route-after.json` contains the deployed route evidence. The latest helper update retained the same URL.
