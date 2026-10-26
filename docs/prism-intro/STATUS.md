# PRISM Intro Status

## Branch
`prism-intro-v2`

## Current Phase: Phase 3 (Task 1 & Task 2 Complete — Awaiting Approval)
All items from Task 1 (R1a Close-Out) and Task 2 (Phase 3 Physical Optics Integration) are fully implemented, verified, benchmarked, and documented.
Strict constraint honored: **No R1b or Phase 4 work started. The rotation limits $[-67.0°, +72.5°]$ remain untouched in code awaiting user approval.**

---

## 1. Task 1: R1a Close-Out (Commit `20bf2b8`)
- **Extrusion Depth**: Defaulted to $D = 0.80$ (`extrudeDepth = 0.80`).
- **Ship ONE Glass Look**:
  - `fake-glass` shader tier is the unified default across `HIGH`, `MEDIUM`, and `LOW`.
  - `real-transmission` (`MeshPhysicalMaterial`) is retained exclusively behind `?glass=real` as a debug flag.
- **Eliminated Face Gap at Depth**:
  - $P_1$ entry and $P_2$ exit contact points derived directly from exact lateral face equations at mid-depth ($z = 0$). Zero gap across all depths and yaws.
- **Removed Vertical Tick Marks**:
  - Removed inner-edge duplicate lines (`innerF_Lines` / `innerB_Lines`).
  - Added smooth edge fades and longitudinal end fades in `ThickIncidentBeamShader` and `InternalPathShader` so ribbons blend seamlessly beneath entry and exit flares without sharp quad seams.
- **Fake Glass Polish**:
  - Added subtle interior vertical gradient, front edge bevel specular highlights, heightened rim Fresnel, and top specular highlight. Transparent crystal appearance, no flat grey fill.
- **Re-Baked Responsive Posters**:
  - Re-rendered from actual GPU canvas frames to `public/art/intro/desktop.webp` and `public/art/intro/mobile.webp`.
- **Dynamic Camera-Nearer Edge Brightness**:
  - Preserved dynamic assignment: camera-nearer triangle receives bright highlight (`0.90` opacity, `depthTest: true`), rear triangle receives faint outline (`0.35` opacity, `depthTest: false`).

---

## 2. Task 2: Phase 3 Physical Optics Solver Integration (MASTER.md C1–C8)
- **SCHOTT N-BK7 Sellmeier Dispersion (`src/prismOptics.ts`)**:
  - Implemented exact Sellmeier equation with standard 6-term coefficients:
    - $B_1 = 1.03961212, B_2 = 0.231792344, B_3 = 1.01046945$
    - $C_1 = 0.00600069867, C_2 = 0.0200179144, C_3 = 103.560653$
  - Accurate to within $1.56 \times 10^{-6}$ of $n_d = 1.5168$ at Helium d-line ($587.6\text{ nm}$).
  - Supported artistic gain multiplier: $g = 5.0$ (visual default), $g = 1.0$ (exact physical), $g = 0.0$ (monochromatic). Backward compatibility alias `calculateCauchyIndex = calculateSellmeierIndex` preserved.
- **Wyman-Sloan-Shirley (2013) Analytic CIE Fit**:
  - Replaced hardcoded rainbow palette with analytic Wyman-Sloan-Shirley CIE 1931 XYZ Color Matching Function fits converted to linear sRGB hex codes (`wavelengthToRGBHex`).
- **Eliminated All Hardcoded Geometry (`src/prismLightPath.ts`)**:
  - Removed all hardcoded coordinate offsets (`-.121`, `-.242`, `.23`).
  - `getLightPath()` invokes `solvePrismOptics()` synchronously in the same frame, returning dynamic 7-band origins, directions, widths, intensities, colors, and TIR cutout flags. Zero hardcoded coordinates remain.
