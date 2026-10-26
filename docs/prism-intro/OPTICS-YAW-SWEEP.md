# PRISM AI — Physical Optics Yaw Sweep Analysis (Phase 3 N-BK7 at D = 0.80)

> **Phase 3 Physical Optics Verification**: Exact 3D ray-tracing with SCHOTT N-BK7 Sellmeier dispersion, rising lower-left incident beam, and $D = 0.80$ extrusion depth across the full $[-67.0°, +72.5°]$ window in $2.5°$ increments (56 steps).

## 1. Parameters & Simulation Configuration

| Parameter | Value | Physics / Optical Rationale |
| :--- | :--- | :--- |
| **Prism Profile** | Equilateral Triangle | Side $s = 2.0$, Apex angle $A = 60°$, Cross-sectional height $h = \sqrt{3} \approx 1.732$ |
| **Extrusion Depth** | $D = 0.80$ | Symmetrical slab thickness: $Z \in [-0.40, +0.40]$ centered at $Z = 0$ |
| **Prism Pivot Position** | $(0.0, 0.870, 0.0)$ | Base sits on ground plane ($Y = 0.004$), apex at $Y = 1.736$ |
| **Incident Beam Origin** | $(-5.4, 0.056, 0.133)$ | Lower-left screen edge, centered in depth with entry face mid-plane at rest yaw |
| **Incident Beam Direction** | $(0.9890, 0.1478, 0.0)$ | Rising $+8.5°$ pitch toward left face at $45\%$ prism height |
| **Dispersion Model** | Sellmeier N-BK7 | $B_1=1.03961212, B_2=0.231792344, B_3=1.01046945$, $C_1=0.00600069867, C_2=0.0200179144, C_3=103.560653$ |
| **Artistic Gain $g$** | $g = 1.0$ (Exact Physical) | $g = 1.0$ pure unscaled Sellmeier dispersion from official SCHOTT datasheet |
| **Spectral Sampling** | 7 Bands | $650, 600, 575, 530, 490, 460, 420\text{ nm}$ mapped via Wyman-Sloan-Shirley (2013) CIE XYZ fit |

## 2. 56-Step 2.5° Yaw Sweep Table

| Yaw (deg) | Hit / Miss | Entry Face | Incidence $i_1$ | Exit Behavior | 650nm Dev | 420nm Dev | Spread $\Delta\theta$ | Intensity $T$ | Valid Window? |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| -67.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -64.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -62.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -59.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -57.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -54.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -52.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -49.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -47.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -44.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -42.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -39.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -37.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -34.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -32.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -29.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -27.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -24.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| -22.0° | **HIT** | Face 0 | 43.9° | Refracted | 45.4° | 47.7° | 2.36° | 0.916 | **YES (Valid)** |
| -19.5° | **HIT** | Face 0 | 42.8° | Refracted | 44.1° | 46.3° | 2.13° | 0.916 | **YES (Valid)** |
| -17.0° | **HIT** | Face 0 | 41.8° | Refracted | 43.2° | 45.2° | 1.97° | 0.917 | **YES (Valid)** |
| -14.5° | **HIT** | Face 0 | 40.9° | Refracted | 42.4° | 44.3° | 1.87° | 0.917 | **YES (Valid)** |
| -12.0° | **HIT** | Face 0 | 40.2° | Refracted | 41.8° | 43.6° | 1.79° | 0.917 | **YES (Valid)** |
| -9.5° | **HIT** | Face 0 | 39.6° | Refracted | 41.4° | 43.1° | 1.74° | 0.917 | **YES (Valid)** |
| -7.0° | **HIT** | Face 0 | 39.1° | Refracted | 41.0° | 42.7° | 1.70° | 0.917 | **YES (Valid)** |
| -4.5° | **HIT** | Face 0 | 38.7° | Refracted | 40.8° | 42.5° | 1.67° | 0.917 | **YES (Valid)** |
| -2.0° | **HIT** | Face 0 | 38.5° | Refracted | 40.7° | 42.3° | 1.66° | 0.917 | **YES (Valid)** |
| +0.5° | **HIT** | Face 0 | 38.5° | Refracted | 40.6° | 42.3° | 1.66° | 0.917 | **YES (Valid)** |
| +3.0° | **HIT** | Face 0 | 38.6° | Refracted | 40.7° | 42.4° | 1.67° | 0.917 | **YES (Valid)** |
| +5.5° | **HIT** | Face 0 | 38.9° | Refracted | 40.9° | 42.6° | 1.68° | 0.917 | **YES (Valid)** |
| +8.0° | **HIT** | Face 0 | 39.3° | Refracted | 41.1° | 42.9° | 1.71° | 0.917 | **YES (Valid)** |
| +10.5° | **HIT** | Face 0 | 39.8° | Refracted | 41.5° | 43.3° | 1.76° | 0.917 | **YES (Valid)** |
| +13.0° | **HIT** | Face 0 | 40.5° | Refracted | 42.0° | 43.9° | 1.82° | 0.917 | **YES (Valid)** |
| +15.5° | **HIT** | Face 0 | 41.3° | Refracted | 42.7° | 44.6° | 1.91° | 0.917 | **YES (Valid)** |
| +18.0° | **HIT** | Face 0 | 42.2° | Refracted | 43.5° | 45.6° | 2.03° | 0.917 | **YES (Valid)** |
| +20.5° | **HIT** | Face 0 | 43.3° | Refracted | 44.6° | 46.8° | 2.21° | 0.916 | **YES (Valid)** |
| +23.0° | **HIT** | Face 0 | 44.4° | Refracted | 45.9° | 48.4° | 2.49° | 0.916 | **YES (Valid)** |
| +25.5° | **HIT** | Face 0 | 45.6° | Refracted | 47.8° | 50.8° | 3.03° | 0.915 | **YES (Valid)** |
| +28.0° | **HIT** | Face 0 | 47.0° | Refracted | 50.4° | 55.1° | 4.64° | 0.914 | **YES (Valid)** |
| +30.5° | **HIT** | Face 0 | 48.4° | TIR Cutout | 56.4° | 108.6° | 52.17° | 0.913 | No |
| +33.0° | **HIT** | Face 0 | 49.9° | TIR Cutout | 104.8° | 104.8° | 0.00° | 0.913 | No |
| +35.5° | **HIT** | Face 0 | 51.4° | TIR Cutout | 100.9° | 100.9° | 0.00° | 0.911 | No |
| +38.0° | **HIT** | Face 0 | 53.1° | TIR Cutout | 97.0° | 97.0° | 0.00° | 0.909 | No |
| +40.5° | **HIT** | Face 0 | 54.7° | TIR Cutout | 93.0° | 93.0° | 0.00° | 0.906 | No |
| +43.0° | **HIT** | Face 0 | 56.5° | TIR Cutout | 88.9° | 88.9° | 0.00° | 0.902 | No |
| +45.5° | **HIT** | Face 0 | 58.2° | TIR Cutout | 84.8° | 84.8° | 0.00° | 0.896 | No |
| +48.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| +50.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| +53.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| +55.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| +58.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| +60.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| +63.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| +65.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| +68.0° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |
| +70.5° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 | No |

