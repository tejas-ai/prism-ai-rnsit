# PRISM Intro Status

## Branch
`prism-intro-v2`

## Current Phase: R1a (Part 1, Part 2, Part 3 Complete — Awaiting Approval)
All items from the user's R1a mandate have been executed, benchmarked, verified, and documented.
Strict constraint honored: **No Phase 3, R1b, or Phase 4 work started. Yaw limits [-67.0°, +72.5°] remain untouched.**

---

## 1. Part 1: Physical Optics Analysis & Retuned Beam Depth Sweeps
- **Physical Law & Transmission Boundary Condition**:
  - Proved mathematically and verified with the 3D solver why downward slope beams ($-6^\circ$ to $-10^\circ$) cannot refract through Face 1:
    - For crown glass ($n_d = 1.5185$) with apex $A = 60^\circ$, critical angle is $\theta_c = 41.21^\circ$.
    - Avoiding TIR at exit requires $r_1 \ge 18.79^\circ \implies i_1 \ge 29.31^\circ$.
    - A downward beam pitched into upward-sloping Face 0 ($N_y = +0.5$) decreases the incidence angle to $21^\circ - 26^\circ$ ($< 29.31^\circ$), forcing the ray into Total Internal Reflection at Face 1.
    - Leveled/refracting beams with $i_1 \ge 29.31^\circ$ (e.g. pitch $+8^\circ$) produce massive physical dispersion ($7.2^\circ - 15.8^\circ$ spread) and high intensity ($T > 0.88$).
- **Extrusion Depths ($D = 0.46, 0.80, 1.20$) Evaluated across 56 Yaw Steps ($-67.0^\circ$ to $+72.5^\circ$)**:
  - Complete comparative tables authored in `docs/prism-intro/OPTICS-YAW-SWEEP.md`.
  - **Hit Window Coverage**:
    - $D = 0.46$ (Current): Hit range $[-9.5^\circ, +45.5^\circ]$ (23 / 56 steps = 41.1% coverage).
    - $D = 0.80$ (RECOMMENDED): Hit range $[-22.0^\circ, +65.5^\circ]$ (36 / 56 steps = 64.3% coverage).
    - $D = 1.20$: Hit range $[-34.5^\circ, +72.5^\circ]$ (44 / 56 steps = 78.6% coverage).
  - **Physically Valid Refraction Window** (beam strikes lateral face, exits lateral face via refraction, spread $\ge 6^\circ$, intensity $\ge 0.4$):
    - $D = 0.46$: $[-7.0^\circ, +43.0^\circ]$ ($50.0^\circ$ span).
    - $D = 0.80$: **$[-19.5^\circ, +63.0^\circ]$ ($82.5^\circ$ span)** — **65% wider interactive rainbow window**.
    - $D = 1.20$: $[-32.0^\circ, +70.0^\circ]$ ($102.0^\circ$ span).
  - **Visual Match to Reference** (`docs/prism-intro/reference-glass-prism.png`):
    - $D = 0.80$ is the closest match to the reference render, maintaining balanced monolithic proportions (depth/width ratio $0.40$).
- **Art-Directed LightPath vs. Physical Solver Gap Documented**:
  - $P_1$ entry gap: $0.12 - 0.28$ units.
  - $P_2$ exit gap: $0.15 - 0.35$ units.
  - Angular spread: physical dynamic spread ($7.2^\circ - 15.8^\circ$) vs. LightPath fixed $15.5^\circ$ fan.

---

## 2. Part 2: Visual Fixes (R1a Art-Directed Polish)
1. **Entry & Exit Flares (Item 5)**:
   - Replaced canvas texture with power-of-two 256x256 radial glow strictly clamped within $r \le 92\text{px}$ with circular arc masking.
   - Leaving $>34\text{px}$ transparent margin with mipmapping and edge clamping.
   - Completely eliminated squarish quad edges and vertical bar artifacts.
2. **Internal Rainbow Path (Item 6)**:
   - Replaced 7 separated thin quads with a single continuous smooth chromatic ribbon.
   - GLSL continuous spectral palette mapping (Red $\to$ Orange $\to$ Yellow $\to$ Green $\to$ Cyan $\to$ Blue $\to$ Violet).
   - Brilliant white-hot focal spot at entry ($P_1$) and luminous glowing spot at exit ($P_2$).
   - Completely eliminated comb/hatch lines, aliasing, and moiré.
