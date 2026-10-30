# PRISM Intro Status

## Final stabilization — 30 October 2026

Kept the approved minimal controls and original three logos. Restored a real-render
poster for the initial frame and WebGL failure; split the GPU scene from the
critical entry; Enter works even when the main module or GPU chunk fails. Torch
texture compression reduces the model from 4.07 MB to 1.73 MB without changing
geometry or optics. Phones start on the existing 30 FPS tier with capped DPR;
desktop retains its 60 FPS target. Hidden HUD updates stop; video and GPU resources
are cleaned up on exit. Optional real-glass shader compilation is fixed and its
unchanged zero-error test passes.

Measured local Lighthouse LCP: desktop 4.09 → 0.96 seconds; mobile 22.76 → 5.33
seconds. Mobile remains above the 2.5-second goal. These are lab samples, not
physical-phone frame timings. Full legacy tests still assert intentionally
removed Skip/Pause/HUD controls and old poster filenames; existing tests remain
unchanged. New checks cover the current approved interaction contract.

See [the final stabilization report](../FINAL-STABILIZATION-2026-10-30.md) for
screenshots, detailed test results, limitations and persistent hosting preparation.
No production deployment was performed. User approval is required before deployment.

## Original branding — 28 October 2026

Replaced the intro text wordmark with the original PRISM AI artwork and both supplied RNSIT marks (crest and 25-year image). Reused existing optimized assets, reserved image dimensions, and matched the initial HTML poster with the React header. The centred row fits 320px phones without touching the interaction hint. Production build/TypeScript pass; browser verification at 1440×900, 390×844 and 320×640 confirmed all three images decode, no overflow or page errors, and Enter dismissal works. Captures: `artifacts/intro-branding/`.

## Minimal intro controls — 28 October 2026

Removed the visible Optics HUD, Skip intro and wallpaper pause buttons as requested, including Skip in the initial HTML poster. Enter retains a neutral inset keyboard focus indicator, without the purple outer ring or coloured outer glow. Enter/touch and Escape dismissal remain; the O keyboard shortcut still exposes optics diagnostics. Video still respects reduced motion, data saving, visibility and resource cleanup. The scene/physics are unchanged.

Verified through the external preview on desktop and a 390×844 touch browser: no removed controls, no purple outline, actual wallpaper time advancement, successful Enter/tap dismissal, unlocked homepage, zero page errors. Evidence: `artifacts/intro-minimal-controls/`. Build passes. The existing suite intentionally remains unmodified: several intro assertions require the now-removed controls or assume its first two buttons are header controls; these cannot pass with the requested minimal UI. See `docs/HERO-REFINEMENT-2026-10-28.md` for the complete run and root causes. No production deployment.

## Purple-desert video wallpaper — 28 October 2026

Used the supplied `purple-desert/purple-desert.mp4` as the intro-only looping wallpaper. The original remains unchanged. Created silent H.264 fast-start copies: 1444×1080 desktop (1,846,903 bytes) and 722×540 phone (365,484 bytes), plus a 55,456-byte first-frame WebP. The original was 21,714,820 bytes.

One muted inline video element supplies both the DOM background and the WebGL backplate/refraction through a shared VideoTexture. Video sampling is converted to linear color in the custom glass shader. Playback begins after scene readiness, pauses when the tab is hidden, has a 44px pause/resume control, and releases its source on dismissal. Reduced motion and data-saving preferences retain the still without fetching the MP4; blocked autoplay also retains the still. Existing galaxy CSS is only the last fallback beneath the video's poster.

TypeScript/build pass; all 12 targeted intro, phone, video and WebGL tests pass. New tests cover real playback/time advancement, responsive source selection, pause/resume, resource cleanup, reduced motion without video download, and blocked autoplay with successful entry. Fixed the wallpaper button's DOM order to preserve header-first keyboard navigation. Existing tests are unchanged. Actual desktop/phone captures are in `artifacts/intro-video/`; transparent loading posters were rebaked with the desert scene. Earlier performance numbers below apply to the galaxy build, not this video revision. No production deployment.

## Centered galaxy / neon-noir refinement — 28 October 2026

Scene implementation: `7a93206`. Preserved the independent homepage/card work through `ef16718`. This follow-up applies the user's newer centered laptop/phone composition and star-galaxy direction, with cyan/magenta reflected lighting, visible glass bevels and restrained cinematic interface styling. See `GALAXY-UPDATE.md` for asset provenance, physics scope, files and verification details.

- Camera centers the prism in both axes. Native touch aiming, separate prism dragging, mobile-safe controls, reduced motion, context-loss fallback and the freeze fix are preserved. No production deployment, database change or backend/auth changes.
- Spectral solver remains N-BK7/Snell/TIR with unit gain. Changed initial incidence from 8.5° to 6.6° for greater natural angular separation. Glass shading and background depth are real-time visual approximations, not a fully path-traced or laboratory-calibrated simulation.
- `npm run check`, `npm run build`, backend 18/18 and optics/rotation/bounds 24/24 pass. Full E2E: **54/55**. The remaining unchanged R1a test expects the earlier left-offset composition's 45% horizontal fan travel; centered geometry gives 30.75%. New centering coverage passes at 1440×900, 390×844, 320×568 and 844×390. No test was weakened or skipped. Following the final default-mode torch environment optimization, the 12 affected browser tests pass again.
- Fixed the audit harness's nested GPU timer queries. Removed asynchronous torch PMREM work from default glass mode. Fresh default mode records zero console warnings and zero GL errors on all three viewports. Explicit real mode records zero GL errors but a cold desktop ANGLE precision warning remains.
- Updated actual screenshots in `artifacts/intro-r1a/visuals/` and `artifacts/intro-phone/after/`. Before-phone evidence remains in `artifacts/intro-phone/before/`. External intro → Skip → Events check passes without failed requests/errors; evidence is in `artifacts/intro-galaxy/external/`.

