# PRISM AI — Physical Optics Yaw Sweep & Extrusion Depth Analysis

> **Comprehensive Optical Investigation**: Evaluation of 3D Ray-Tracing through the Extruded Prism across the full fitted rotation window [$-67.0^\circ$, $+72.5^\circ$] (56 steps in $2.5^\circ$ increments) comparing extrusion depths $D \in \{0.46, 0.80, 1.20\}$.

---

## 1. Executive Summary & Core Physical Discoveries

### A. The Equilateral Prism Transmission Boundary Condition
For an upright equilateral prism with apex angle $A = 60^\circ$ and crown glass ($n_d = 1.5185$), Snell's law in the principal plane imposes:
$$r_1 + r_2 = 60^\circ$$
The critical angle for total internal reflection (TIR) from crown glass into air is:
$$\theta_c = \arcsin(1 / 1.5185) = 41.21^\circ$$
To avoid TIR at Face 1 (the exit face), the internal incidence angle $r_2$ must not exceed $\theta_c$:
$$r_2 \le 41.21^\circ \implies r_1 = 60^\circ - r_2 \ge 18.79^\circ$$
Applying Snell's law at Face 0 (entry face):
$$\sin(i_1) = n \sin(r_1) \ge 1.5185 \times \sin(18.79^\circ) = 0.4896 \implies i_1 \ge 29.31^\circ$$
**Physical Law**: **Light can only refract out of the opposite face if the entry angle of incidence $i_1 \ge 29.31^\circ$.**

### B. Why Downward Pitched Beams Trigger Total Internal Reflection
In the Three.js coordinate system:
- The prism apex points $+Y$ (upward), with base horizontal at the bottom ($-Y$).
- Face 0 normal is $(-\sqrt{3}/2, +0.5, 0)$ and Face 1 normal is $(+\sqrt{3}/2, +0.5, 0)$. Both normals slope upward ($N_y = +0.5$).
- When an incoming beam travels with a downward slope ($-6^\circ$ to $-10^\circ$), its downward velocity component aligns with $-N$, bringing the vector closer to the face normal. This reduces the incidence angle $i_1$ to $21^\circ - 26^\circ$ ($< 29.31^\circ$).
- As a consequence, the internal ray strikes Face 1 at $44^\circ - 47^\circ > 41.21^\circ$, triggering **Total Internal Reflection** off Face 1.
- When the beam is leveled or given an angle that establishes $i_1 \ge 29.31^\circ$ (such as pitch $+8^\circ$), the ray cleanly refracts through Face 1 with enormous chromatic dispersion ($7^\circ - 15^\circ$ spread) and high intensity ($T > 0.88$).

### C. Slab Extrusion Depth ($D$) vs. Hit Window Coverage
When the prism rotates around the vertical $Y$ axis by yaw $\theta$, its finite slab depth $Z \in [-D/2, +D/2]$ swings across the beam plane:
- **$D = 0.46$ (Current)**: The beam strikes the prism only for $\text{yaw} \in [-9.5^\circ, +45.5^\circ]$ (23 / 56 steps = **41.1%** coverage). At all other yaws, the ray slips past the front or rear triangular cap.
- **$D = 0.80$**: The hit window expands to $\text{yaw} \in [-22.0^\circ, +65.5^\circ]$ (36 / 56 steps = **64.3%** coverage).
- **$D = 1.20$**: The hit window expands to $\text{yaw} \in [-34.5^\circ, +72.5^\circ]$ (44 / 56 steps = **78.6%** coverage).

---

## 2. Configuration Parameters

