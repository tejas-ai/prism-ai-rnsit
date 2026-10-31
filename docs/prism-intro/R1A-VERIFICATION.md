# R1a verification and website freeze repair — 26 October 2026

The website freeze is fixed. The full performance acceptance gate remains open; this report does not request approval to proceed to R1b or new torch work.

## Scope and preservation

R0 corrections were committed in `80a953d`. While this chat was in progress, the shared branch acquired independent commits through `67d46ec`, including revised glass, physical optics and torch interactions. Those changes were preserved. Current screenshots and performance results describe that checkout plus the freeze/startup repairs, not an isolated historical R1a build.

No production deployment, live database change, routing change, authentication change, existing-test edit or change to `src/main.tsx` was made during the freeze repair.

## Freeze: reproduced and corrected

The empty `#prism-intro-root` retained fixed positioning, a high stacking order and `pointer-events:auto` after the intro dialog unmounted. The underlying application had hydrated, `inert` had cleared and scroll locking had cleared. Pointer events still hit the invisible intro host. Playwright reproduced an Events click timing out because that exact element intercepted it.

The host now has `pointer-events:none`; the visible intro dialog explicitly has `pointer-events:auto`; an empty host is hidden. Skip, Enter and Escape all release the page. Mobile menu input works after dismissal.

- [Before: intercepted click and browser state](../../artifacts/freeze-audit/diagnosis.json)
- [After: successful local navigation](../../artifacts/freeze-audit/after-local/diagnosis.json)
- [After: successful external preview navigation](../../artifacts/freeze-audit/after-external-current/diagnosis.json)
- [Before screenshot](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/freeze-audit/after-skip.png) · [After screenshot](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/freeze-audit/after-external-current/after-skip.png)

The screenshots look similar because the defect was invisible input interception. The recorded click results establish the fix. The active temporary preview is `https://dvds-snap-deliver-sisters.trycloudflare.com`; an earlier hostname returned Cloudflare 1016 and is obsolete. Existing tabs need a refresh to receive the corrected initial HTML.

## Reference / R0 / actual screenshots

Each comparison keeps the supplied image, approved historical R0 frame and actual current browser screenshot separately labelled. No invented render is presented as a browser capture.

| Viewport | Fake glass | Real glass |
|---|---|---|
| 1440 × 900 | [Comparison](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-r1a/comparisons/desktop-fake.png) | [Comparison](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-r1a/comparisons/desktop-real.png) |
| 390 × 844 | [Comparison](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-r1a/comparisons/mobile-fake.png) | [Comparison](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-r1a/comparisons/mobile-real.png) |

[R0 exit timing study](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-redesign/contact-sheet-exit.png) includes 0, 100, 250, 500 and 900 ms. [Visual checks](../../artifacts/intro-r1a/visuals/checks.json) record one renderer, zero GL errors and no horizontal overflow in all four captures. The mobile fan/resize regression passes. First-frame pixel identity across all devices has not been quantified; the poster image is reused by the first GPU frame.

## Measured performance

Headless Chrome on the browser-reported RTX 3050; local production build, browser DPR 1, adaptive canvas resolution, unthrottled CPU. Mobile means viewport emulation. CPU measures scene callback work, GPU measures timer queries. Poster paint uses Element Timing; old records have no separate poster-paint metric.

| Default fake tier | Phase 1b desktop → current | Phase 1b mobile → current |
|---|---:|---:|
| Post-paint long tasks | 4 → 2 | 2 → 1 |
| Page first paint | 800 → 568 ms | 588 → 272 ms |
| Live-ready | 1567.6 → 1293.3 ms | 801.1 → 801.2 ms |
| Scene CPU p95 | 2.1 → 1.7 ms | 1.8 → 1.6 ms |
| GPU p95 | 2.2 → 1.6 ms | 1.4 → 2.8 ms |

Current poster paint: desktop **568 ms**, mobile **272 ms**. [Complete report](../../artifacts/intro-r1a/after-performance.md) includes the fresh pre-R1a baseline, tablet and real-glass measurements. Historical and current session conditions differ; tiny differences are not statistically meaningful.

The independently introduced cursor's standard materials caused PMREM generation even in fake-glass mode. Replacing only those tiny material highlights with Phong and restricting the global PBR environment to real glass removed the default-tier compiler warning and reduced desktop startup from a measured **1923.5 ms** in the investigation to **1293.3 ms**. The glass shader, optics and pointer controls remain intact. Trade-off: the small cursor uses approximate highlights rather than PBR metal shading.

## Verification

- `npm run check`: passed.
- `npm run build`: passed; Vite still reports the existing large lazy Three.js chunk warning.
- `npm test`: 18/18 passed.
- Optics and rotation unit tests: 16/16 passed.
- `npm run test:e2e`: 44/44 passed, including four added dismissal/navigation regressions, all public/gated route viewports, workflows, accessibility, WebGL lifecycle, context loss and interaction tests.
- `npm run intro:report`: fresh before/after measurements saved; no automatic performance pass inferred.
- Protected tests, backend and `src/main.tsx`: unchanged during the final repair.

## Files and remaining blockers

Freeze repair: `index.html`, `src/prism-intro-screen.css`, additive `tests/intro-dismiss-navigation.spec.ts`, and `scripts/diagnose-freeze.mjs`. Startup repair: `src/PrismThreeScene.tsx`. Evidence: `scripts/report-intro.mjs`, `scripts/compare-r1a.mjs`, comparison captures, performance JSON/report and `STATUS.md`.

The functional freeze fix is complete. Full R1a performance acceptance is **not** complete: mobile GPU p95 exceeds its saved baseline, cold real-glass desktop live-ready is **2159.5 ms**, desktop poster paint exceeds 300 ms, and post-paint long tasks remain. A cold real-glass run emits an ANGLE precision warning (no GL error); fake-glass captures have zero console warnings/errors. Radeon 660M and physical-phone measurements are unavailable in this run. These limits are explicitly retained at the approval gate rather than labelled passed.