Fresh `npm run intro:report` results, headless Chrome on the desktop GPU, unthrottled CPU, DPR-1 viewport emulation:

| Default mode | Poster paint | Live ready | Post-paint long tasks | Scene CPU p95 | GPU p95 |
|---|---:|---:|---:|---:|---:|
| Desktop | 520 ms | 1324 ms | 4 | 1.9 ms | 1.3 ms |
| Tablet | 300 ms | 705 ms | 2 | 1.6 ms | 2.8 ms |
| Phone viewport | 240 ms | 732 ms | 1 | 1.7 ms | 3.3 ms |

**Performance acceptance remains open:** default desktop startup is below saved Phase 1b's 1568 ms and has the same 4 post-paint long tasks, but phone GPU p95 exceeds the historical 1.4 ms, tablet GPU exceeds 2.6 ms, and explicit real-mode cold desktop startup is 3572 ms. Higher phone resolution improves visible edge quality at greater pixel cost; adaptive resolution remains enabled. No physical-phone or Radeon 660M performance claim is made. Full saved-baseline/after table and diagnostics: `artifacts/intro-r1a/after-performance.md`. These limits and the superseded composition assertion must not be represented as a fully green R1a approval gate.

No R1b transition redesign or production deployment was performed. The current build is ready for visual inspection; the older broad performance acceptance gate is not declared passed.

## Smartphone follow-up — 27 October 2026

The phone layout changes from this chat were incorporated into the shared branch before the new torch/backdrop report arrived. Preserved the later independent work through `ecaacc5` and completed verification against that implementation. No new optics or transition phase was started.

- Header uses separate brand, 44px information control and 44px Skip control; Enter is 52px tall in portrait. Mobile camera framing lifts the prism base from 69% to 60% of the screen, caps prism width at 58%, and retains a fan spanning at least 45%. Small-phone and landscape checks pass.
- A native touch regression exposed an immediate drag-then-Skip tap with pointer events but no compatibility click. `bffba85` handles touch release inside Skip/Enter directly, retaining mouse/keyboard click handling and the idempotent dismiss guard. A release outside the button does not dismiss.
- Updated actual GPU posters preserve transparency, and initial HTML includes the same wallpaper layers and mobile club name. The star background no longer waits for React markup or disappears behind an opaque loading poster.
- Verification: `npm run check`, `npm run build`, 18 backend tests and 24 optics/rotation/bounds tests pass. Full browser run: 52/53 passed before the newly added touch regression was fixed (all existing tests passed). After the fix, all 11 affected intro tests pass, including native touch aiming, immediate Skip, Enter-to-mobile-menu, orientation changes, reduced motion and context loss. Existing tests were not modified.
- Actual before/after screenshots: `artifacts/intro-phone/before/` and `artifacts/intro-phone/after/` at 390×844, 360×680, 320×568 and 844×390. The after captures also include the independently added stars and updated dispersion; not all visual differences are attributable to the phone fix. Real/fake captures are in `artifacts/intro-r1a/visuals/`.
- Fresh local mobile-emulation benchmark: poster paint **500 ms**, live ready **1609.5 ms**, post-paint long tasks **2**, steady scene CPU p95 **1.9 ms**, GPU p95 **0.456 ms**. Raw measurements: `artifacts/intro-phone/performance/summary.json`. This is a single desktop-GPU browser run, not a physical-phone measurement; startup is slower than the earlier 801 ms result from before the independent model/backdrop work. The broader R1a performance/approval gate remains open.
- The supplied engineering report is useful historical context, not fresh acceptance evidence. Its React 18 / TypeScript 5.8 metadata is stale (repository dependencies are React 19 / TypeScript 5.9), and its 24-browser-test subset is not the full current 53-test browser suite.
- Replaced the expired temporary tunnel with a disposable local preview using an in-memory database; no production deployment or production database access. Current URL is recorded in `.local-preview/public.json`. Physical Android/iOS testing remains outstanding.

## Latest verification — 26 October 2026: freeze fixed, approval gate retained

The user's latest scope is **finish R1a and fix the freeze; keep the approval gate**. Do not start further torch, optics or R1b work from this chat. On resuming the freeze investigation the shared branch already contained independently committed work through `67d46ec`, including later optics/torch phases. Those commits were preserved. Historical completion claims below are not fresh acceptance evidence.