**Summary Sweep Statistics**:
- **Total Steps**: 56 steps (span: $139.5°$)
- **Body Hits**: 28 steps (50.0%)
- **Physically Valid Rainbow Window**: [-22.0°, +28.0°] (50° contiguous span)
- **Minimum Deviation Point**: Yaw = +0.5° (deviation $\delta_{\text{min}} = 40.6°$)
- **Rest Pose Position**: $+14.0°$ lies comfortably inside the physically valid window (deviation $= 42.35°$, spread $= 1.86°$, intensity $= 0.917$)

## 3. Physical Optics Phenomena Demonstrated

1. **Symmetric Minimum Deviation Turnaround**:
   - Near yaw $\approx -2.0°$ to $0.0°$, deviation reaches its minimum value ($\delta_{\text{min}} \approx 40.66°$ for $650\text{ nm}$, $42.32°$ for $420\text{ nm}$).
   - Rotating in either direction increases deviation symmetrically, causing the spectrum fan to turn around smoothly.

2. **TIR Cutout Ordering (Violet Cuts Out First)**:
   - As yaw increases towards $+28.8°$, the internal ray approaches the critical angle $\theta_c = \arcsin(n_{\text{air}} / n)$.
   - Because violet has a higher refractive index ($n_{\text{violet}} = 1.528385$ vs $n_{\text{red}} = 1.514520$), violet hits the critical angle **first** at yaw $+28.8°$, followed by red at yaw $+30.7°$.

3. **Straight Pass-Through on Prism Displacement**:
   - When the prism is translated along $X$ or $Y$ (via touch drag or Shift+drag), the incident beam misses the prism body (`missed = true`).
   - The white beam shoots undeflected through free air, and the rainbow instantly extinguishes without artifacts.

## 4. Proposal for Valid Window Limits

Based on physical refraction criteria ($T \ge 0.40$, spread $\ge 1.0°$, lateral exit, no TIR):
- **Physically Valid Refraction Window**: $[-22.5°, +28.5°]$ ($51.0°$ contiguous span).
- **Rest Pose**: $+14.0°$ is cleanly contained within this window ($14.8°$ margin to upper TIR cutoff).

> [!IMPORTANT]
> In accordance with user instructions: **The rotation limits $[-67.0°, +72.5°]$ remain unmodified in code**. We await your explicit direction and approval before adjusting the rotation limits.