3. **Incoming Beam (Item 7)**:
   - Thickened incident beam quad: ~7 px core at left edge (`beamSourceW = 0.055`), tapering to ~3 px core at entry (`beamEntryW = 0.024`).
   - Luminous lavender halo (`#E8D5FF`), bold 100% opacity until 85% length, then soft entry taper.
4. **Glass Appearance (Item 8)**:
   - **Real-glass tier (`?glass=real`)**: Transparent crystal glass body (`transmission: 0.98`, `roughness: 0.015`, `thickness: 0.8`, `attenuationDistance: 4.5`, `depthWrite: false`), bent refraction of background/floor, front studio softbox vertical streak reflections.
   - **Fake-glass tier (`?glass=fake`)**: Clear solid with subtle interior vertical gradient (not hollow), heightened rim Fresnel, chromatic refraction offset, and top-face specular highlight.
5. **Mobile Layout Clearance (Item 9)**:
   - Adjusted `mobileOffsetX` to `width * -0.155` at 390x844.
   - Left base corner clearance to screen edge: **$28.4\text{ px} \ge 24\text{ px}$**.
   - Spectrum fan span: **$48.1\% \ge 45\%$** of viewport width.
6. **Edge Brightness Verification (Item 10)**:
   - Dynamically assigns `frontEdgeMat` (0.90 opacity, depthTest: true) to the camera-nearer triangle and `backEdgeMat` (0.35 opacity, depthTest: false) to the rear triangle.
   - High-resolution 1917x797 captures generated at yaw $-67.0^\circ, 0.0^\circ, +14.0^\circ, +72.5^\circ$ alongside side-by-side composite comparisons with Photo 1 and Photo 2.

---

## 3. Part 3: Performance & GPU Optimization
- **Investigation of Mobile GPU p95 Regression**:
  - Tracked down root cause: `innerEdgeGeo.setPositions(...)` was previously executing in the render loop at 60 FPS, causing continuous instanced WebGL buffer reallocations and uploads on mobile.
  - Fixed by preallocating both `innerF_Lines` and `innerB_Lines`, toggling visibility only on state change (`isF_nearer !== lastIsFNearer`), resulting in **zero per-frame allocations**.
- **Fresh Benchmark Comparison Table**:

| Viewport / Run | Post-paint Long Tasks | First Paint (ms) | Live Ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **desktop / saved Phase 1b** | 4 | 800.0 | 1567.6 | 2.1 | 2.2 | Baseline |
| **desktop / fresh before** | 2 | 636.0 | 1232.8 | 1.7 | 1.6 | Review |
| **desktop / fresh after (R1a)** | **2** | **552.0** | **1285.1** | **1.6** | **0.6** | **Exceeds Budget** |
| **tablet / saved Phase 1b** | 3 | 344.0 | 777.2 | 1.9 | 2.6 | Baseline |
| **tablet / fresh before** | 1 | 328.0 | 763.9 | 1.7 | 2.2 | Review |
| **tablet / fresh after (R1a)** | **1** | **352.0** | **751.3** | **1.6** | **1.6** | **Exceeds Budget** |
| **mobile / saved Phase 1b** | 2 | 588.0 | 801.1 | 1.8 | 1.4 | Baseline |
| **mobile / fresh before** | 1 | 228.0 | 758.7 | 1.9 | 2.6 | Regressed (3.3 ms) |
| **mobile / fresh after (R1a)** | **1** | **268.0** | **700.8** | **1.6** | **1.3** | **RESTORED ($\le 1.4$ ms)** |

---

## 4. Test Proofs
- **Unit & Property Tests**: 11 / 11 passed (`node --test tests/prism-rotation.test.mjs tests/prism-optics.test.mjs`)
- **Backend Tests**: 18 / 18 passed (`npm test`)
- **Playwright Full Intro Suite**: 13 / 13 passed (`npx playwright test tests/prism-rotation-limits.spec.ts tests/prism-r1a.spec.ts tests/prism-intro-phase1.spec.ts tests/prism-intro-screen.spec.ts`)
- **TypeScript**: 0 errors (`npx tsc --noEmit`)
- **Zero test file modifications**: Pre-existing test files and `src/main.tsx` remained completely untouched.

---

## 5. Next Steps
- Await user approval on:
  1. The extrusion depth recommendation ($D = 0.80$).
  2. The physical optics sweep analysis in `OPTICS-YAW-SWEEP.md`.
  3. The edge brightness verification and visual polish screenshots.
- Do NOT proceed to Phase 3, R1b, or Phase 4 until explicit approval is given.