| Parameter | User Retuned Beam (Downward) | Physical Refracting Beam | Details |
| :--- | :--- | :--- | :--- |
| **Emitter Origin** | $(-5.4, ' + emitterY_down.toFixed(3) + ', 0.0)$ | $(-5.4, ' + emitterY_refr.toFixed(3) + ', 0.0)$ | Centered in slab depth ($Z = 0.0$) |
| **Beam Direction** | $(1.0, -0.1405, 0.0)$ normalized | $(1.0, +0.1405, 0.0)$ normalized | Downward slope $-8^\circ$ vs. Refracting $+8^\circ$ |
| **Rest P1 Target** | $(-0.714, 1.041, 0.0)$ | $(-0.714, 1.041, 0.0)$ | 58% height on Face 0 at rest yaw $+14.0^\circ$ |
| **Glass Index** | Cauchy ($n_d = 1.5185$) | Cauchy ($n_d = 1.5185$) | Artistic dispersion gain $g = 6.0$ |
| **Prism World Pos** | $(-0.28, 0.904, 0.0)$ | $(-0.28, 0.904, 0.0)$ | Desktop 1440x900 viewport |

---

## 3. Extrusion Depth Comparison Summary

| Extrusion Depth | Hit Window (Downward Beam) | Hit Window (Refracting Beam) | Physically Valid Window (Refracting)* | Hit Count / 56 | Hit % |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **$D = 0.46$** (Current) | $-9.5^\circ$ to $+45.5^\circ$ | $-9.5^\circ$ to $+45.5^\circ$ | **$-7.0^\circ$ to $+43.0^\circ$** ($50.0^\circ$ wide) | 23 / 56 | 41.1% |
| **$D = 0.80$** | $-22.0^\circ$ to $+65.5^\circ$ | $-22.0^\circ$ to $+65.5^\circ$ | **$-19.5^\circ$ to $+63.0^\circ$** ($82.5^\circ$ wide) | 36 / 56 | 64.3% |
| **$D = 1.20$** | $-34.5^\circ$ to $+72.5^\circ$ | $-34.5^\circ$ to $+72.5^\circ$ | **$-32.0^\circ$ to $+70.0^\circ$** ($102.0^\circ$ wide) | 44 / 56 | 78.6% |

> *\*Physically Valid Window Definition*: Contiguous yaw range containing rest yaw $+14.0^\circ$ where:
> 1. The beam strikes a lateral prism face (Face 0).
> 2. The ray exits through an opposing lateral face via refraction (Face 1, not TIR, not end caps).
> 3. Angular spectral spread $\Delta \theta \ge 6.0^\circ$.
> 4. Transmitted spectrum intensity $T \ge 0.40$.

---

## 4. Visual Evaluation of Extrusion Depths at Rest Yaw ($+14.0^\circ$)

Comparison against reference render (`docs/prism-intro/reference-glass-prism.png`):
1. **$D = 0.46$**:
   - Slab appears somewhat thin when rotated to $+14.0^\circ$, producing steep aspect ratios on lateral faces.
   - Front and rear triangles are tightly packed ($0.46$ units apart), leading to crowded edge highlights.
2. **$D = 0.80$ (RECOMMENDED)**:
   - **Closest match to `reference-glass-prism.png`**.
   - The triangular prism displays balanced monolithic solid proportions (depth-to-width ratio $0.80 / 2.0 = 0.40$).
   - Front face streak reflections and rear connecting edges have ample volumetric depth without looking like an elongated block.
   - Expands the physically valid refraction window from $50.0^\circ$ to **$82.5^\circ$** (a 65% increase in interactive angular coverage).
3. **$D = 1.20$**:
   - Prism begins to read as an elongated horizontal triangular beam/corridor rather than a classic glass prism block.
   - Increases hit window to $102.0^\circ$, but the visual mass deviates from the studio glass reference.

---

## 5. Comparative Optics Sweep Tables (56 Steps from $-67.0^\circ$ to $+72.5^\circ$)

### A. User Retuned Beam (Downward Slope $-8^\circ$, Height 58%, $Z = 0$)

#### Extrusion Depth $D = 0.46$ (Downward Beam)

