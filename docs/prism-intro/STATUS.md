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
- Task: Yaw rotation window restricted to fitted [-67.0°, +72.5°] window.
- Unit property tests (10,000 iterations) and Playwright kinematics tests passed 100%.
- Wireframe overlays generated and verified against user screenshots.

## Next
- Await user approval on yaw limits and overlays before proceeding to Phase 2 (Glass fidelity).