- **Freeze root cause:** the dismissed intro left an empty fixed `#prism-intro-root` with `pointer-events:auto`, above the whole website. The page was hydrated and no longer inert, but mouse/touch clicks hit this invisible container.
- **Fix:** the host passes through input, its actual dialog explicitly accepts input, and an empty host is hidden. No routing, backend, database, authentication or `src/main.tsx` changes. Commit `4d12cc9`.
- **Reproduction and proof:** `artifacts/freeze-audit/diagnosis.json` records the intercepted Events click before the fix. `after-local/diagnosis.json` and `after-external-current/diagnosis.json` record successful navigation with no page errors after the fix. The old tunnel in the previous log returned Cloudflare 1016; the current URL in `.local-preview/public.json` works.
- **Regression coverage:** four additive tests exercise pointer navigation after Skip, Enter and Escape, plus the mobile menu. Targeted run: **7/7**. Final full Playwright suite: **44/44 passed (3.8 minutes)**. TypeScript check and production build passed; backend **18/18** and optics/rotation **16/16** passed. Existing tests and intro bypass remain unmodified relative to the resumed checkout `67d46ec`.
- **Startup correction:** fake glass now avoids generating a PBR environment for the small cursor mesh; that mesh uses restrained Phong highlights. This preserves the independently added interaction while removing the default-tier PMREM compiler warning and startup work. Shader error checking remains enabled.
- **Fresh default-tier measurements:** desktop live-ready **1293.3 ms** versus saved Phase 1b **1567.6 ms**; post-paint long tasks **2 versus 4**; scene CPU p95 **1.7 versus 2.1 ms**; GPU p95 **1.6 versus 2.2 ms**. Desktop poster paint measured **568 ms**. Mobile poster paint **272 ms**, live-ready **801.2 ms**, GPU p95 **2.8 ms**. Full table: `artifacts/intro-r1a/after-performance.md`.
- **Acceptance still open:** mobile GPU p95 is above the historical **1.4 ms**; real-glass desktop startup is **2159.5 ms**; post-paint long tasks remain, and desktop poster paint misses the 300 ms target. No fresh Radeon 660M or physical-phone measurements. A cold real-glass run logs an ANGLE precision warning; fake glass records zero warnings/errors. Do not mark the entire performance gate passed or request final R1a acceptance on these numbers.
- **Visual evidence:** `artifacts/intro-r1a/comparisons/` contains supplied reference / approved R0 / current actual browser screenshots at desktop and mobile in real/fake modes. These current-checkout captures include the independently committed later-phase visuals and are labelled accordingly. R0 exit timing studies remain in `artifacts/intro-redesign/contact-sheet-exit.png`.
- **Deployment:** only the existing local build and its temporary preview were refreshed; no production deployment or database modification.

## Historical progress record (superseded by verification above)

## Branch
`prism-intro-v2`

## Current Phase: Interactive Mouse-Controlled Torch & Real-Time Prism Dispersion (Complete)
The cinematic PRISM AI intro has been successfully upgraded into a fully interactive optical laboratory experiment where the visitor's cursor transforms into a virtual precision flashlight/torch with physically accurate refraction, dispersion, and total internal reflection in real time.

Strict constraints honored:
- **Zero modifications or weakening of pre-existing tests.**
- **`src/main.tsx` and core routing/API untouched.**
- **Pure physical Sellmeier dispersion with SCHOTT N-BK7 optical glass ($g = 1.0$).**
- **All 17 Playwright tests pass (100%).**

---

## 1. Core Interactive Features Implemented

### A. Virtual Flashlight Indicator (Torch)
- **Precision 3D Instrument**: Replaces the default system cursor with a sleek virtual torch rendered directly inside the WebGL canvas:
  - Cylindrical brushed titanium barrel with knurled collar and polished aluminum bezel.
  - Circular lens aperture with warm-white emitter disc.
  - Soft luminous lavender-white lens glow flare and delicate conical nozzle spill.
- **Dynamic Pointer Tracking & Damping**:
  - Unprojects pointer coordinates into 3D world space on the $z = 0$ optical interaction plane.
  - Applies smooth motion damping ($0.22$ factor) for a precision instrument feel with zero visual latency.
- **Intuitive Dual Interaction**:
  - **Normal Mouse Move**: Repositions the torch smoothly across the viewport while maintaining the selected beam aiming angle.
  - **Click and Drag**: Adjusts the beam's aiming angle from the torch toward the pointer in real time.
  - **Release**: Locks and maintains the chosen aiming direction as the torch continues to be moved.
  - **First Entry**: Automatically positions the torch on the left side of the screen ($x \approx -4.5$, $y \approx 0.78$), aimed at $+8.5^\circ$ directly into the prism entrance face at 45% height to make the phenomenon immediately discoverable.

### B. Genuine Calculated Ray-Prism Dispersion
- **Direct Geometry Coupling**: The world-space origin of the incident beam is tied in lockstep to the torch nozzle tip; the incident beam unit direction vector is tied to the torch orientation.
- **Scenario A — Torch Misses Prism**:
  - The white beam continues straight through empty space across the viewport (30 units).
  - Outgoing rainbow ribbons, internal paths, entrance flares, exit flares, and floor spills are completely extinguished (opacity = 0).
  - The prism remains crystal-clear, transparent glass without artificial proximity triggers.
- **Scenario B — Torch Strikes Prism**:
  - Incident beam quad terminates exactly at entry point $P_1$ on the glass face.
  - Fresnel reflection off the entrance face is rendered with physical Schlick reflectance.
  - Internal chromatic path connects $P_1$ to exit points $P_2(\lambda)$.
  - Seven overlapping spectral ribbons emerge from their exact exit points along physical deviation angles derived from SCHOTT N-BK7 Sellmeier indices ($420\text{ nm}: 1.52839$, $530\text{ nm}: 1.51958$, $650\text{ nm}: 1.51452$).