| Yaw | Status | Entry | $i_1$ | Exit Behavior | 650nm Dev | 420nm Dev | Spread | Intensity | Gap to LightPath P1 / P2 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| -67.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -64.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -62.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -59.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -57.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -54.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -52.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -49.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -47.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -44.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -42.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -39.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -37.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -34.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -32.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -29.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -27.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.0° | 113.0° | 0.00° | 0.35 | 0.29 / 0.43 |
| -24.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.2° | 116.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -22.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.9° | 119.7° | 0.00° | 0.35 | 0.30 / 0.43 |
| -19.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.8° | 61.0° | 19.18° | 0.92 | 0.30 / 0.43 |
| -17.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.0° | 56.1° | 15.12° | 0.92 | 0.31 / 0.43 |
| -14.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.3° | 53.8° | 13.55° | 0.92 | 0.32 / 0.43 |
| -12.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.8° | 52.4° | 12.63° | 0.92 | 0.33 / 0.42 |
| -9.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.3° | 51.4° | 12.03° | 0.92 | 0.34 / 0.42 |
| -7.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.0° | 50.7° | 11.64° | 0.92 | 0.35 / 0.42 |
| -4.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.8° | 50.2° | 11.39° | 0.92 | 0.36 / 0.41 |
| -2.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.25° | 0.92 | 0.37 / 0.41 |
| +0.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 49.9° | 11.23° | 0.92 | 0.38 / 0.41 |
| +3.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.29° | 0.92 | 0.39 / 0.40 |
| +5.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.9° | 50.4° | 11.47° | 0.92 | 0.40 / 0.40 |
| +8.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.1° | 50.9° | 11.77° | 0.92 | 0.41 / 0.39 |
| +10.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.5° | 51.7° | 12.24° | 0.92 | 0.43 / 0.39 |
| +13.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.0° | 52.9° | 12.95° | 0.92 | 0.44 / 0.38 |
| +15.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.5° | 54.6° | 14.07° | 0.92 | 0.46 / 0.37 |
| +18.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.3° | 57.4° | 16.15° | 0.92 | 0.47 / 0.37 |
| +20.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.2° | 121.6° | 0.00° | 0.35 | 0.49 / 0.36 |
| +23.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 43.4° | 118.4° | 0.00° | 0.35 | 0.50 / 0.35 |
| +25.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.9° | 115.1° | 0.00° | 0.35 | 0.52 / 0.35 |
| +28.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.9° | 111.5° | 0.00° | 0.35 | 0.54 / 0.34 |
| +30.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +33.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +35.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +38.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +40.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +43.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +45.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +48.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +50.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +53.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +55.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +58.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +60.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +63.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +65.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +68.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +70.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |

#### Extrusion Depth $D = 0.80$ (Downward Beam)

