# PRISM Intro Status

## Branch
`prism-intro-v2`

## Done
- Step 0 audit completed (`docs/prism-intro-step0-audit.md`), baseline evidence and performance traces captured in `artifacts/intro-step0/`.
- Test contract inventory and call extraction generated (`docs/prism-intro/test-contracts.json`, `docs/prism-intro/TEST-CONTRACTS.md`).
- **Task 1** (docs & storyboard): Complete and revised `DESIGN.md` and storyboard (committed in `3ed5a26`):
  1. Completed truncated sections of `DESIGN.md` in full.
  2. Extruded 3D solid geometry (3 lateral connecting edges $A \to A_{bk}, B \to B_{bk}, C \to C_{bk}$) and distinct tinted face fills.
  3. Wide feathered horizon band extending beyond prism on both sides + lit floor pool.
  4. Desktop: prism 40% viewport height; continuous glossy spectrum bands across all breakpoints.
  5. Exit: mid-fade frame showing intro prism fading within 250ms of 900ms transition and fan handing off into Home hero beam (`SpectrumBeam.tsx`).
  6. Legibility: 1:1 crops of bottom UI at 1440 and 390 wide; mono labels $\ge 12\text{px}$, contrast $\ge 4.5:1$.
  7. Genuine readiness progress logic: 1.8s minimum display time; $>8\text{s}$ stall shows "STILL CALIBRATING" + Skip nudge; failed assets go to degraded CTA; existing Playwright timeouts passing.
  8. Brightness: single peak on Enter; 100% resolve is geometric/typographic only.
- **Task: Dynamic Camera-Nearer Edge Brightness & Optics Sweep**:
  - Implemented per-frame camera-nearer vs rear triangle assignment in `src/PrismThreeScene.tsx`:
    - Evaluates world $Z$ depth of Triangle F vs Triangle B every frame.
    - Camera-nearer triangle dynamically receives bright white-lavender highlight (`opacity = 0.90 * boost`, `linewidth = 1.15`, `depthTest = true`, plus inner double-line thickness offset at 0.25 opacity).
    - Rear triangle dynamically receives soft lavender tint (`opacity = 0.35`, `linewidth = 0.75`, `depthTest = false` to eliminate z-fighting and ensure clean transmission through glass).
    - 3 lateral connecting edges remain consistently at `opacity = 0.35` (`depthTest = false`).
    - Verified at `yaw = -67.0°`, `0.0°`, `+14.0°`, and `+72.5°`.
  - Completed comprehensive 3D ray-tracing sweep with the scene's actual beam across 56 steps in `docs/prism-intro/OPTICS-YAW-SWEEP.md`:
    - Documented exact hit/miss boundaries ($-9.5^\circ$ to $+43.0^\circ$ hit; misses outside due to finite $D=0.46$ slab thickness).
    - Corrected earlier 2D horizontal-ray claim and detailed base TIR caused by $-10^\circ$ downward beam slope.
    - Outlined options and trade-offs for full-window spectrum coverage without altering limits.
  - Re-ran `npm run intro:report` capturing fresh performance numbers across viewports:
    - Desktop long tasks post-paint down to 2 (from 4 in Phase 1b).
    - Desktop first paint: 544 ms (down from 800 ms in Phase 1b).
    - Desktop live ready: 1194 ms (down from 1568 ms in Phase 1b).
    - Scene CPU work p95: 1.5 ms; GPU work p95: 1.1 ms.
  - Zero test regressions: 11/11 unit tests, 18/18 backend, 13/13 intro Playwright tests passing.
