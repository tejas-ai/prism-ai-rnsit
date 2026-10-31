# PRISM intro v2 — Step 0 audit

25 October 2026. **Baseline and proposed work only. Phase 1 has not started.**

The latest brief requires approval before Phase 1 and between all four phases. This audit follows that instruction rather than implementing the earlier black-monolith brief. No application, existing test, routing, backend, database or environment file was changed during Step 0. No production deployment was made.

## Preservation and changed files

- Preserved the existing `master` history, including `50060c9`, `265b778`, and the subsequently created Phase 1/2 commits `a64eec0` and `539cb54`.
- Saved all non-ignored pending work in checkpoint **`9a6e4fd`** on `codex/prism-intro-pre-v2-checkpoint`, including the existing uncommitted optics implementation and prior mobile fixes. Ignored databases, credentials and build output were excluded.
- Created the requested **`prism-intro-v2`** branch from that checkpoint. No reset, rebase or overwrite.
- Added [capture-intro.mjs](../scripts/capture-intro.mjs): disposable browser capture and measurement harness.
- Added this report and [baseline evidence](../artifacts/intro-step0/). The trace files are large local diagnostic artifacts.
- `git diff --stat 9a6e4fd -- tests/ src/main.tsx` is empty; `git diff --exit-code` returns 0. [SHA-256 manifest](../artifacts/intro-step0/protected-files-sha256.json) records all protected files.

There were already changes relative to `265b778`: intro mounting/preload in `main.tsx`, two new intro tests, six optics tests, the requested removal of the public Admin-link assertion (replaced with an assertion that no public Admin link exists), and an additional mixed-timezone CMS regression. These were preserved, not silently reverted or represented as unchanged historical files.

## Confirmed problems

1. **Scene repeatedly reconstructs during progress, readiness and dismissal.** `PrismThreeScene`'s effect depends on `onContextLost`; `PrismIntroScreen` supplies a new inline function on every render. This tears down the renderer, rebuilds the environment and compiles shaders again. Measured 5 desktop / 16 tablet / 15 mobile renderer instances before exit in the medium/fake baseline. Clicking Skip creates yet another instance. The desktop capture records 39 additional render submissions during the exit transition, rather than an immediate stop.
2. **Invalid environment sampling in fake glass.** `PMREMGenerator.fromScene()` produces a CubeUV atlas (a 2D texture), but both custom glass shaders declare `samplerCube` and call `textureCube`. Captures confirm `INVALID_OPERATION: bindTexture: textures can not be used with multiple targets` and GL error 1282 throughout the default fake-glass run. Their normals also use view space (`normalMatrix`) while the view direction uses world space. These are implementation defects, not merely art direction.
3. **The frame cap exceeds its target on the 144 Hz display.** The `frameDuration - 1.5` early-render tolerance and modulo update admit extra frames. Observed steady submissions: approximately 66.0/sec desktop, 65.3/sec tablet and 70.7/sec mobile emulation for a nominal 60 cap; low tier approximately 33.2/sec for a nominal 30 cap. The built-in HUD's reported FPS is based on the accumulator delta, not actual render counts, and is misleading.
4. **Startup compilation is not awaited.** `compileAsync(...).catch(...)` runs alongside rendering. "Three frames under budget" is evaluated using scheduling intervals before the actual work, so it does not establish shader readiness or CPU/GPU headroom. First DOM poster insertion is not the same as first paint; the measurements distinguish them below.
5. **Resources lack complete ownership and cleanup.** Only the PMREM result's texture is retained; its render target is never disposed. Two cloned flare materials are not disposed. The debug renderer/performance globals retain the last renderer after exit. `renderer.info.memory` still reports resources after teardown (typically one geometry/one texture in fake mode); that counter alone does not prove the size or lifetime of a leak. A repeated-mount/StrictMode resource check is still needed.
6. **Off-screen/hidden scheduling is not fully stopped.** The next rAF is requested before the visibility guard. Drawing is skipped, but callbacks remain scheduled. Dismissal keeps scene rendering during the 900 ms wipe. The separate intro React root is not inside StrictMode even though the main application is.
7. **Fallback can disappear after context loss.** `sceneReady` remains true when `hasWebGL` becomes false; the canvas unmounts while the poster keeps its hidden class. This is a source-level finding to reproduce and cover during Phase 1.
8. **Loading/UI work remains excessive and partly inaccurate.** Meter DOM writes and ARIA text updates happen at display cadence, while React updates every ~90 ms and rebuilds the scene through item 1. The focus/scroll-lock effect also reruns on progress changes. The progress loop forces 100% when its time floor expires even if readiness milestones are incomplete. A pending window-load listener is not explicitly removed if the intro exits before load.
9. **Homepage deferral cleanup is incomplete.** `useCinematicMotion` and `SpectrumBeam` register locally scoped `prism-intro-dismissed` listeners that their unmount cleanup cannot remove. `SpectrumBeam` can register more than one from observer callbacks. Dismissal broadcasts before the intro actually disappears. The existing preload and bypass logic in `main.tsx` must remain untouched.
10. **Quality tiers are only partially implemented.** No actual GPU identification, coarse-pointer/reduced-motion selection or three-wavelength low tier exists. Resolution adaptation uses accumulator deltas rather than render cost. Downgrading real glass constructs only a front fake mesh, unlike the initial two-mesh fake setup. Resize updates aspect but not the initial mobile/tablet composition. Every pointermove creates a new object and adds it to the touch map, including hovering mouse pointers, which can confuse multitouch translation.