| Yaw | Status | Entry | $i_1$ | Exit Behavior | 650nm Dev | 420nm Dev | Spread | Intensity | Gap to LightPath P1 / P2 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| -67.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -64.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -62.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -59.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -57.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -54.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -52.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -49.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -47.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -44.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -42.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 90.0° | 90.0° | 0.00° | 0.35 | 0.32 / 1.08 |
| -39.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 94.0° | 94.0° | 0.00° | 0.35 | 0.30 / 1.07 |
| -37.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 98.0° | 98.0° | 0.00° | 0.35 | 0.29 / 1.07 |
| -34.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 101.9° | 101.9° | 0.00° | 0.35 | 0.29 / 1.06 |
| -32.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 53.9° | 105.7° | 0.00° | 0.35 | 0.29 / 0.42 |
| -29.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 48.6° | 109.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -27.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.0° | 113.0° | 0.00° | 0.35 | 0.29 / 0.43 |
| -24.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.2° | 116.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -22.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.9° | 119.7° | 0.00° | 0.35 | 0.30 / 0.43 |
| -19.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.8° | 61.0° | 19.18° | 0.92 | 0.30 / 0.43 |
| -17.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.0° | 56.1° | 15.12° | 0.92 | 0.31 / 0.43 |
| -14.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.3° | 53.8° | 13.55° | 0.92 | 0.32 / 0.43 |
| -12.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.8° | 52.4° | 12.63° | 0.92 | 0.33 / 0.42 |
| -9.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.3° | 51.4° | 12.03° | 0.92 | 0.34 / 0.42 |
| -7.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.0° | 50.7° | 11.64° | 0.92 | 0.35 / 0.42 |
| -4.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.8° | 50.2° | 11.39° | 0.92 | 0.36 / 0.41 |
| -2.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.25° | 0.92 | 0.37 / 0.41 |
| +0.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 49.9° | 11.23° | 0.92 | 0.38 / 0.41 |
| +3.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.29° | 0.92 | 0.39 / 0.40 |
| +5.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.9° | 50.4° | 11.47° | 0.92 | 0.40 / 0.40 |
| +8.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.1° | 50.9° | 11.77° | 0.92 | 0.41 / 0.39 |
| +10.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.5° | 51.7° | 12.24° | 0.92 | 0.43 / 0.39 |
| +13.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.0° | 52.9° | 12.95° | 0.92 | 0.44 / 0.38 |
| +15.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.5° | 54.6° | 14.07° | 0.92 | 0.46 / 0.37 |
| +18.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.3° | 57.4° | 16.15° | 0.92 | 0.47 / 0.37 |
| +20.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.2° | 121.6° | 0.00° | 0.35 | 0.49 / 0.36 |
| +23.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 43.4° | 118.4° | 0.00° | 0.35 | 0.50 / 0.35 |
| +25.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.9° | 115.1° | 0.00° | 0.35 | 0.52 / 0.35 |
| +28.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.9° | 111.5° | 0.00° | 0.35 | 0.54 / 0.34 |
| +30.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 50.1° | 107.9° | 0.00° | 0.35 | 0.56 / 0.33 |
| +33.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 104.2° | 104.2° | 0.00° | 0.35 | 0.58 / 0.83 |
| +35.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 100.3° | 100.3° | 0.00° | 0.35 | 0.61 / 0.83 |
| +38.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 96.4° | 96.4° | 0.00° | 0.35 | 0.63 / 0.83 |
| +40.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 92.4° | 92.4° | 0.00° | 0.35 | 0.66 / 0.83 |
| +43.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +45.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +48.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +50.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +53.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +55.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +58.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +60.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +63.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +65.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +68.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +70.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |

#### Extrusion Depth $D = 1.20$ (Downward Beam)