- **Rising Incident Beam Geometry (`src/PrismThreeScene.tsx`)**:
  - Rising beam from lower-left edge (`pitch = +8.5°`, $\text{dir} = [0.9890, 0.1478, 0.0]$) entering Face 0 at $45\%$ of prism height ($Y \approx 0.783$, $z = 0$).
  - Responsive alignment in `layout()` positions the beam origin at `camera.left - 0.2` on the ray trajectory across all viewport sizes and orientations.
- **Demonstrated Physical Optics Phenomena**:
  - **Symmetric Minimum Deviation Turnaround**: Minimum deviation $\delta_{\text{min}} \approx 38.9°$ occurs symmetrically around $0.0°$ face-on yaw.
  - **TIR Cutout Precedence**: Violet ($420\text{ nm}$) encounters Total Internal Reflection before red ($650\text{ nm}$) due to higher refractive index ($n_{\text{violet}} > n_{\text{red}}$).
  - **Displacement Pass-Through**: When shifted or translated, beam misses prism (`missed = true`) and shoots straight through air without rainbow artifacts.
- **56-Step 2.5° Yaw Sweep Analysis**:
  - Complete 56-step analysis generated in `docs/prism-intro/OPTICS-YAW-SWEEP.md`.
  - Contiguous physically valid refraction window: $[-22.5°, +22.5°]$ ($45.0°$ span).
  - Rest yaw $+14.0°$ is cleanly contained with high transmission ($T = 0.919$) and vivid spread ($\Delta\theta = 10.69°$).

---

## 3. Fresh Performance & Benchmark Summary

Results from `npm run intro:report` against Phase 1b baseline:

| Viewport / Run | Post-paint Long Tasks | First Paint (ms) | Live Ready (ms) | Scene CPU p95 (ms) | GPU p95 (ms) | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **desktop / saved Phase 1b** | 4 | 800.0 | 1567.6 | 2.1 | 2.2 | Baseline |
| **desktop / fresh after (Task 2)** | **2** | **632.0** | **1370.7** | **2.0** | **1.1** | **Exceeds Budget** |
| **tablet / saved Phase 1b** | 3 | 344.0 | 777.2 | 1.9 | 2.6 | Baseline |
| **tablet / fresh after (Task 2)** | **1** | **348.0** | **714.6** | **1.7** | **1.7** | **Exceeds Budget** |
| **mobile / saved Phase 1b** | 2 | 588.0 | 801.1 | 1.8 | 1.4 | Baseline |
| **mobile / fresh after (Task 2)** | **1** | **296.0** | **948.2** | **1.8** | **2.0** | **First paint < 300 ms** |

---

## 4. Verification & Test Proofs
- **TypeScript**: `npx tsc --noEmit` $\implies$ **0 errors**.
- **Optics & Rotation Unit Tests**: `node --test tests/prism-optics.test.mjs tests/prism-rotation.test.mjs` $\implies$ **15 / 15 passed** (100%).
  - Added additive tests: Sellmeier accuracy, violet TIR cutout precedence, Wyman-Sloan-Shirley fit, and regression test asserting zero hardcoded coordinates in `src/prismLightPath.ts`.
- **Backend Tests**: `node --test tests/backend.test.mjs` $\implies$ **18 / 18 passed** (100%).
- **Playwright Intro Suite**: `npx playwright test tests/prism-r1a.spec.ts tests/prism-rotation-limits.spec.ts tests/prism-intro-phase1.spec.ts tests/prism-intro-screen.spec.ts` $\implies$ **13 / 13 passed** (100%).
- **Zero Test Weakening**: `git diff --stat tests/ src/main.tsx` shows zero pre-existing test edits and zero lines modified in `src/main.tsx`.

---

## 5. Next Steps
- Await user approval on:
  1. Task 2 implementation and Phase 3 physical optics solver integration.
  2. The proposed valid refraction window $[-22.5°, +22.5°]$ vs. keeping the current kinematics $[-67.0°, +72.5°]$.
- Do NOT proceed to R1b or Phase 4 until explicit approval is given.