The loop otherwise reuses its geometry buffers and the optics solver's result buffers. It is not accurate to claim all frame work allocates: remaining allocations include growing timing arrays, reduction callbacks, pointer-event objects, and per-frame HTML/map/string generation when the debug HUD is enabled. Debug HUD was disabled for these timing runs.

## Visual and later-phase findings

The actual screenshots show a large rectangular backdrop with a hard boundary, a grey/purple floor wash, a white rectangular internal beam and clipped-looking flares. Real glass still has a substantially black front face. Idle rotation is continuous (`time * 0.10` radians), not a bounded sub-degree motion.

Existing optics are a partial implementation: Cauchy rather than Sellmeier dispersion, only three side planes (no end caps), a fabricated exit point if intersection fails, and hand-picked spectral RGB values. Internal ribbon drawing connects entry to exit without bounce segments. The spectrum hides any ray that ever encountered TIR even if it later exits; rays are not truncated at their computed floor hits. These belong to Phase 3, not a premature rewrite during Step 0. Passing the six existing optics tests does not establish the new physical requirements.

The latest brief refers to a transparent-glass reference photo. The five visible attachments in this conversation show a black triangular monolith, not that glass photo. Phase 2 reference matching remains unverified; the two visual directions should not be conflated.

## Measurement method and limits

- Chrome with a visible window and GPU acceleration; separate browser profile/contexts, production build, local Express application with **in-memory SQLite**, no `.env` loading. No real account operations.
- Windows reports the AMD display at **1920×1080, 144 Hz**. Browser rAF median around 7 ms corroborates that cadence, but is **not used as render cost**.
- ANGLE reports **NVIDIA GeForce RTX 3050 Laptop GPU / Direct3D11**, with context `powerPreference: default`.
- Actual CPU durations wrap the scene's rAF work and `renderer.render()`. GPU durations use asynchronous **`EXT_disjoint_timer_query_webgl2`**, discarding disjoint results. They measure submitted WebGL commands, not total browser/compositor GPU work. Instrumentation has overhead.
- CDP Performance traces include timeline, V8, frame and GPU-service events. Long tasks are measured with `PerformanceObserver`. Renderer counts come from the existing renderer reference; draw/triangle counts are Three's reported counters, not a claim about total transmission passes.
- A low-power browser launch request **still selected the RTX 3050**. That run is saved separately and is **not an integrated-GPU result**. No Windows GPU preference was changed. An iGPU run, a real phone via remote debugging, Chrome Task Manager's UI, fan noise and thermals were not verified. GPU-process CPU seconds from CDP are saved, explicitly distinct from GPU execution time.
- Mobile/tablet are viewport/touch emulation on this laptop, at DPR 1. The 4× run throttles CPU, not GPU or network. The first viewport starts a fresh browser; later viewport contexts can benefit from warm driver/shader caches. These are single diagnostic runs, not statistical medians across repeated runs.
- The fake-glass runs contain invalid GL operations. Their small GPU times **cannot be used to accept the performance of correctly rendered glass**.
- Loading screenshots use an independent session that pauses rAF near 37% without changing progress/readiness source. Actual captured values are 33%, 35%, 37%; metadata records them. These frozen sessions are excluded from the performance figures. Ready screenshots record actual 100% state.