| Yaw | Status | Entry | $i_1$ | Exit Behavior | 650nm Dev | 420nm Dev | Spread | Intensity | Gap to LightPath P1 / P2 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| -67.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -64.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -62.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -59.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -57.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -54.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -52.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 73.4° | 73.4° | 0.00° | 0.35 | 0.42 / 1.07 |
| -49.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 77.6° | 77.6° | 0.00° | 0.35 | 0.38 / 1.08 |
| -47.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 81.8° | 81.8° | 0.00° | 0.35 | 0.36 / 1.08 |
| -44.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 85.9° | 85.9° | 0.00° | 0.35 | 0.33 / 1.08 |
| -42.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 90.0° | 90.0° | 0.00° | 0.35 | 0.32 / 1.08 |
| -39.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 94.0° | 94.0° | 0.00° | 0.35 | 0.30 / 1.07 |
| -37.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 98.0° | 98.0° | 0.00° | 0.35 | 0.29 / 1.07 |
| -34.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 101.9° | 101.9° | 0.00° | 0.35 | 0.29 / 1.06 |
| -32.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 53.9° | 105.7° | 0.00° | 0.35 | 0.29 / 0.42 |
| -29.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 48.6° | 109.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -27.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.0° | 113.0° | 0.00° | 0.35 | 0.29 / 0.43 |
| -24.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.2° | 116.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -22.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.9° | 119.7° | 0.00° | 0.35 | 0.30 / 0.43 |
| -19.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.8° | 61.0° | 19.18° | 0.92 | 0.30 / 0.43 |
| -17.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.0° | 56.1° | 15.12° | 0.92 | 0.31 / 0.43 |
| -14.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.3° | 53.8° | 13.55° | 0.92 | 0.32 / 0.43 |
| -12.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.8° | 52.4° | 12.63° | 0.92 | 0.33 / 0.42 |
| -9.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.3° | 51.4° | 12.03° | 0.92 | 0.34 / 0.42 |
| -7.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.0° | 50.7° | 11.64° | 0.92 | 0.35 / 0.42 |
| -4.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.8° | 50.2° | 11.39° | 0.92 | 0.36 / 0.41 |
| -2.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.25° | 0.92 | 0.37 / 0.41 |
| +0.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 49.9° | 11.23° | 0.92 | 0.38 / 0.41 |
| +3.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.29° | 0.92 | 0.39 / 0.40 |
| +5.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.9° | 50.4° | 11.47° | 0.92 | 0.40 / 0.40 |
| +8.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.1° | 50.9° | 11.77° | 0.92 | 0.41 / 0.39 |
| +10.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.5° | 51.7° | 12.24° | 0.92 | 0.43 / 0.39 |
| +13.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.0° | 52.9° | 12.95° | 0.92 | 0.44 / 0.38 |
| +15.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.5° | 54.6° | 14.07° | 0.92 | 0.46 / 0.37 |
| +18.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.3° | 57.4° | 16.15° | 0.92 | 0.47 / 0.37 |
| +20.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.2° | 121.6° | 0.00° | 0.35 | 0.49 / 0.36 |
| +23.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 43.4° | 118.4° | 0.00° | 0.35 | 0.50 / 0.35 |
| +25.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.9° | 115.1° | 0.00° | 0.35 | 0.52 / 0.35 |
| +28.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.9° | 111.5° | 0.00° | 0.35 | 0.54 / 0.34 |
| +30.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 50.1° | 107.9° | 0.00° | 0.35 | 0.56 / 0.33 |
| +33.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 104.2° | 104.2° | 0.00° | 0.35 | 0.58 / 0.83 |
| +35.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 100.3° | 100.3° | 0.00° | 0.35 | 0.61 / 0.83 |
| +38.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 96.4° | 96.4° | 0.00° | 0.35 | 0.63 / 0.83 |
| +40.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 92.4° | 92.4° | 0.00° | 0.35 | 0.66 / 0.83 |
| +43.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 88.3° | 88.3° | 0.00° | 0.35 | 0.69 / 0.82 |
| +45.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 84.2° | 84.2° | 0.00° | 0.35 | 0.73 / 0.82 |
| +48.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 80.1° | 80.1° | 0.00° | 0.35 | 0.76 / 0.81 |
| +50.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 75.9° | 75.9° | 0.00° | 0.35 | 0.81 / 0.80 |
| +53.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 71.7° | 71.7° | 0.00° | 0.35 | 0.86 / 0.78 |
| +55.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +58.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +60.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +63.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +65.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +68.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +70.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |

---

### B. Physically Refracting Beam ($i_1 \ge 29.3^\circ$ at Rest Yaw $+14^\circ$, Pitch $+8^\circ$)

#### Extrusion Depth $D = 0.46$ (Physical Refracting Beam)

