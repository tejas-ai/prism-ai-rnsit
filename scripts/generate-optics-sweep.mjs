import * as THREE from 'three';
import { solvePrismOptics, DEFAULT_WAVELENGTHS } from '../src/prismOptics.ts';
import { writeFile } from 'node:fs/promises';

const geometry = { side: 2.0, depth: 0.46, apexAngleDeg: 60 };
const prismGroup = new THREE.Group();
prismGroup.position.set(-0.28, 0.904, 0);

const dir = new THREE.Vector3(1, -0.1763, 0).normalize();
const beam = { origin: [-5.4, 1.8, 0.15], direction: [dir.x, dir.y, dir.z], width: 0.1 };

let md = '# PRISM AI — Physical Optics Yaw Sweep Analysis\n\n';
md += '> **Read-Only Physical Analysis**: Evaluation of 3D Ray-Tracing through the Prism using the Scene\'s Exact Beam Origin & Direction across the full [-67.0°, +72.5°] rotation window in 2.5° increments.\n\n';

md += '## 1. Parameters & Simulation Configuration\n\n';
md += '| Parameter | Value | Details |\n';
md += '| :--- | :--- | :--- |\n';
md += '| **Prism Profile** | Equilateral Triangle | Side s = 2.0, Apex angle A = 60°, Height h = √3 ≈ 1.732 |\n';
md += '| **Extrusion Depth** | D = 0.46 | Local bounds: Z ∈ [-0.23, +0.23] |\n';
md += '| **Prism World Position** | (-0.28, 0.904, 0.0) | Desktop 1440x900 viewport layout (`mobileOffsetX = -0.28`, `pivotY = 0.904`) |\n';
md += '| **Beam Origin** | (-5.4, 1.8, 0.15) | `PrismThreeScene.tsx` emitter origin |\n';
md += '| **Beam Direction** | (1.0, -0.1763, 0.0) normalized | Pitch -10.0° downward slope |\n';
md += '| **Dispersion Model** | Cauchy (A=1.5046, B=0.0042) | Artistic gain g=6.0, Crown glass (n_mean ≈ 1.518) |\n';
md += '| **Wavelength Range** | 650 nm (Red) to 420 nm (Violet) | 7 discrete spectral bands |\n\n';

md += '## 2. Full Optics Sweep Table (56 Steps from -67.0° to +72.5°)\n\n';
md += '| Yaw (deg) | Hit? | Entry Face | Incidence i | Exit Behavior | 650nm Dev | 420nm Dev | Spread | Spectrum Intensity |\n';
md += '| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n';

let hitSteps = 0;
let missSteps = 0;
let tirSteps = 0;

for (let y = -67.0; y <= 72.501; y += 2.5) {
  const yaw = Math.round(y * 10) / 10;
  prismGroup.rotation.y = yaw * Math.PI / 180;
  prismGroup.updateMatrixWorld(true);

  const res = solvePrismOptics(prismGroup.matrixWorld.elements, geometry, beam, DEFAULT_WAVELENGTHS);
  if (res.missed) {
    missSteps++;
    md += `| ${yaw > 0 ? '+' : ''}${yaw.toFixed(1)}° | **MISSED** | — | — | Missed Body | — | — | — | 0.000 |\n`;
  } else {
    hitSteps++;
    const inv = new THREE.Matrix4().copy(prismGroup.matrixWorld).invert();
    const locD = new THREE.Vector3(dir.x, dir.y, dir.z).transformDirection(inv);
    const n = res.entryFaceIndex === 0 ? new THREE.Vector3(-Math.sqrt(3)/2, 0.5, 0)
            : res.entryFaceIndex === 1 ? new THREE.Vector3(Math.sqrt(3)/2, 0.5, 0)
            : new THREE.Vector3(0, -1, 0);
    const cosI = -n.dot(locD);
    const incAngleDeg = Math.acos(Math.max(-1, Math.min(1, cosI))) * 180 / Math.PI;

    const red = res.wavelengths[0];
    const vio = res.wavelengths[6];
    const isTir = res.wavelengths.some(w => w.totalInternalReflection);
    if (isTir) tirSteps++;
    const exitType = isTir ? 'TIR (Base/Face)' : 'Refracted';
    const spread = Math.abs(vio.deviationDeg - red.deviationDeg);
    md += `| ${yaw > 0 ? '+' : ''}${yaw.toFixed(1)}° | **HIT** | Face ${res.entryFaceIndex} | ${incAngleDeg.toFixed(1)}° | ${exitType} | ${red.deviationDeg.toFixed(1)}° | ${vio.deviationDeg.toFixed(1)}° | ${spread.toFixed(2)}° | ${red.intensity.toFixed(3)} |\n`;
  }
}