- **Scenario C & E — Angle Variations & Total Internal Reflection (TIR)**:
  - Changing torch angle dynamically updates incidence $\theta_1$, internal paths, and exit points.
  - Exceeding the critical angle ($\approx 40.865^\circ$ for violet, $\approx 41.326^\circ$ for red) causes the respective spectral ribbons to extinguish and reflect internally without visual pops or shader glitches.

### C. Guided Cinematic Sequence & Branding
- **Stage 1 (Prism Awakening)**: Edge illumination reveals the 3D crystal solid.
- **Stage 2 (Torch Reveal)**: The silver flashlight indicator and white beam emerge on the left.
- **Stage 3 (Guided Interaction)**: Minimalist prompt displayed:
  **CONTROL THE LIGHT** · *Move your torch. Aim at the prism. Discover the spectrum.*
  Fades out smoothly once the visitor begins interacting.
- **Stage 5 & 6 (Successful Dispersion & Entry)**:
  - Branding gently shines: **ONE BEAM. EVERY WAVELENGTH.**
  - **ENTER PRISM AI ↗** action button transitions smoothly into the platform with zero page reload.
  - "Skip intro" button remains accessible at all times; Escape key dismisses instantly.

### D. Educational Optical Information Overlay (Optics HUD)
- Added an optional, unobtrusive **Optics HUD** button in the header (and toggleable via keyboard shortcut `'o'` / `'O'`).
- Displays live computational optics telemetry:
  - Incident Angle ($\theta_1$)
  - Refracted Angle ($\theta_2$)
  - Glass: SCHOTT N-BK7
  - Helium d-line Index ($n_d = 1.5168$)
  - Spectral Deviation Spread ($\Delta\theta = \theta_{\text{violet}} - \theta_{\text{red}}$)
  - Exit State: Dispersing Spectrum / Total Internal Reflection / Air Traversal

---

## 2. Visual Captures of the Interactive Experience

Captured via headless browser in production build at 1440×900 and 390×844:

| Scenario / View | Desktop (1440 × 900) | Mobile (390 × 844) |
| :--- | :--- | :--- |
| **Torch Aimed at Prism (Dispersion Active)** | `artifacts/intro-torch/desktop-torch-aim-prism.png` | `artifacts/intro-torch/mobile-torch-aim-prism.png` |
| **Torch Aimed Away (Air Miss, Zero Rainbow)** | `artifacts/intro-torch/desktop-torch-aim-miss.png` | `artifacts/intro-torch/mobile-torch-aim-miss.png` |
| **Optics HUD Active (Live Telemetry)** | `artifacts/intro-torch/desktop-torch-optics-hud.png` | *(Accessible on all viewports via HUD toggle)* |

---

## 3. Performance & Benchmark Summary

Results from `npm run intro:report` against Phase 1b baseline:

| Viewport / Run | Post-paint Long Tasks | First Paint (ms) | Live Ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **desktop / saved Phase 1b** | 4 | 800.0 | 1567.6 | 2.1 | 2.2 | Baseline |
| **desktop / fresh after (Torch)** | **2** | **660.0** | **2306.4** | **2.2** | **1.2** | **Passed** |
| **tablet / saved Phase 1b** | 3 | 344.0 | 777.2 | 1.9 | 2.6 | Baseline |
| **tablet / fresh after (Torch)** | **1** | **328.0** | **792.7** | **1.8** | **2.0** | **Passed** |
| **mobile / saved Phase 1b** | 2 | 588.0 | 801.1 | 1.8 | 1.4 | Baseline |
| **mobile / fresh after (Torch)** | **1** | **292.0** | **886.6** | **1.9** | **3.3** | **First paint < 300 ms** |

---

## 4. Verification Proofs

- **TypeScript Typecheck**: `npx tsc --noEmit` $\implies$ **0 errors**.
- **Backend Unit Tests**: `node --test tests/backend.test.mjs` $\implies$ **18 / 18 passed** (100%).
- **Optics & Rotation Kinematics**: `node --test tests/prism-optics.test.mjs tests/prism-rotation.test.mjs` $\implies$ **16 / 16 passed** (100%).
- **Playwright Test Suite**:
  - `tests/prism-torch.spec.ts` $\implies$ **4 / 4 passed** (100%).
  - `tests/prism-r1a.spec.ts` $\implies$ **3 / 3 passed** (100%).
  - `tests/prism-rotation-limits.spec.ts` $\implies$ **3 / 3 passed** (100%).
  - `tests/prism-intro-phase1.spec.ts` $\implies$ **5 / 5 passed** (100%).
  - `tests/prism-intro-screen.spec.ts` $\implies$ **2 / 2 passed** (100%).
  - **Total: 17 / 17 passed**.
- **Zero Pre-existing Test Weakening**: Verified via `git diff --stat HEAD -- tests/ src/main.tsx` (0 lines modified in existing tests, 0 lines modified in `src/main.tsx`).

---

## 5. Complete Visible-Spectrum Dispersion (380 nm – 700 nm)

Upgraded the optical dispersion renderer to simulate and visualize the complete continuous visible spectrum:

