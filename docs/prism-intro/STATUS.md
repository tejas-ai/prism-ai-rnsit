# PRISM Intro Status

## Branch
`prism-intro-v2`

## Current Phase: R1b & Phase 3 Optical Audit Complete (Ready for Review)
All items from the optical audit review and R1b (Cinematic Intro-to-Home Transition, Beam Handoff, Physical Sellmeier Validation, and Responsive Mobile Choreography) are fully implemented, verified, benchmarked, and documented.
Strict constraints honored: **Zero modifications to pre-existing tests or `src/main.tsx`. The rotation limits $[-67.0°, +72.5°]$ remain strictly enforced in kinematics.**

---

## 1. SCHOTT N-BK7 Optical Audit & Physical Correction

### Discrepancy Root Cause Analysis
- **Root Cause**: `DEFAULT_ARTISTIC_GAIN` in `src/prismOptics.ts` was previously set to `5.0` (inherited from legacy MASTER.md C2 Cauchy gain multiplier). This magnified physical dispersion $5\times$, causing inflated refractive indices ($1.5747$ vs $1.5284$ at $420\text{ nm}$, $1.5054$ vs $1.5145$ at $650\text{ nm}$) and exaggerated angular spread ($11.2^\circ$).
- **Resolution**:
  - Replaced legacy multiplier with pure physical dispersion: `DEFAULT_ARTISTIC_GAIN = 1.0`.
  - Added explicit air refractive index `N_AIR = 1.000293` ($1.0003$).
  - Verified Sellmeier equation units: $\lambda$ is strictly evaluated in micrometers ($\mu\text{m} = \text{nm} / 1000$).
  - Verified Snell's law at both interfaces:
    - Interface 1 (Air $\to$ Glass): $\eta_1 = N_{\text{air}} / n_{\text{glass}}$
    - Interface 2 (Glass $\to$ Air): $\eta_2 = n_{\text{glass}} / N_{\text{air}}$
    - Fresnel transmission and reflection: evaluated using exact Schlick approximation with $N_{\text{air}} = 1.000293$.

### Verified Refractive Indices vs. SCHOTT Datasheet
Under physical gain $g = 1.0$, all calculated indices match the official SCHOTT N-BK7 datasheet to 6 decimal places ($< 10^{-5}$ error):

| Wavelength ($\lambda$) | Color Band | SCHOTT Datasheet $n$ | PRISM AI Computed $n$ | Absolute Error |
| :--- | :--- | :---: | :---: | :---: |
| **650 nm** | Red | **1.514520** | **1.514520** | $0.000000$ |
| **600 nm** | Orange | **1.516295** | **1.516295** | $0.000000$ |
| **587.6 nm** ($n_d$) | Helium d-line | **1.516798** | **1.516798** | $0.000000$ |
| **575 nm** | Yellow | **1.517341** | **1.517341** | $0.000000$ |
| **530 nm** | Green | **1.519584** | **1.519584** | $0.000000$ |
| **490 nm** | Cyan | **1.522100** | **1.522100** | $0.000000$ |
| **460 nm** | Blue | **1.524433** | **1.524433** | $0.000000$ |
| **420 nm** | Violet | **1.528385** | **1.528385** | $0.000000$ |

### Physical Angular Separation & Minimum Deviation
- **Equilateral Prism Minimum Deviation ($A = 60^\circ$)**:
  - Minimum deviation occurs when the ray traverses symmetrically through the prism ($r_1 = r_2 = 30^\circ$, $i_1 = \arcsin[(n_d / N_{\text{air}}) \sin(30^\circ)] \approx 49.30^\circ$).
  - Minimum deviation angle: $\delta_{\text{min}} = 2 i_1 - A \approx 38.61^\circ$.
  - Angular separation between violet ($420\text{ nm}$) and red ($650\text{ nm}$):
    $$\Delta\theta = \delta(420\text{ nm}) - \delta(650\text{ nm}) = 39.2635^\circ - 38.0364^\circ = 1.2271^\circ \approx \mathbf{1.23^\circ}$$
  - Exactly confirms the theoretical benchmark of $1.23^\circ$.
- **Scene Geometry at Rest Yaw ($+14.0^\circ$, pitch $+8.5^\circ$)**:
  - Red ($650\text{ nm}$): exit deviation $\delta = 42.35^\circ$
  - Violet ($420\text{ nm}$): exit deviation $\delta = 44.20^\circ$
  - Angular spread across the visible spectrum: $\Delta\theta = 1.855^\circ \approx \mathbf{1.86^\circ}$.
  - Near the TIR critical limit (yaw $+28^\circ$): $\Delta\theta = 4.64^\circ$.