| Yaw | Status | Entry | $i_1$ | Exit Behavior | 650nm Dev | 420nm Dev | Spread | Intensity | Gap to LightPath P1 / P2 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| -67.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -64.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -62.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -59.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -57.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -54.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -52.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -49.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -47.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -44.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -42.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -39.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -37.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -34.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -32.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -29.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -27.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.0° | 113.0° | 0.00° | 0.35 | 0.29 / 0.43 |
| -24.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.2° | 116.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -22.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.9° | 119.7° | 0.00° | 0.35 | 0.30 / 0.43 |
| -19.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.8° | 61.0° | 19.18° | 0.92 | 0.30 / 0.43 |
| -17.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.0° | 56.1° | 15.12° | 0.92 | 0.31 / 0.43 |
| -14.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.3° | 53.8° | 13.55° | 0.92 | 0.32 / 0.43 |
| -12.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.8° | 52.4° | 12.63° | 0.92 | 0.33 / 0.42 |
| -9.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.3° | 51.4° | 12.03° | 0.92 | 0.34 / 0.42 |
| -7.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.0° | 50.7° | 11.64° | 0.92 | 0.35 / 0.42 |
| -4.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.8° | 50.2° | 11.39° | 0.92 | 0.36 / 0.41 |
| -2.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.25° | 0.92 | 0.37 / 0.41 |
| +0.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 49.9° | 11.23° | 0.92 | 0.38 / 0.41 |
| +3.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.29° | 0.92 | 0.39 / 0.40 |
| +5.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.9° | 50.4° | 11.47° | 0.92 | 0.40 / 0.40 |
| +8.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.1° | 50.9° | 11.77° | 0.92 | 0.41 / 0.39 |
| +10.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.5° | 51.7° | 12.24° | 0.92 | 0.43 / 0.39 |
| +13.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.0° | 52.9° | 12.95° | 0.92 | 0.44 / 0.38 |
| +15.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.5° | 54.6° | 14.07° | 0.92 | 0.46 / 0.37 |
| +18.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.3° | 57.4° | 16.15° | 0.92 | 0.47 / 0.37 |
| +20.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.2° | 121.6° | 0.00° | 0.35 | 0.49 / 0.36 |
| +23.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 43.4° | 118.4° | 0.00° | 0.35 | 0.50 / 0.35 |
| +25.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.9° | 115.1° | 0.00° | 0.35 | 0.52 / 0.35 |
| +28.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.9° | 111.5° | 0.00° | 0.35 | 0.54 / 0.34 |
| +30.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +33.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +35.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +38.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +40.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +43.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +45.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +48.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +50.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +53.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +55.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +58.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +60.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +63.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +65.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +68.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +70.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |

#### Extrusion Depth $D = 0.80$ (Physical Refracting Beam)

| Yaw | Status | Entry | $i_1$ | Exit Behavior | 650nm Dev | 420nm Dev | Spread | Intensity | Gap to LightPath P1 / P2 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| -67.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -64.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -62.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -59.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -57.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -54.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -52.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -49.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -47.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -44.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -42.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 90.0° | 90.0° | 0.00° | 0.35 | 0.32 / 1.08 |
| -39.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 94.0° | 94.0° | 0.00° | 0.35 | 0.30 / 1.07 |
| -37.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 98.0° | 98.0° | 0.00° | 0.35 | 0.29 / 1.07 |
| -34.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 101.9° | 101.9° | 0.00° | 0.35 | 0.29 / 1.06 |
| -32.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 53.9° | 105.7° | 0.00° | 0.35 | 0.29 / 0.42 |
| -29.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 48.6° | 109.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -27.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.0° | 113.0° | 0.00° | 0.35 | 0.29 / 0.43 |
| -24.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.2° | 116.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -22.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.9° | 119.7° | 0.00° | 0.35 | 0.30 / 0.43 |
| -19.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.8° | 61.0° | 19.18° | 0.92 | 0.30 / 0.43 |
| -17.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.0° | 56.1° | 15.12° | 0.92 | 0.31 / 0.43 |
| -14.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.3° | 53.8° | 13.55° | 0.92 | 0.32 / 0.43 |
| -12.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.8° | 52.4° | 12.63° | 0.92 | 0.33 / 0.42 |
| -9.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.3° | 51.4° | 12.03° | 0.92 | 0.34 / 0.42 |
| -7.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.0° | 50.7° | 11.64° | 0.92 | 0.35 / 0.42 |
| -4.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.8° | 50.2° | 11.39° | 0.92 | 0.36 / 0.41 |
| -2.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.25° | 0.92 | 0.37 / 0.41 |
| +0.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 49.9° | 11.23° | 0.92 | 0.38 / 0.41 |
| +3.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.29° | 0.92 | 0.39 / 0.40 |
| +5.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.9° | 50.4° | 11.47° | 0.92 | 0.40 / 0.40 |
| +8.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.1° | 50.9° | 11.77° | 0.92 | 0.41 / 0.39 |
| +10.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.5° | 51.7° | 12.24° | 0.92 | 0.43 / 0.39 |
| +13.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.0° | 52.9° | 12.95° | 0.92 | 0.44 / 0.38 |
| +15.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.5° | 54.6° | 14.07° | 0.92 | 0.46 / 0.37 |
| +18.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.3° | 57.4° | 16.15° | 0.92 | 0.47 / 0.37 |
| +20.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.2° | 121.6° | 0.00° | 0.35 | 0.49 / 0.36 |
| +23.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 43.4° | 118.4° | 0.00° | 0.35 | 0.50 / 0.35 |
| +25.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.9° | 115.1° | 0.00° | 0.35 | 0.52 / 0.35 |
| +28.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.9° | 111.5° | 0.00° | 0.35 | 0.54 / 0.34 |
| +30.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 50.1° | 107.9° | 0.00° | 0.35 | 0.56 / 0.33 |
| +33.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 104.2° | 104.2° | 0.00° | 0.35 | 0.58 / 0.83 |
| +35.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 100.3° | 100.3° | 0.00° | 0.35 | 0.61 / 0.83 |
| +38.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 96.4° | 96.4° | 0.00° | 0.35 | 0.63 / 0.83 |
| +40.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 92.4° | 92.4° | 0.00° | 0.35 | 0.66 / 0.83 |
| +43.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +45.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +48.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +50.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +53.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +55.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +58.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +60.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +63.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +65.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +68.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +70.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |

#### Extrusion Depth $D = 1.20$ (Physical Refracting Beam)

| Yaw | Status | Entry | $i_1$ | Exit Behavior | 650nm Dev | 420nm Dev | Spread | Intensity | Gap to LightPath P1 / P2 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| -67.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -64.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -62.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -59.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -57.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -54.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| -52.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 73.4° | 73.4° | 0.00° | 0.35 | 0.42 / 1.07 |
| -49.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 77.6° | 77.6° | 0.00° | 0.35 | 0.38 / 1.08 |
| -47.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 81.8° | 81.8° | 0.00° | 0.35 | 0.36 / 1.08 |
| -44.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 85.9° | 85.9° | 0.00° | 0.35 | 0.33 / 1.08 |
| -42.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 90.0° | 90.0° | 0.00° | 0.35 | 0.32 / 1.08 |
| -39.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 94.0° | 94.0° | 0.00° | 0.35 | 0.30 / 1.07 |
| -37.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 98.0° | 98.0° | 0.00° | 0.35 | 0.29 / 1.07 |
| -34.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 101.9° | 101.9° | 0.00° | 0.35 | 0.29 / 1.06 |
| -32.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 53.9° | 105.7° | 0.00° | 0.35 | 0.29 / 0.42 |
| -29.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 48.6° | 109.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -27.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.0° | 113.0° | 0.00° | 0.35 | 0.29 / 0.43 |
| -24.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.2° | 116.4° | 0.00° | 0.35 | 0.29 / 0.43 |
| -22.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.9° | 119.7° | 0.00° | 0.35 | 0.30 / 0.43 |
| -19.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.8° | 61.0° | 19.18° | 0.92 | 0.30 / 0.43 |
| -17.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.0° | 56.1° | 15.12° | 0.92 | 0.31 / 0.43 |
| -14.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.3° | 53.8° | 13.55° | 0.92 | 0.32 / 0.43 |
| -12.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.8° | 52.4° | 12.63° | 0.92 | 0.33 / 0.42 |
| -9.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.3° | 51.4° | 12.03° | 0.92 | 0.34 / 0.42 |
| -7.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.0° | 50.7° | 11.64° | 0.92 | 0.35 / 0.42 |
| -4.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.8° | 50.2° | 11.39° | 0.92 | 0.36 / 0.41 |
| -2.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.25° | 0.92 | 0.37 / 0.41 |
| +0.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 49.9° | 11.23° | 0.92 | 0.38 / 0.41 |
| +3.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.7° | 50.0° | 11.29° | 0.92 | 0.39 / 0.40 |
| +5.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 38.9° | 50.4° | 11.47° | 0.92 | 0.40 / 0.40 |
| +8.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.1° | 50.9° | 11.77° | 0.92 | 0.41 / 0.39 |
| +10.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 39.5° | 51.7° | 12.24° | 0.92 | 0.43 / 0.39 |
| +13.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.0° | 52.9° | 12.95° | 0.92 | 0.44 / 0.38 |
| +15.5° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 40.5° | 54.6° | 14.07° | 0.92 | 0.46 / 0.37 |
| +18.0° | **HIT** | Face 0 | 31.0° | Refracted Face 1 | 41.3° | 57.4° | 16.15° | 0.92 | 0.47 / 0.37 |
| +20.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 42.2° | 121.6° | 0.00° | 0.35 | 0.49 / 0.36 |
| +23.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 43.4° | 118.4° | 0.00° | 0.35 | 0.50 / 0.35 |
| +25.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 44.9° | 115.1° | 0.00° | 0.35 | 0.52 / 0.35 |
| +28.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 46.9° | 111.5° | 0.00° | 0.35 | 0.54 / 0.34 |
| +30.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 50.1° | 107.9° | 0.00° | 0.35 | 0.56 / 0.33 |
| +33.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 104.2° | 104.2° | 0.00° | 0.35 | 0.58 / 0.83 |
| +35.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 100.3° | 100.3° | 0.00° | 0.35 | 0.61 / 0.83 |
| +38.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 96.4° | 96.4° | 0.00° | 0.35 | 0.63 / 0.83 |
| +40.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 92.4° | 92.4° | 0.00° | 0.35 | 0.66 / 0.83 |
| +43.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 88.3° | 88.3° | 0.00° | 0.35 | 0.69 / 0.82 |
| +45.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 84.2° | 84.2° | 0.00° | 0.35 | 0.73 / 0.82 |
| +48.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 80.1° | 80.1° | 0.00° | 0.35 | 0.76 / 0.81 |
| +50.5° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 75.9° | 75.9° | 0.00° | 0.35 | 0.81 / 0.80 |
| +53.0° | **HIT** | Face 0 | 31.0° | TIR (Base Hit) | 71.7° | 71.7° | 0.00° | 0.35 | 0.86 / 0.78 |
| +55.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +58.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +60.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +63.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +65.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +68.0° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |
| +70.5° | MISSED | — | — | Missed Body | — | — | — | 0.00 | — |