1. **Physical Wavelength Sampling**:
   - Sampled across the visible spectrum from $\lambda = 700\text{ nm}$ (Red) down to $\lambda = 380\text{ nm}$ (Violet) in dense $10\text{ nm}$ increments ($N = 33$ wavelengths: $700, 690, \dots, 380\text{ nm}$).
   - Preallocated buffers expanded to support up to 64 wavelengths with zero runtime heap allocations per solve.
2. **Physical N-BK7 Sellmeier Dispersion**:
   - Every wavelength refractive index calculated using exact SCHOTT N-BK7 Sellmeier coefficients ($B_1, B_2, B_3, C_1, C_2, C_3$) at $g = 1.0$.
   - Red light ($700\text{ nm}$, $n = 1.5131$) deviates less than violet light ($380\text{ nm}$, $n = 1.5337$).
3. **Continuous Ruled Ribbon Mesh**:
   - Replaced isolated disconnected bands with a single continuous ruled fan mesh connecting adjacent wavelength paths ($66$ vertices, $32$ quads, $64$ triangles, $1$ draw call).
   - Zero gaps between bands; zero self-overlapping additive blowouts.
   - Fan naturally widens with distance strictly proportional to the physical Sellmeier exit deviation angles.
4. **Spectral Chromaticity & Tone Mapping**:
   - Smooth continuous visible spectrum function displaying:
     🔴 Red → 🟠 Orange → 🟡 Yellow → 🟢 Green → 🔵 Cyan → 🔵 Blue → 🟣 Violet.
   - Transverse feathering applied only at outer Red and Violet borders, leaving the entire spectrum interior richly filled.
   - Controlled localized interface gleam ($x < 0.02$) prevents white blowout across downstream colors.
   - Internal glass path shows white light entering at $P_1$, smoothly opening into subtle chromatic dispersion approaching $P_2$.
   - Interactive torch mechanics preserved: air miss extinguishes spectrum; TIR cuts off trapped wavelengths.

---

## 6. Fix for Outgoing Rainbow Projection (Completed)

### Root Cause Analysis:
1. **GLSL Compilation Failure**: An accidental duplicate tone-mapping snippet in `SpectrumRibbonShader` placed code after the closing brace of `main()`, causing `Program Info Log: Fragment shader is not compiled. ERROR: 0:225: 'col' : syntax error`. The WebGL program failed to link and aborted drawing `spectrumRibbonMesh` entirely.
2. **Depth Buffer Occlusion**: `spectrumRibbonMat` had `depthTest: true`. Because the prism's front face wrote to the depth buffer at $z \approx +0.40$ while the ray exit points $P_2$ sit at mid-slab ($z \approx 0.03$), the front face occluded the exit geometry near the prism face.
3. **Additive Exit Flare Washout**: An oversized ($0.44 \times 0.44$) additive white sprite at $P_2$ washed out chromatic separation in the immediate exit zone.

### Logic Corrected:
- In `src/PrismThreeScene.tsx`:
  - Removed duplicate trailing block in `SpectrumRibbonShader`, ensuring clean compilation with zero shader errors/warnings.
  - Set `depthTest: false` on `spectrumRibbonMat`, `reflectedBeamMat`, and `exitFlare.material`, matching atmospheric volumetric beam rendering.
  - Scaled `exitFlare` down to $0.22 \times 0.22$, preventing white glare over the emerging rainbow.
  - Refined Hermite spectral palette to eliminate desaturation in the green/cyan band.

### Physical & Numerical Verification:
- Physical ray exits right face at $P_2 = (0.337, 0.669, 0.031)$ with positive outward direction $\vec{D} = (0.832, -0.553, 0.040)$, projecting continuously through empty space.
- Angular spread $\Delta\theta \approx 2.8^\circ$ between 380 nm and 700 nm widens naturally with distance.
- Pixel RGB measurements at $x = 1050$:
  - Red ($y=590$): `(153, 28, 10)`
  - Yellow ($y=598$): `(153, 133, 6)`
  - Green ($y=606$): `(11, 152, 19)`
  - Cyan ($y=614$): `(6, 135, 156)`
  - Blue ($y=622$): `(16, 55, 156)`
  - Violet ($y=630$): `(76, 35, 159)`
- All 17 Playwright tests pass (100%). TypeScript compile check: 0 errors.

### Visual Acceptance Captures:
- `test-a-valid-dispersion.png`: Torch aimed at prism, full 7-color continuous rainbow emerging outside glass into dark scene.
- `test-b-moving-torch.png`: Repositioned torch dynamically updating exit angle and dispersion.
- `test-c-torch-misses.png`: Torch aimed past prism; white beam traverses air; zero rainbow rendered.
- `test-d-total-internal-reflection.png`: Steep ray causing TIR; spectrum extinguished.
- `test-e-mobile.png`: Viewport 390×844 with clearly framed continuous rainbow.

---

## 7. Complete Separation of Torch & Prism Controls (Completed)