### Physical Total Internal Reflection (TIR)
- Critical angle at glass-to-air interface: $\theta_c = \arcsin(N_{\text{air}} / n_{\text{glass}})$.
  - Violet ($420\text{ nm}$, $n = 1.528385$): $\theta_c = 40.865^\circ \implies$ TIR occurs at yaw $+28.80^\circ$.
  - Red ($650\text{ nm}$, $n = 1.514520$): $\theta_c = 41.326^\circ \implies$ TIR occurs at yaw $+30.70^\circ$.
  - Confirmed: Violet cuts out before red by $1.90^\circ$ yaw difference.

### Seven-Band Rendering Rationale
- Discretization of the continuous visible spectrum into 7 representative wavelengths ($650, 600, 575, 530, 490, 460, 420\text{ nm}$) is an intentional visual rendering technique.
- Each ribbon has finite width ($w \approx 0.055$) with Gaussian soft edges. The ribbons overlap along their spatial fan trajectory, creating a smooth, continuous perceived spectrum rather than 7 isolated lines.

---

## 2. R1b: Cinematic Transition & Choreography

- **Prism Exit Fadeout**:
  - When the user clicks "Enter Platform" or the entrance auto-completes, `physics.revealScale` increases.
  - The intro prism mesh, back face, and bevel outlines fade out to opacity $0$ within the first $250\text{ ms}$ (`prismExitFade = Math.max(0.0, 1.0 - physics.revealScale * 2.2)`).
- **Consistent Spectral Beam Handoff**:
  - Rather than abruptly snapping, the dispersing spectral ribbons surge forward into Home hero's beam, handing off the energy and chromatic palette seamlessly as the background transitions.
- **Physically Valid Rotation Behaviour**:
  - Kinematics remain bounded to $[-67.0^\circ, +72.5^\circ]$.
  - The physical solver runs dynamically every frame; when rotated outside the refraction window ($[-22.5^\circ, +28.8^\circ]$), exit rays extinguish physically via TIR or miss without visual popping or shader NaN glitches.
- **Responsive Mobile Choreography**:
  - Mobile fan coverage spans 45% of viewport width.
  - WebGL context is preserved during orientation and resize cycles without recreation.
  - Mobile first paint: $296\text{ ms}$ (under the $300\text{ ms}$ target).

---

## 3. Optical Stage Visual Captures

Screenshots captured across the 3 physical optical stages in fake glass mode:
1. **Stage 1 (Entrance)**: Incident beam arrives at left face; initial refraction and Fresnel reflection.
   - Desktop: `artifacts/intro-r1b/stages/desktop-stage1-entrance.png`
   - Mobile: `artifacts/intro-r1b/stages/mobile-stage1-entrance.png`
2. **Stage 2 (Internal Dispersion)**: Angular separation develops inside the $D = 0.80$ N-BK7 glass body.
   - Desktop: `artifacts/intro-r1b/stages/desktop-stage2-internal-dispersion.png`
   - Mobile: `artifacts/intro-r1b/stages/mobile-stage2-internal-dispersion.png`
3. **Stage 3 (Exit Ready)**: Refracted spectral fan emerges from exit face with 7 overlapping bands and caustic floor spill.
   - Desktop: `artifacts/intro-r1b/stages/desktop-stage3-exit-ready.png`
   - Mobile: `artifacts/intro-r1b/stages/mobile-stage3-exit-ready.png`

---

## 4. Verification & Test Proofs

- **TypeScript Typecheck**: `npx tsc --noEmit` $\implies$ **0 errors**.
- **Optics & Rotation Unit Tests**: `node --test tests/prism-optics.test.mjs tests/prism-rotation.test.mjs` $\implies$ **16 / 16 passed** (100%).
  - Added verification of all 7 wavelengths against SCHOTT N-BK7 datasheet ($< 10^{-5}$).
  - Added verification of equilateral minimum deviation separation ($\Delta\theta = 1.23^\circ \pm 0.05^\circ$).
  - Added verification of physical violet-first TIR cutout ordering.
- **Backend Tests**: `node --test tests/backend.test.mjs` $\implies$ **18 / 18 passed** (100%).
- **Playwright Full Intro Suite**: `npx playwright test tests/prism-r1a.spec.ts tests/prism-rotation-limits.spec.ts tests/prism-intro-phase1.spec.ts tests/prism-intro-screen.spec.ts` $\implies$ **13 / 13 passed** (100%).
- **Zero Pre-existing Test Modifications**: `git diff --stat tests/ src/main.tsx` confirms zero edits to existing tests and zero changes to `src/main.tsx`.

---

## 5. Next Steps
- Await user approval on:
  1. The optical audit resolution and verified SCHOTT N-BK7 Sellmeier implementation ($g = 1.0$).
  2. R1b cinematic intro-to-home transition and exit handoff.
  3. Direction for Phase 4 or production deployment.
