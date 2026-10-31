# PRISM AI — stabilization and hosting handoff

Prepared 30 October 2026. Baseline measurements were captured 29 October; final
measurements and checks were captured 30 October. Changes are local. No production deployment, database
migration, hosting purchase or duplicate Vercel project was made in this pass.

## Findings and fixes

| Finding | Evidence and local change | Verification boundary |
|---|---|---|
| Direct-route Vercel 404s | Earlier read-only production requests reproduced 404s for `/events`, `/projects` and `/promptverse`; the supplied audit also identified `/learn`. `vercel.json` combined `cleanUrls: true` with a rewrite to `/index.html`. The local destination is now `/`, as required by [Vercel's Vite instructions](https://vercel.com/docs/frameworks/frontend/vite). | A later external deployment now returns HTTP 200 for all four routes. Clean-browser checks still show inconsistent content readiness after dismissing the intro; HTTP 200 alone is not a complete pass. See the live recheck below. |
| Production backend unavailable | Deployed `/api/content` and `/api/session` returned static JSON fixtures. A transient in-memory API cannot preserve accounts across restarts. Removed fixture generation and added a build guard against deploying this SQLite architecture as a static Vercel app. | Persistent Node/SQLite volume configuration is prepared, not provisioned. |
| Intro appears frozen or blank | Three.js was imported into the critical startup path; the poster was hidden with `display: none !important`; React declared the scene ready before the live renderer was ready. Split GPU loading, restored actual-render responsive posters, and added a tiny independent HTML Enter handler. | Tests cover blocked main module, blocked GPU chunk, context loss, Enter, resize and repeated resource cleanup. These are concrete local failure modes, not proof of the exact cause of every historical production visit. |
| Heavy startup | Removed unconditional GPU preload and concurrent Home hydration beneath the intro. Compressed torch textures without changing mesh geometry. Model bytes fell from 4,070,052 to 1,727,692. Capped DPR at 1.25 and start phones/coarse pointers at the existing low quality tier (30 FPS target). | Physical-device sustained frame rate remains unmeasured. Desktop retains its 60 FPS target. |
| Real-glass GL error | Reproduced GL error 1281 in optional `?glass=real`. Compiling transmission shaders synchronously before the first draw removed the error in the targeted test; fake glass waits for async compilation. | Browser/driver-specific reproduction; not a universal GPU guarantee. |
| Excess updates and resources | HUD updates run only when open, at most five times per second. Dispose model textures/materials/geometry even when a model finishes loading after unmount. Hide the duplicate DOM video when the canvas uses the same video texture. | Repeat entry verifies disposed renderer and cleared/paused video; live video and reduced-motion changes are tested. |
| Sign-in opens registration | Added an explicit login entry point for PromptVerse's “Sign in to join.” | Login heading and absence of the registration name field verified. |
| Ask PRISM focus | Focus enters the message input and returns to the launcher on close or Escape. | Keyboard test passes. |
| Ticker scrollbar | Hide the visual scrollbar while retaining native overflow scrolling. | Keyboard ArrowRight still scrolls. |
| Hero badge overlap | Move the desktop affiliation badge beside the scroll hint, left of the sculpture's main body. | Screenshot checked at the audit's 1363 × 936 size; responsive route checks also run. |

The removed loading percentage, Skip, visible Optics HUD button, wallpaper pause
button and tilt control were intentionally removed in earlier user requests.
They are not restored to satisfy old tests. Original logos, white Enter button,
wallpaper, existing physics, authentication and admin workflows are retained.

## Measured performance

Same local production-build measurement script, Edge headless, Lighthouse mobile
default throttling and desktop preset, isolated demo database. These are individual
lab samples, not field measurements, device benchmarks or tunnel performance.
They should not be compared directly with the earlier 3.14-second result from a
different build/environment.

| Metric | Mobile before | Mobile after | Desktop before | Desktop after |
|---|---:|---:|---:|---:|
| Performance score | 38 | 47 | 75 | 97 |
| LCP | 22.76 s | 5.33 s | 4.09 s | 0.96 s |
| Total blocking time | 6,052 ms | 3,093 ms | 162 ms | 120 ms |
| First contentful paint | 2.21 s | 2.02 s | 0.47 s | 0.38 s |
| Layout shift | 0 | 0 | 0.00098 | 0.00113 |

**Mobile LCP does not meet 2.5 seconds.** Startup scripting remains significant.
The latest Lighthouse LCP candidate is Home's mobile sculpture poster underneath
the intro; this metric must not be represented as prism live-ready time. No new
CPU/GPU-per-frame or physical tilt/haptics measurement is claimed by this pass.
Accessibility and best-practices Lighthouse scores are 100 in these samples;
that does not replace manual contrast, screen-reader or device testing. SEO is
66 with preview indexing restrictions still present.

Raw measurements: [before](../artifacts/final-stabilization/before/master-performance.json),
[after](../artifacts/final-stabilization/handoff/master-performance.json).
Full Lighthouse JSON is in the same directories.
An earlier intermediate sample measured desktop 98/mobile 49; the table uses the
latest rebuilt source, including the separately added navbar refinement, rather
than selecting the best score. Runtime and machine variability remain factors.

## Actual screenshots

The before images are extracted from the baseline Lighthouse captures. The after
intro images are Playwright captures at the specified viewports, including a touch
or mouse interaction; they are not identical animation timestamps or generated
mockups. The hero image checks the desktop audit layout under reduced motion.

| Capture | Before | After |
|---|---|---|
| Mobile | [Baseline browser capture](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/final-stabilization/before/mobile.jpg) | [390 × 844 intro](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/final-stabilization/after/intro-mobile.png) |
| Desktop | [Baseline browser capture](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/final-stabilization/before/desktop.jpg) | [1440 × 900 intro](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/final-stabilization/after/intro-desktop.png) |
| Audit layout | Supplied external audit | [1363 × 936 homepage](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/final-stabilization/after/home-desktop-audit.png) |

## Verification

- `npm run check` and `npm run build`: passed.
- `npm test`: 21 backend/hosting tests passed, including backup integrity,
  committed WAL data, overwrite refusal, removal of stale API fixture artifacts
  while retaining issued asset URLs, and existing database restart coverage.
- Optics/rotation/torch bounds: 24 unit tests passed; optical math unchanged.
- Focused platform regression: 32 tests passed, covering public/gated routes at
  nine viewport widths, direct/refresh/internal navigation, signup, mission and
  community workflows, student project submission, admin review/publication,
  XP awards/reversal, structured content forms and keyboard accessibility.
- After the last video-compositing change: five intro fallback/mobile/lifecycle
  checks passed, plus the live-video/reduced-motion check and the unchanged
  real-glass zero-error test (two tests).
- `npm audit --omit=dev`: zero reported vulnerabilities in the captured audit.
- The final full legacy browser suite is **not green: 70 passed, 16 failed**
  (8.2 minutes). Failures assert removed Skip/Pause/HUD/hint controls, obsolete
  poster paths or old phone/header contracts. The real-glass regression now
  passes. Existing tests were not rewritten to hide failures. Detailed output:
  `artifacts/final-stabilization/e2e-final.log`.
- A rebuild including the separately edited navbar and chat focus trap passed
  another **29 checks**: the ten current-contract tests, 17 production-quality
  audit checks and two complete workflow tests. These verify the final compiled
  source, including 320–1920px viewport widths.

All test databases are isolated. No real student accounts or production records
were changed by these fixes/tests. Separate navbar and chat focus-trap edits
appeared in the shared source during the session; they were preserved, included
in the UI checkpoint, rebuilt and tested. A separate edit to
`server/public-site.mjs` and a separate `production-quality-audit.spec.ts` remain
outside this pass's commits.

## Live recheck — 30 October

Vercel reports a newer production deployment, `dpl_7snd3Tp1zAJCDje7MeUT1atbKXC6`,
than the initially audited `dpl_BtV437NF7t9NzvwmtQZ37Ka9tzCf`. This session did not
create that deployment. The four audited routes now return HTTP 200 on direct
requests and refreshes. A fresh browser context per route showed the intro;
after Enter, content did not reliably become ready within the 10-second wait.
Some visits rendered project/learning/mission content, while others still showed
“Opening a world of possibilities…”. No page exceptions were recorded, but the
site's analytics requests returned 405 and `/api/session` and `/api/content`
were cached static responses with `application/octet-stream` content type.

This is an incomplete frontend-only deployment, not verification of persistent
accounts, admin or submission APIs. Evidence:
[browser results](../artifacts/final-stabilization/live-route-browser.json),
[events screenshot](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/final-stabilization/after/live-events.png).
The old `competition-setting-parent-macro.trycloudflare.com` preview no longer
resolves in the current network check. Do not distribute it as a permanent URL.

## Changed files

- Startup/rendering: `index.html`, `public/intro-entry.js`, `src/main.tsx`,
  `src/PrismIntroScreen.tsx`, `src/PrismThreeScene.tsx`,
  `src/PrismVideoWallpaper.tsx`, `src/prism-intro-screen.css`.
- Assets/reproducibility: two `public/art/intro/scene-*.webp` images,
  `public/models/small_plastic_torch-compact.glb`,
  `scripts/optimize-torch.mjs`, `scripts/capture-intro-posters.mjs`.
- UI audit: `src/App.tsx`, `src/context.tsx`, `src/pages/PlatformPages.tsx`,
  `src/cinematic.css`, `src/experience.css`.
- Hosting: `vercel.json`, `scripts/build.mjs`, `scripts/check-hosting.mjs`,
  `Dockerfile`, `compose.yaml`, `.dockerignore`, `.vercelignore`,
  `scripts/backup.mjs`, `package.json`.
- New tests: `tests/final-stabilization.spec.ts`, `tests/hosting.test.mjs`.
- Documentation: this report, persistent hosting guide, README, intro STATUS and
  the 21-requirement acceptance matrix.

The build also preserves the separately added static public-route HTML generation.
The container build now copies its server-side route metadata dependency. Publishing
removes obsolete `dist/api/content` and `dist/api/session` fixtures so a previous
local build cannot silently carry them into a later artifact.

## Remaining launch blockers

1. Provision a persistent Node host, durable volume, HTTPS origin and secrets;
   verify restart persistence and recovery on that host. Docker is unavailable
   here, so the container build itself is not verified.
2. Approve a deployment and verify direct routes, real authentication and
   submissions at the public origin. The existing Vercel site is not certified
   as the tested full platform. No new permanent URL is claimed.
3. Resolve the remaining mobile startup budget and reconcile obsolete test
   contracts with the user-approved minimal intro. Keep the failures visible
   until those contracts are explicitly updated.
4. Physical-phone/sensor testing, field performance, manual contrast and full
   assistive-technology testing remain unverified. Official club content,
   account recovery and outgoing notification delivery remain incomplete.

The 21-requirement matrix remains **4 completed, 13 partial, 3 future, 1 blocked**.
See [persistent hosting preparation](PERMANENT-HOSTING.md) for the concrete next
deployment steps. Deployment still requires the user's approval.