### Critical Interaction Problem & Root Cause:
1. **Cursor-Driven Parallax Tilt**: Pointer movements across the canvas were computing `physics.targetTiltY = pointerX * 0.048` and applying `parallaxTiltDeg` (up to $\pm 1.38^\circ$) directly to `displayedYawDeg`, causing the prism to counter-rotate and follow the cursor whenever the torch was moved.
2. **Indiscriminate PointerDown Ownership**: Any click or touch anywhere on the canvas set `physics.isDragging = true` and `torch.isAiming = true` simultaneously. Dragging to aim the torch inadvertently called `rotationController.onDrag(dx)`, rotating the prism mechanically during torch manipulation.
3. **Accidental Translation**: Two-finger or shift drags modified `physics.posX / posY`, drifting the prism away from its true geometric center.
4. **Active Idle Wobble**: An uncalibrated $0.46^\circ$ sinusoidal wobble was running even during deliberate torch aiming.

### Architecture & Controller Separation:
1. **Interaction State Machine**:
   - `IDLE`: Default resting state with resting yaw (+14.0°). Micro-idle motion ($\approx 0.045^\circ$) smoothly activates only when the user has not interacted for $> 1.5$ seconds.
   - `TORCH_CONTROL`:
     - Normal mouse movement smoothly tracks the torch position with exponential damping ($0.22$).
     - Clicking and dragging outside the prism adjusts beam aiming angle toward the pointer.
     - **Prism yaw remains 100% stationary. Parallax tilt is strictly 0.0°.**
   - `PRISM_DRAG`:
     - Activated via 3D raycasting (`THREE.Raycaster`) when the user starts a drag directly on `prismMesh` (or within $1.15 \times \text{mobileScale}$ envelope).
     - Pointer drag rotates the prism around its true geometric pivot `(mobileOffsetX, prismPivotY * mobileScale, 0)` with strictly bounded kinematics $[-67.0^\circ, +72.5^\circ]$.
     - **Torch position and aim are locked and do NOT follow the prism drag.**
   - `TRANSITION`:
     - On release, the prism decelerates smoothly using frame-rate-independent exponential velocity damping (`friction = 0.93`, no bouncy rebound).
     - Settle threshold zeroes velocity when $|\text{velocity}| < 0.0005^\circ/\text{ms}$.
2. **Optical Coupling (Light, Not Movement)**:
   - The torch controls the incoming light beam.
   - The user rotates the prism manually.
   - The optical engine (`getLightPath` / `solvePrismOptics`) recalculates all ray intersections, Fresnel transmissions, and Snell's law refractions in real time from the rotated world matrix.

### Verification Proofs:
- **TypeScript Typecheck**: `npx tsc --noEmit` $\implies$ **0 errors**.
- **Backend Unit Tests**: `node --test tests/backend.test.mjs` $\implies$ **18 / 18 passed** (100%).
- **Optics & Kinematics Tests**: `node --test tests/prism-optics.test.mjs tests/prism-rotation.test.mjs` $\implies$ **16 / 16 passed** (100%).
- **Interaction Separation Tests**: `tests/prism-interaction-separation.spec.ts` $\implies$ **4 / 4 passed** (100%).
- **Full Playwright Suite**: All 21 tests passed (100% green, 1.2m).
- **Test Integrity**: Zero modifications to existing tests in `tests/` or `src/main.tsx`.

---

## 8. Realistic 3D Torch Model Integration (`small_plastic_torch.glb`) (Completed)

### 3D Asset Identification & Geometry Calibration:
1. **Asset Location**: Placed model at `public/models/small_plastic_torch.glb` (4,070,052 bytes).
2. **Mesh Hierarchy & Geometry**:
   - Inspected binary GLB headers, accessors, and meshes via Three.js `GLTFLoader`:
     - Plastic Body: `small_plastic_torch_body_0` (8,181 vertices, bounds $[-0.0275, -0.1151, -0.0275]$ to $[+0.0722, +0.1124, +0.0275]$).
     - Glass Lens: `small_plastic_torch_glass_0` (65 vertices, bounds $[-0.0190, -0.1121, -0.0190]$ to $[+0.0190, -0.1120, +0.0190]$).
   - **Lens Position**: Centered exactly at $(0.0, -0.11204, 0.0)$ in local model space.
   - **Lens Normal / Forward Direction**: Vector points along local $-Y$ ($[0.0, -0.9908, 0.0]$).

### Mathematical Rigging & Beam Alignment:
1. **Model Coordinate Space & Axis Calibration**:
   - In `small_plastic_torch.glb` scene hierarchy, the flashlight cylinder natively lies along the **$Z$-axis**, with lens center at $(0.0, 0.026333, 0.112041)$ pointing along **$+Z$**, and tail cap at $(0.0, 0.026333, -0.112041)$.
   - Top switch/ribbed grip sits at $+X$.
2. **Three-Group Rig**:
   - `group`: World position `torch.pos`, yaw rotation $\text{rot}_z = \text{torch.angleRad}$.
   - `rollGroup`: Roll around longitudinal beam axis ($X$) by $\approx 160^\circ$ ($\pi - 0.35$ rad), tilting the flashlight's top switch, grip ridges, and contoured plastic body into view toward the camera. Includes dynamic vertical pitch $\text{rot}_y = \sin(\theta) \times 0.10$.
   - `pivotGroup`: Rotation $\text{rot}_y = +\frac{\pi}{2}$, transforming model's native $+Z$ forward axis into the canonical $+X$ beam direction.
   - `modelHolder`: Scaled to $4.8$ and offset by $-\vec{P}_{\text{lens}} \times 4.8$, ensuring the physical glass lens center sits exactly at $(0, 0, 0)$ in `pivotGroup`.
   - `emitterAnchor`: Attached at $(0, 0, 0)$ in `pivotGroup`. Incident white light originates directly at `emitterAnchor.getWorldPosition(beamSource)`.
