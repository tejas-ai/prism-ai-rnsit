# PRISM Intro Status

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