## Baseline results

CPU is measured scene-callback p95; GPU is timer-query p95. Long tasks count starts within the first 3 seconds of navigation. "Canvas class" is when the live-ready CSS class first appears, not a guaranteed completed GPU frame or finished opacity transition.

| Tier / glass / CPU | Viewport | First paint | Canvas class | CPU p95 | GPU p95 | Long tasks | Renderer creations |
|---|---|---:|---:|---:|---:|---:|---:|
| Medium / fake / 1× | 1440×900 | 952 ms | 2,917 ms | 1.50 ms | 0.77 ms | 8 | 5 |
| Medium / fake / 1× | 768×1024 | 348 ms | 1,916 ms | 1.60 ms | 0.82 ms | 7 | 16 |
| Medium / fake / 1× | 390×844 | 728 ms | 2,079 ms | 1.80 ms | 2.48 ms | 6 | 15 |
| Medium / fake / 4× | 1440×900 | 1,120 ms | 4,454 ms | 5.90 ms | 0.78 ms | 13 | 4 |
| Medium / fake / 4× | 768×1024 | 840 ms | 4,313 ms | 9.10 ms | 0.78 ms | 13 | 8 |
| Medium / fake / 4× | 390×844 | 1,180 ms | 3,821 ms | 6.40 ms | 0.45 ms | 12 | 8 |
| High / real / 1× | 1440×900 | 788 ms | 2,575 ms | 7.20 ms | 1.31 ms | 6 | 5 |
| High / real / 1× | 768×1024 | 544 ms | 2,527 ms | 34.10 ms | 0.93 ms | 16 | 16 |
| High / real / 1× | 390×844 | 628 ms | 2,329 ms | 3.70 ms | 0.96 ms | 15 | 15 |
| Low / fake / 1× | 1440×900 | 800 ms | 2,504 ms | 1.70 ms | 1.77 ms | 5 | 7 |

The default desktop's worst startup long task is **1,117 ms**. The default desktop steady CPU p95 after 3 seconds is 1.40 ms; startup reconstruction, invalid rendering, frame-cap errors and cleanup are therefore higher-priority than adding effects. Last reported default desktop frame: 18 draw calls, 234 triangles. High/real last frame: 18 calls, 180 triangles, subject to the counter limitation above.

Poster DOM insertion times for medium/1×: 548 ms desktop, 286 ms tablet, 264 ms mobile; none establish a painted poster under 300 ms. The requested first-paint, startup, zero-long-task and exact frame-cap acceptance criteria are not currently met. No after-results exist because Phase 1 is awaiting approval.

## Evidence