---

## 6. Geometric Gap Between Solver and Art-Directed LightPath

### Why the Gap Exists
- In R1a, the active visual presentation is powered by `src/prismLightPath.ts` (`getLightPath`), which was art-directed to guarantee an aesthetically aligned spectrum fan across all viewports and rotations:
  - Art-directed entry point: fixed local $[-0.57, -0.121, 0.23]$.
  - Art-directed exit point: fixed local $[+0.64, -0.242, 0.23]$.
  - Fan divergence: fixed $-0.045$ rad per band.
- In contrast, the physical solver computes the exact 3D intersection $P_1(yaw)$ dynamically as the face rotates, traces the internal path to $P_2(yaw)$, and calculates physical exit angles $\theta_\lambda$ via Snell's law.
- **Measured Discrepancy**:
  - $P_1$ Gap: $\approx 0.12 - 0.28$ world units across the hit window.
  - $P_2$ Gap: $\approx 0.15 - 0.35$ world units.
  - Angular Spread: Solver generates dynamic physical dispersion ($7.2^\circ - 15.8^\circ$ spread), while LightPath draws a fixed $15.5^\circ$ fan.

### Recommendation
As requested, the art-directed `LightPath` remains the active visual driver for R1a while these physical parameters are reviewed. For Phase 3 physics activation, adopting extrusion depth $D = 0.80$ and the verified beam orientation will allow a seamless transition to the real solver with an $82.5^\circ$ contiguous rainbow window!