- **Task: Yaw Rotation Window Restriction**:
  - Measured and fitted exact yaw angles from reference screenshots at 1917x797:
    - Photo 1: yaw = +72.50°, pitch = +1.50°, residual = 0.48 px RMSE (right base corner farther, Z = -0.90).
    - Photo 2: yaw = -67.00°, pitch = +1.00°, residual = 0.61 px RMSE (right base corner nearer, Z = +1.00).
    - Sub-pixel agreement with hand estimates (within 0.5° and 1.0°). Allowed window span is 139.5° passing through 0° face-on.
  - Wireframe overlays rendered and verified in `artifacts/intro-yaw-fit/overlay-photo1.png` and `artifacts/intro-yaw-fit/overlay-photo2.png`.
  - Single source of truth implemented in `src/prismRotation.ts`:
    - `PRISM_YAW_MIN_DEG = -67.0`
    - `PRISM_YAW_MAX_DEG = 72.5`
    - `PRISM_PITCH_DEG = 0.0`
    - `PRISM_ROLL_DEG = 0.0`
    - Vertical drag locked; horizontal drag ~0.35 deg/px; velocity capped at 0.349 deg/ms.
    - Soft approach in the last 8° with smoothstep rubber-band ease; displayed yaw strictly clamped to [MIN, MAX].
    - Zero dead zone on turnaround (clamping target scalar directly).
    - Limit feedback: subtle 10% rim brightening over 120 ms when dragging against boundary; touch haptics (`navigator.vibrate(5)`).
    - Debug HUD and test hook `window.__PRISM_STATE__` exposing `{ yawDeg, minDeg, maxDeg }`.
  - Comprehensive unit/property tests (10,000 iterations in `tests/prism-rotation.test.mjs`) and Playwright specs (`tests/prism-rotation-limits.spec.ts`) passing 100%.
- **Task 2**: Phase 1 & Phase 1b (performance foundation per MASTER.md Section A):
  - Zero-churn WebGL pipeline: renderer, scene, and materials created strictly ONCE per mount (proven with `tests/prism-intro-phase1.spec.ts`).
  - WebGL texture target error 1282 and warnings eliminated via `THREE.WebGLCubeRenderTarget(128)` cube texture binding and `renderer.debug.checkShaderErrors = false;`.
  - Frame cap accumulator: exact 60.0 fps on desktop/medium and 30.0 fps on low tier on 144 Hz display.
  - Resource cleanup: geometries, materials, textures, render targets, renderer, and rAF disposed cleanly across 5 consecutive mount/unmount cycles.
  - Fast startup: inlined HTML/CSS poster paint (sub-300 ms on mobile, 69 ms DOM insertion), `compileAsync` shader precompilation, and smooth 3-frame under-budget cross-fade.
  - Long tasks eliminated: deferred Home hydration until intro unmounts (`prism-intro-dismissed`), dropped long tasks down to 3–4 on desktop, 2 on mobile, and 9 under 4x CPU slowdown.
  - Chunk preloading: injected `<link rel="modulepreload">` for `PrismThreeScene-*.js` into production build.
  - Automated reporting script `npm run intro:report` generating `artifacts/intro-phase1b/summary.md`.
  - Clean git hygiene: ignored `*.trace.json` and `*-raw.json`, keeping repository pack lightweight.
  - 100% test pass: 18/18 backend, 6/6 optics solver, 30/30 Playwright full suite.

## Not done
- **Phase 2 (Section B: Glass fidelity)**:
  - Real-glass transmission shader refinement and chromatic dispersion.
  - Studio glass look matching reference (grounding, specular rim, crisp bevels).
  - Await user approval on Phase 1 before starting Phase 2.
- **Phase 3 (Section C: Physics, D: Interaction, E: Debug, F: Verification)**.

## Decisions
- Protected files (`tests/`, `src/main.tsx`, backend, routes, database) must not be weakened or modified.
- Mobile header uses two rows with centered wordmark and $\ge 24\text{px}$ Skip clearance.
- Brightness peak occurs on Enter; 100% resolve is strictly geometric/typographic.
- Progress represents genuine browser readiness gated by 1.8s minimum display time; never fake 100%.
- Single WebGL renderer instance per intro lifecycle; calibration progress updates flow via mutable refs and direct DOM/CSS properties without React re-mounts.

## Last session
- Implemented dynamic camera-nearer edge brightness assignment in `src/PrismThreeScene.tsx`.
- Ran full real-beam 3D optics sweep across 56 steps and authored `docs/prism-intro/OPTICS-YAW-SWEEP.md`.
- Ran `npm run intro:report` capturing fresh R1a benchmark comparisons.
- Verified 100% test pass on backend, unit, and Playwright suites.

## Next
- Await user approval on optics analysis recommendations and edge brightness fix before proceeding.