| Viewport | Around 37% | Ready, fake glass | Ready, real glass |
|---|---|---|---|
| Desktop | [33%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-step0/medium-fake-1x/desktop-loading.png) | [100%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-step0/medium-fake-1x/desktop-ready.png) | [100%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-step0/high-real-1x/desktop-ready.png) |
| Tablet | [35%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-step0/medium-fake-1x/tablet-loading.png) | [100%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-step0/medium-fake-1x/tablet-ready.png) | [100%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-step0/high-real-1x/tablet-ready.png) |
| Mobile | [37%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-step0/medium-fake-1x/mobile-loading.png) | [100%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-step0/medium-fake-1x/mobile-ready.png) | [100%](https://github.com/tejas-ai/prism-ai-rnsit/blob/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts/intro-step0/high-real-1x/mobile-ready.png) |

- [Medium baseline summary](../artifacts/intro-step0/medium-fake-1x/summary.json), [4× CPU summary](../artifacts/intro-step0/medium-fake-4x/summary.json), [real-glass summary](../artifacts/intro-step0/high-real-1x/summary.json), [low-tier summary](../artifacts/intro-step0/low-fake-1x/summary.json), [unsuccessful iGPU request](../artifacts/intro-step0/low-power-request/summary.json).
- [Desktop Performance trace](../artifacts/intro-step0/medium-fake-1x/desktop-performance.trace.json), [mobile trace](../artifacts/intro-step0/medium-fake-1x/mobile-performance.trace.json), [4× desktop trace](../artifacts/intro-step0/medium-fake-4x/desktop-performance.trace.json). Load these into Chrome DevTools Performance. Every other run also has its own trace and raw samples.

Reproduce after building:

```powershell
node scripts/capture-intro.mjs --quality=medium --glass=fake --cpu=1
node scripts/capture-intro.mjs --quality=medium --glass=fake --cpu=4 --skip-progress
node scripts/capture-intro.mjs --quality=high --glass=real --cpu=1 --skip-progress
node scripts/capture-intro.mjs --quality=low --glass=fake --viewport=desktop --skip-progress
```

Use `--out=artifacts/intro-step0/new-run` to preserve previous captures. `--headless` is supported for CI but must not be represented as a physical-display measurement. `--integrated` requests a low-power adapter and always records the actual selected GPU.

## Verification

- `npm run check`: passed.
- `npm run build`: passed; scene chunk 615.03 kB / 159.41 kB gzip, Vite size advisory remains.
- `npm test`: **18/18 passed** ([log](../artifacts/intro-step0/backend-tests.log)).
- Existing optics tests, run explicitly because `npm test` does not include them: **6/6 passed** ([log](../artifacts/intro-step0/optics-tests.log)).
- Full `npm run test:e2e`: **25/25 passed in 2.9 minutes** ([log](../artifacts/intro-step0/browser-tests.log)), including the unchanged intro Skip/Enter/Escape and reduced-motion tests.
- Existing tests and `src/main.tsx`: unchanged from the preserved checkpoint, including bypass behavior. Application source also remains unchanged.

## Phase 1 plan for approval

1. **Make the scene lifetime stable.** Keep callback refs stable, construct one renderer per mount, await compilation, guard asynchronous completion against disposal, and keep the SVG poster visible until the live scene is actually usable. Fix the invalid texture binding/coordinate-space defect as a rendering-correctness prerequisite; defer artistic glass changes to Phase 2.
2. **Fix scheduling and adaptive quality.** Exact 60/30 render caps, time-based damping, no rAF work while hidden/off-screen, immediate render stop on Skip/Enter, measured-cost adaptation with hysteresis. Keep direct MSAA and no composer. Respect reduced motion and low-power signals; preserve the explicit quality/glass controls.
3. **Remove avoidable startup and UI work.** Update progress DOM at 10–15 Hz, avoid rebuilding focus handling on each progress tick, defer scene initialization past a real paint, and finish the existing homepage-animation deferral/listener cleanup. Reuse the existing preload; do not edit `main.tsx` or its bypass logic.
4. **Give resources explicit ownership.** Dispose the PMREM target, every material/texture/observer/listener and debug reference; maintain a visible context-loss fallback. Verify five mount/unmount cycles including an isolated StrictMode harness, visibility transitions and exit.
5. **Measure and stop.** Rerun this capture matrix and all required checks, add new checks without editing existing tests, compare screenshots and real cost samples, make one Phase 1 commit, and wait for Phase 2 approval. Preserve all route/auth/admin/student workflows.

Expected edits are limited to `PrismIntroScreen.tsx`, `PrismThreeScene.tsx`, scoped intro CSS, the two existing animation hooks where lifecycle cleanup is needed, and additive diagnostics/tests. Physics and pointer-laser features remain deferred. Trade-off: reliable fake glass and a static poster take precedence over bloom, transmission and decorative motion. The zero-startup-long-task and real iGPU/phone budgets are acceptance targets, not promised results without measurements.