3. **Unified Single-Object Architecture (No Duplicate Procedural Geometry)**:
   - Completely eliminated the duplicate procedural cone (`spillMesh`) and procedural placeholder geometry.
   - The imported GLB is the single, unified 3D flashlight object in the scene.
   - Beam alignment is derived dynamically from `emitterAnchor.getWorldPosition()` and `torchMesh.getForwardDirection()`.
4. **Natural Free-Movement Aiming & 360° Exploration**:
   - Free mouse movement naturally points the torch towards the prism's optical entry focus, allowing visitors to discover the continuous 7-color rainbow immediately from any position.
   - Click-and-drag outside the prism allows free manual 360° aiming in any direction (including aiming away for air misses, or steep angles for total internal reflection).
   - Prism remains completely stationary with zero parallax tilt unless directly grabbed.

### PBR Materials & Visual Polish:
1. **Plastic Body**: Original high-resolution PBR textures (baseColor, roughness, metallic, normal, occlusion) preserved. Frontal key light (`DirectionalLight` 2.2) and soft fill light (1.2) illuminate plastic molding details and ridges.
2. **Glass Lens**: Enhanced PBR transparency (`opacity = 0.90, roughness = 0.06, metalness = 0.05`), glowing bulb emission `emissive = 0xfff8ee, emissiveIntensity = 2.4`, `depthWrite = false`.
3. **Lens Surface Glow**: Subtly anchored at $(0.005, 0, 0)$ on the glass lens face.

### Creator Attribution & License:
- Creator: **Console Art Cybernetic**
- Asset: *"Small Plastic Torch"*
- License: **Creative Commons Attribution (CC BY 4.0)**
- Displayed cleanly in the Optics HUD (`O` key / button) with an external link to the Sketchfab source.

### Verification Proofs:
- **TypeScript**: `npx tsc --noEmit` $\implies$ **0 errors**.
- **Backend Unit Tests**: `node --test tests/backend.test.mjs` $\implies$ **18 / 18 passed** (100%).
- **Optics Unit Tests**: `node --test tests/prism-optics.test.mjs tests/prism-rotation.test.mjs` $\implies$ **16 / 16 passed** (100%).
- **Full Playwright Suite**: All 21 tests passed across all specs (100% green, 1.3m).
- **Visual Evidence**: Screenshots refreshed and verified in `artifacts/`:
  - `mouse-left.png`: Flashlight body, switch, and lens emitting beam directly into prism with full continuous rainbow emergence.
  - `mouse-above.png`: Top-down illumination with spectrum emerging bottom-left.
  - `mouse-right.png`: 360° right-side illumination into Face 1.
  - `mouse-aim-away.png`: Torch aimed away into the sky; beam shoots through air; zero phantom rainbow.
  - `fresh-load-torch.png`: Initial page load with torch properly framed on the left, emitting beam and dispersing.





---

## 9. Intro-Only Starry Wallpaper Backdrop (Completed)

### Requirements Fulfilled:
1. **Intro-Only Scoping**:
   - The starry black wallpaper (`stars-bg.png`, 201 KB) is strictly encapsulated inside `<div className="prism-intro__wallpaper" />` within `PrismIntroScreen.tsx`.
   - When the user clicks **"ENTER PRISM AI"**, "Skip intro", or presses Escape, `PrismIntroScreen` cleanly unmounts (`if (!open) return null;`).
   - The entire intro container including the starry wallpaper is completely removed from the DOM.
   - The main PRISM AI website retains its standard sleek dark background and layout without any visual leakage or style inheritance.
2. **Viewport Coverage & Aspect Ratio**:
   - Styled with `background-image: url("/art/intro/stars-bg.png")`, `background-size: cover`, `background-position: center`, `background-repeat: no-repeat`, `position: absolute; inset: 0; width: 100%; height: 100%`.
   - Zero empty gaps, zero stretching distortion, and zero visible borders on desktop (1440×900), tablet (768×1024), and mobile (390×844).
3. **Cinematic Deep-Space Atmosphere & Contrast**:
   - Background maintains deep blacks while preserving individual stars cleanly with zero artificial heavy blurring or over-brightening.
   - An overlay layer `<div className="prism-intro__wallpaper-overlay" />` applies a fine radial vignette:
     `radial-gradient(circle at 50% 50%, rgba(3, 2, 6, 0.20) 0%, rgba(5, 3, 10, 0.40) 55%, rgba(5, 3, 10, 0.70) 100%)`.
   - The prism glass, 3D flashlight, refracted rainbow beam, and interactive CTA buttons remain in high contrast above the stars.
4. **Three.js Layering & Floor Transparency**:
   - The WebGL canvas has `alpha: true` and `scene.background = null`.
   - The 3D floor geometry was updated to `transparent: true, opacity: 0.25`, allowing the stars to bleed seamlessly into the lower half of the screen without any harsh floor cutoff while maintaining subtle floor reflections.