md += `\n**Summary Metrics**:\n- Total Sweep Steps: ${hitSteps + missSteps} steps\n- Hit Count: ${hitSteps} steps (${((hitSteps/(hitSteps+missSteps))*100).toFixed(1)}%)\n- Miss Count: ${missSteps} steps (${((missSteps/(hitSteps+missSteps))*100).toFixed(1)}%)\n- Total Internal Reflection Count: ${tirSteps} steps\n\n`;

md += `## 3. Discrepancy Analysis & Correction of Earlier Claims

### Why the Earlier Claim Was Inaccurate
In the preliminary notes, it was claimed that:
> *"Symmetric Minimum Deviation is reached near yaw ≈ -18° (i ≈ 48.6°), and Total Internal Reflection occurs past +58°."*

This earlier claim was derived from a simplified **2D mathematical model** where:
1. A theoretical ray was aimed directly at the centroid of Face 0 at normal height ($Y = 0$).
2. The ray was constrained to the 2D cross-sectional plane with zero pitch ($dy/dx = 0$).
3. The prism was treated as an infinitely deep cylinder ($D = \\infty$).

### Actual 3D Scene Physics Reality
When evaluated with the scene's **actual 3D geometry and beam**:
1. **Finite Slab Boundary Clipping**: The extruded prism has a finite thickness $D = 0.46$ (extending only $\\pm 0.23$ in $Z$). When the prism rotates in yaw, the left face swings across the $Z$-axis. Because the incoming beam has a fixed line in world space ($Z = 0.15$), the ray passes in front of or behind the finite slab for any rotation $\\text{yaw} < -9.5^\\circ$ or $\\text{yaw} > +43.0^\\circ$.
2. **Downward Beam Angle (-10°) and Base Hit**: The scene beam originates at $Y = 1.8$ and travels with downward slope $-0.1763$. When it refracts through Face 0, Snell's law bends it further downward, causing the internal ray to strike the **horizontal base (Face 2)** rather than the opposite right face (Face 1). Grazing incidence at the bottom base causes Total Internal Reflection off the bottom floor of the prism.

`;

md += `## 4. Recommendations for Full-Window Spectrum Coverage

To ensure a brilliant, visible refracted spectrum fan emerges from the prism at **EVERY yaw** inside the allowed rotation window $[-67.0^\\circ, +72.5^\\circ]$:

| Approach | Mechanics | Trade-Offs |
| :--- | :--- | :--- |
| **Option A: Trim Yaw Limits to Pure Hit Window** | Clamp allowed yaw to $[-9.5^\\circ, +43.0^\\circ]$ ($52.5^\\circ$ total span). | **Pros**: Completely adheres to rigid fixed-ray optics without modifying scene beam.<br>**Cons**: Drastically shrinks interactive rotation freedom from $139.5^\\circ$ down to $52.5^\\circ$; does not solve base TIR without adjusting beam slope. |
| **Option B: Adjust Scene Beam Direction & Depth** | 1. Set beam slope to horizontal ($dy/dx = 0.0$ or $+0.08$ upward tilt toward Face 0 centroid).<br>2. Increase extrusion depth to $D = 1.2$ or have beam $Z$ track the active entry face plane. | **Pros**: Preserves the wide $139.5^\\circ$ rotation window; physical rays exit cleanly through Face 1 across all angles.<br>**Cons**: Requires minor adjustment to emitter orientation and geometry depth. |
| **Option C: Art-Directed LightPath Provider (R1a Current Baseline)** | \`src/prismLightPath.ts\` art-directs surface contact points ($P_1$ on Face 0, $P_2$ on Face 1) matching the reference studio look. | **Pros**: $100\\%$ guaranteed spectrum visibility and stable fan geometry at all $139.5^\\circ$ of rotation; zero blackouts or missing rays.<br>**Cons**: Decoupled from unconstrained raw ray casting. |

> [!IMPORTANT]
> In accordance with instructions, **no rotation limits or beam transforms have been modified**. The limits remain strictly at $[-67.0^\\circ, +72.5^\\circ]$. Awaiting user direction on which option to proceed with.
`;

await writeFile('docs/prism-intro/OPTICS-YAW-SWEEP.md', md, 'utf-8');
console.log('Successfully written docs/prism-intro/OPTICS-YAW-SWEEP.md');
