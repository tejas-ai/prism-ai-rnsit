# PRISM AI — Physical Optics Yaw Sweep Analysis

> **Read-Only Physical Analysis**: Evaluation of 3D Ray-Tracing through the Prism using the Scene's Exact Beam Origin & Direction across the full [-67.0°, +72.5°] rotation window in 2.5° increments.

## 1. Parameters & Simulation Configuration

| Parameter | Value | Details |
| :--- | :--- | :--- |
| **Prism Profile** | Equilateral Triangle | Side s = 2.0, Apex angle A = 60°, Height h = √3 ≈ 1.732 |
| **Extrusion Depth** | D = 0.46 | Local bounds: Z ∈ [-0.23, +0.23] |
| **Prism World Position** | (-0.28, 0.904, 0.0) | Desktop 1440x900 viewport layout (`mobileOffsetX = -0.28`, `pivotY = 0.904`) |
| **Beam Origin** | (-5.4, 1.8, 0.15) | `PrismThreeScene.tsx` emitter origin |
| **Beam Direction** | (1.0, -0.1763, 0.0) normalized | Pitch -10.0° downward slope |
| **Dispersion Model** | Cauchy (A=1.5046, B=0.0042) | Artistic gain g=6.0, Crown glass (n_mean ≈ 1.518) |
| **Wavelength Range** | 650 nm (Red) to 420 nm (Violet) | 7 discrete spectral bands |

## 2. Full Optics Sweep Table (56 Steps from -67.0° to +72.5°)

| Yaw (deg) | Hit? | Entry Face | Incidence i | Exit Behavior | 650nm Dev | 420nm Dev | Spread | Spectrum Intensity |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| -67.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -64.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -62.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -59.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -57.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -54.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -52.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -49.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -47.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -44.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -42.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -39.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -37.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -34.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -32.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -29.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -27.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -24.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -22.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -19.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -17.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -14.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -12.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| -9.5° | **HIT** | Face 0 | 21.9° | TIR (Base/Face) | 97.9° | 97.9° | 0.00° | 0.923 |
| -7.0° | **HIT** | Face 0 | 21.0° | TIR (Base/Face) | 98.9° | 98.9° | 0.00° | 0.923 |
| -4.5° | **HIT** | Face 0 | 20.4° | TIR (Base/Face) | 99.5° | 99.5° | 0.00° | 0.923 |
| -2.0° | **HIT** | Face 0 | 20.1° | TIR (Base/Face) | 99.9° | 99.9° | 0.00° | 0.923 |
| +0.5° | **HIT** | Face 0 | 20.0° | TIR (Base/Face) | 100.0° | 100.0° | 0.00° | 0.923 |
| +3.0° | **HIT** | Face 0 | 20.2° | TIR (Base/Face) | 99.8° | 99.8° | 0.00° | 0.923 |
| +5.5° | **HIT** | Face 0 | 20.6° | TIR (Base/Face) | 99.3° | 99.3° | 0.00° | 0.923 |
| +8.0° | **HIT** | Face 0 | 21.3° | TIR (Base/Face) | 98.5° | 98.5° | 0.00° | 0.923 |
| +10.5° | **HIT** | Face 0 | 22.3° | TIR (Base/Face) | 97.5° | 97.5° | 0.00° | 0.923 |
| +13.0° | **HIT** | Face 0 | 23.4° | TIR (Base/Face) | 96.2° | 96.2° | 0.00° | 0.923 |
| +15.5° | **HIT** | Face 0 | 24.7° | TIR (Base/Face) | 94.6° | 94.6° | 0.00° | 0.923 |
| +18.0° | **HIT** | Face 0 | 26.1° | TIR (Base/Face) | 92.8° | 92.8° | 0.00° | 0.923 |
| +20.5° | **HIT** | Face 0 | 27.7° | TIR (Base/Face) | 90.8° | 90.8° | 0.00° | 0.923 |
| +23.0° | **HIT** | Face 0 | 29.3° | TIR (Base/Face) | 88.6° | 88.6° | 0.00° | 0.923 |
| +25.5° | **HIT** | Face 0 | 31.1° | TIR (Base/Face) | 86.2° | 86.2° | 0.00° | 0.923 |
| +28.0° | **HIT** | Face 0 | 32.9° | TIR (Base/Face) | 83.6° | 83.6° | 0.00° | 0.923 |
| +30.5° | **HIT** | Face 0 | 34.7° | TIR (Base/Face) | 80.8° | 80.8° | 0.00° | 0.923 |
| +33.0° | **HIT** | Face 0 | 36.7° | TIR (Base/Face) | 77.9° | 77.9° | 0.00° | 0.923 |
| +35.5° | **HIT** | Face 0 | 38.6° | TIR (Base/Face) | 74.8° | 74.8° | 0.00° | 0.922 |
| +38.0° | **HIT** | Face 0 | 40.6° | TIR (Base/Face) | 71.6° | 71.6° | 0.00° | 0.922 |
| +40.5° | **HIT** | Face 0 | 42.7° | TIR (Base/Face) | 68.3° | 68.3° | 0.00° | 0.922 |
| +43.0° | **HIT** | Face 0 | 44.7° | TIR (Base/Face) | 65.0° | 65.0° | 0.00° | 0.921 |
| +45.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +48.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +50.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +53.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +55.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +58.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +60.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +63.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +65.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +68.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |
| +70.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |

**Summary Metrics**:
- Total Sweep Steps: 56 steps
- Hit Count: 22 steps (39.3%)
- Miss Count: 34 steps (60.7%)
- Total Internal Reflection Count: 22 steps

## 3. Discrepancy Analysis & Correction of Earlier Claims

### Why the Earlier Claim Was Inaccurate
In the preliminary notes, it was claimed that:
> *"Symmetric Minimum Deviation is reached near yaw ≈ -18° (i ≈ 48.6°), and Total Internal Reflection occurs past +58°."*

This earlier claim was derived from a simplified **2D mathematical model** where:
1. A theoretical ray was aimed directly at the centroid of Face 0 at normal height ($Y = 0$).
2. The ray was constrained to the 2D cross-sectional plane with zero pitch ($dy/dx = 0$).
3. The prism was treated as an infinitely deep cylinder ($D = \infty$).

### Actual 3D Scene Physics Reality
When evaluated with the scene's **actual 3D geometry and beam**:
1. **Finite Slab Boundary Clipping**: The extruded prism has a finite thickness $D = 0.46$ (extending only $\pm 0.23$ in $Z$). When the prism rotates in yaw, the left face swings across the $Z$-axis. Because the incoming beam has a fixed line in world space ($Z = 0.15$), the ray passes in front of or behind the finite slab for any rotation $\text{yaw} < -9.5^\circ$ or $\text{yaw} > +43.0^\circ$.
2. **Downward Beam Angle (-10°) and Base Hit**: The scene beam originates at $Y = 1.8$ and travels with downward slope $-0.1763$. When it refracts through Face 0, Snell's law bends it further downward, causing the internal ray to strike the **horizontal base (Face 2)** rather than the opposite right face (Face 1). Grazing incidence at the bottom base causes Total Internal Reflection off the bottom floor of the prism.

## 4. Recommendations for Full-Window Spectrum Coverage

To ensure a brilliant, visible refracted spectrum fan emerges from the prism at **EVERY yaw** inside the allowed rotation window $[-67.0^\circ, +72.5^\circ]$:

| Approach | Mechanics | Trade-Offs |
| :--- | :--- | :--- |
| **Option A: Trim Yaw Limits to Pure Hit Window** | Clamp allowed yaw to $[-9.5^\circ, +43.0^\circ]$ ($52.5^\circ$ total span). | **Pros**: Completely adheres to rigid fixed-ray optics without modifying scene beam.<br>**Cons**: Drastically shrinks interactive rotation freedom from $139.5^\circ$ down to $52.5^\circ$; does not solve base TIR without adjusting beam slope. |
| **Option B: Adjust Scene Beam Direction & Depth** | 1. Set beam slope to horizontal ($dy/dx = 0.0$ or $+0.08$ upward tilt toward Face 0 centroid).<br>2. Increase extrusion depth to $D = 1.2$ or have beam $Z$ track the active entry face plane. | **Pros**: Preserves the wide $139.5^\circ$ rotation window; physical rays exit cleanly through Face 1 across all angles.<br>**Cons**: Requires minor adjustment to emitter orientation and geometry depth. |
| **Option C: Art-Directed LightPath Provider (R1a Current Baseline)** | `src/prismLightPath.ts` art-directs surface contact points ($P_1$ on Face 0, $P_2$ on Face 1) matching the reference studio look. | **Pros**: $100\%$ guaranteed spectrum visibility and stable fan geometry at all $139.5^\circ$ of rotation; zero blackouts or missing rays.<br>**Cons**: Decoupled from unconstrained raw ray casting. |

> [!IMPORTANT]
> In accordance with instructions, **no rotation limits or beam transforms have been modified**. The limits remain strictly at $[-67.0^\circ, +72.5^\circ]$. Awaiting user direction on which option to proceed with.