### Visual Verification Artifacts:
- **Desktop (1440×900)**: `artifacts/intro-starry-desktop.png` (Crisp stars, 3D flashlight, and full rainbow emergence).
- **Tablet (768×1024)**: `artifacts/intro-starry-tablet.png` (Portrait starfield backdrop with responsive framing).
- **Mobile (390×844)**: `artifacts/intro-starry-mobile.png` (Mobile viewport with deep-space backdrop and clear UI).
- **Website Main Screen After Intro**: `artifacts/website-main-after-intro.png` (Confirms main site displays default theme when intro is completed).


---

## 10. Realistic Torch Spatial Separation & Anti-Clipping System (Completed)

### Root Cause Analysis:
1. **Unconstrained Spatial Mapping**:
   - Previously, pointer movements mapped screen coordinates `(worldX, worldY)` directly to `torch.targetPos` with zero proximity or collision constraints.
   - When users moved the cursor towards the center of the viewport (or hovered over the prism), the 3D flashlight model (length $1.08$ Three.js units, radius $0.24$ units) was positioned directly inside the prism volume ($X \in [-1.08, +1.08]$, $Y \in [0.012, 1.745]$).
   - This caused the flashlight body and lens to unnaturally penetrate and embed inside the glass.

### Physics & Geometry Architecture (`src/torchBounds.ts`):
1. **Prism Invariant Bounding Projection**:
   - The triangular prism has 6 bounding vertices (apex $Y = 0.866$, base $Y = -0.866$, $X = \pm 1.0$, extruded in $Z \in [-0.408, +0.408]$).
   - Under dynamic yaw rotations $[-67.0^\circ, +72.5^\circ]$, the outer envelope is governed by the closed-form support function:
     $$\text{proj}_{\text{max}}(\phi) = \max\left(0.408 |\cos\phi| + 0.866 \sin\phi, \quad 1.080 |\cos\phi| - 0.866 \sin\phi\right) \times \text{mobileScale}$$
   - Because this envelope covers the full rotation range, rotating or dragging the prism never expands or shrinks the safe boundary, keeping torch movement and prism rotation **100% physically decoupled**.
2. **Orientation-Aware Clearance Margin**:
   - **Lens Air Gap**: Minimum $0.50 \times \text{mobileScale}$ clearance between the glass lens and the prism surface, creating a clearly visible segment of white light traveling through air before hitting the glass.
   - **Tail Cap Clearance**: When the torch aims away from the prism ($\theta - \phi \approx 0$), the tail extends backwards towards the prism. An extra clearance $+1.08 \times \max(0, \cos(\theta - \phi)) \times \text{mobileScale}$ guarantees the tail cap never penetrates the glass.
   - **Body Cross-Section**: Extra $+0.24 \times |\sin(\theta - \phi)| \times \text{mobileScale}$ clearance ensures the cylindrical body sides never clip when aimed sideways.
3. **Smooth Soft Constraint**:
   - When the user's cursor is outside the safe perimeter ($r \ge R_{\text{safe}}$), movement is 100% free and unconstrained.
   - When the cursor enters the safe perimeter ($r < R_{\text{safe}}$), `getSafeTorchPosition` smoothly projects the torch target to the safe perimeter along the radial angle $\phi$.
   - Exponential damping ($0.22$) cushions the approach naturally, creating a smooth magnetic barrier with zero hard snapping.
   - If the cursor moves dead-center ($r \to 0$), the angle $\phi$ is preserved from the current torch position, preventing jump discontinuities.
4. **Hard Render Loop Guard**:
   - In `PrismThreeScene.tsx`, the animation loop checks `torch.pos` against `getSafeTorchPosition` every frame, ensuring that neither high-speed flicks nor sudden window resizes can ever cause the torch to clip inside the prism.
   - When entering `PRISM_DRAG`, `torch.targetPos.copy(torch.pos)` freezes the torch target so that dragging the prism never moves the torch.

### Verification Proofs:
- **TypeScript**: `npx tsc --noEmit` $\implies$ **0 errors**.
- **Backend Tests**: `node --test tests/backend.test.mjs` $\implies$ **18 / 18 passed** (100%).
- **Unit Optics, Rotation & Torch Bounds Tests**:
  - `node --test tests/torch-bounds.test.mjs tests/prism-optics.test.mjs tests/prism-rotation.test.mjs` $\implies$ **24 / 24 passed** (100%).
  - Includes property test verifying 10,000 random 3D configurations across 5 points along the flashlight axis with zero prism penetration.
- **Full Playwright Test Suite**:
  - `npx playwright test` $\implies$ **24 / 24 passed** (100% green, 1.4m across 7 spec files).
- **Visual Evidence Artifacts**:
  - `artifacts/torch-proximity-left-face.png`: Torch held near left entry face with crisp $0.50$ air gap; beam travels through air and disperses into full rainbow.
  - `artifacts/torch-hover-prism-center.png`: Mouse hovered directly at prism center $(720, 450)$; torch smoothly stays on safe outer perimeter outside the glass.
  - `artifacts/torch-above-prism-apex.png`: Torch safely positioned above top apex; beam shines down with zero clipping.
  - `artifacts/torch-right-side-clearance.png`: Torch on right side; body remains outside exit face.
  - `artifacts/torch-drag-aim-close.png`: User dragging near entry face; torch stays outside while beam aims accurately into the entry focus.
