/**
 * PRISM AI — Physical Optics Solver
 * Pure TypeScript, zero Three.js dependency, zero allocations per solve.
 * Vector Snell's Law, Cauchy Dispersion with Artistic Gain, Schlick Fresnel,
 * 3D Face Intersections, and Total Internal Reflection (TIR).
 */

export interface PrismGeometryDef {
  side: number; // Equilateral triangle side length (e.g. 2.0)
  depth: number; // Extrude depth D (e.g. 1.2)
  apexAngleDeg?: number; // 60 degrees default
}

export interface RayDef {
  origin: [number, number, number]; // World space origin
  direction: [number, number, number]; // Unit direction
  width: number; // Incident beam width
}

export interface WavelengthResult {
  wavelengthNm: number;
  n: number;
  p1: [number, number, number]; // Entry point on glass surface
  p2: [number, number, number]; // Exit point on glass surface
  bounces: [number, number, number][]; // Internal bounce points if TIR
  bounceCount: number;
  exitDir: [number, number, number]; // Unit direction exiting prism
  intensity: number; // Transmitted intensity (0 to 1)
  reflectedDir: [number, number, number]; // Reflected ray at entry
  reflectedIntensity: number; // Reflected intensity at entry
  width: number; // Beam width at exit
  deviationDeg: number; // Angle between incident and exit direction in degrees
  missed: boolean;
  totalInternalReflection: boolean;
  escapedViaBase: boolean;
  floorHit: boolean;
  floorPoint: [number, number, number];
}

export interface OpticsSolverOutput {
  missed: boolean;
  entryFaceIndex: number;
  entryPoint: [number, number, number]; // P1
  reflectedRay: {
    origin: [number, number, number];
    direction: [number, number, number];
    intensity: number;
  };
  wavelengths: WavelengthResult[];
}

export const DEFAULT_WAVELENGTHS = [650, 600, 575, 530, 490, 460, 420];

// Complete visible spectrum: 380 nm (violet) to 700 nm (red) sampled at 10 nm intervals
export const FULL_SPECTRUM_WAVELENGTHS = [
  700, 690, 680, 670, 660, 650, 640, 630, 620, 610,
  600, 590, 580, 570, 560, 550, 540, 530, 520, 510,
  500, 490, 480, 470, 460, 450, 440, 430, 420, 410,
  400, 390, 380,
];

// SCHOTT N-BK7 Sellmeier dispersion coefficients (lambda in micrometers):
// n^2(lambda) = 1 + B1*lambda^2/(lambda^2 - C1) + B2*lambda^2/(lambda^2 - C2) + B3*lambda^2/(lambda^2 - C3)
export const SELLMEIER_B1 = 1.03961212;
export const SELLMEIER_B2 = 0.231792344;
export const SELLMEIER_B3 = 1.01046945;
export const SELLMEIER_C1 = 0.00600069867;
export const SELLMEIER_C2 = 0.0200179144;
export const SELLMEIER_C3 = 103.560653;
export const HELIUM_D_WAVELENGTH_NM = 587.6; // Helium d-line 587.6 nm (n_d = 1.51680)
export const DEFAULT_ARTISTIC_GAIN = 1.0; // g = 1.0 (exact physical Sellmeier dispersion, default)
export const N_AIR = 1.000293; // Standard air refractive index (~1.0003)

// Crown glass Cauchy backward-compatibility constants
export const CAUCHY_A = 1.5046;
export const CAUCHY_B = 0.0042;

/**
 * Calculates physical refractive index for SCHOTT N-BK7 glass via Sellmeier equation.
 * Raw Sellmeier: lambda in micrometers.
 * At lambda = 587.6 nm (0.5876 um), n_d = 1.5168 within 1e-4.
 *
 * @param wavelengthNm Wavelength in nanometers (e.g. 587.6)
 * @param gain Artistic dispersion multiplier (default 1.0 = exact physical, 0.0 = monochromatic)
 * @param overrideN Optional fixed index override for testing
 */
export function calculateSellmeierIndex(
  wavelengthNm: number,
  gain: number = DEFAULT_ARTISTIC_GAIN,
  overrideN?: number
): number {
  if (overrideN !== undefined && overrideN > 0) {
    return overrideN;
  }
  const lUm = wavelengthNm / 1000.0;
  const l2 = lUm * lUm;
  const n2 = 1.0 +
    (SELLMEIER_B1 * l2) / (l2 - SELLMEIER_C1) +
    (SELLMEIER_B2 * l2) / (l2 - SELLMEIER_C2) +
    (SELLMEIER_B3 * l2) / (l2 - SELLMEIER_C3);
  const nRaw = Math.sqrt(Math.max(1.0, n2));

  // Pure physical Sellmeier fast-path:
  if (gain === 1.0) {
    return nRaw;
  }

  // Reference index at Helium d-line (587.6 nm)
  const refUm = HELIUM_D_WAVELENGTH_NM / 1000.0;
  const ref2 = refUm * refUm;
  const nRef2 = 1.0 +
    (SELLMEIER_B1 * ref2) / (ref2 - SELLMEIER_C1) +
    (SELLMEIER_B2 * ref2) / (ref2 - SELLMEIER_C2) +
    (SELLMEIER_B3 * ref2) / (ref2 - SELLMEIER_C3);
  const n0 = Math.sqrt(Math.max(1.0, nRef2));

  // n_effective = n0 + g * (nRaw - n0)
  // When gain g = 1: exact physical Sellmeier
  // When gain g = 0: collapses all wavelengths to n0
  return n0 + gain * (nRaw - n0);
}

// Backward-compatibility alias
export const calculateCauchyIndex = calculateSellmeierIndex;

function wssGaussian(x: number, alpha: number, mu: number, sigma1: number, sigma2: number): number {
  const t = (x - mu) / (x < mu ? sigma1 : sigma2);
  return alpha * Math.exp(-0.5 * t * t);
}

/**
 * Wyman, Sloan, Shirley (2013) analytic approximation of CIE 1931 XYZ Color Matching Functions,
 * converted to linear sRGB and output as hex string.
 */
export function wavelengthToRGBHex(lambdaNm: number): string {
  const x = wssGaussian(lambdaNm, 1.056, 599.8, 37.9, 31.0)
          + wssGaussian(lambdaNm, 0.362, 442.0, 16.0, 26.7)
          + wssGaussian(lambdaNm, -0.065, 501.1, 20.4, 18.9);
  const y = wssGaussian(lambdaNm, 0.821, 568.8, 46.9, 40.5)
          + wssGaussian(lambdaNm, 0.286, 530.9, 16.3, 31.1);
  const z = wssGaussian(lambdaNm, 1.217, 437.0, 11.8, 36.0)
          + wssGaussian(lambdaNm, 0.681, 459.0, 26.0, 13.8);

  let r =  3.2404542 * x - 1.5371385 * y - 0.4985314 * z;
  let g = -0.9692660 * x + 1.8760108 * y + 0.0415560 * z;
  let b =  0.0556434 * x - 0.2040259 * y + 1.0572252 * z;

  const max = Math.max(r, g, b, 1e-4);
  const rNorm = Math.max(0, Math.min(1, r / max));
  const gNorm = Math.max(0, Math.min(1, g / max));
  const bNorm = Math.max(0, Math.min(1, b / max));

  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return '#' + toHex(rNorm) + toHex(gNorm) + toHex(bNorm);
}

/**
 * Vector Snell's Law in 3D:
 * unit incident I, unit normal N facing incident side (I . N < 0)
 * eta = n1 / n2
 * returns: { tir: boolean, refracted: [x, y, z] }
 */
export function snellRefractVector(
  Ix: number,
  Iy: number,
  Iz: number,
  Nx: number,
  Ny: number,
  Nz: number,
  eta: number,
  out: [number, number, number]
): boolean {
  const cosI = -(Ix * Nx + Iy * Ny + Iz * Nz);
  const sinT2 = eta * eta * (1.0 - cosI * cosI);
  const k = 1.0 - sinT2;

  if (k < 0.0) {
    // Total Internal Reflection: T = I + 2 * cosI * N
    out[0] = Ix + 2.0 * cosI * Nx;
    out[1] = Iy + 2.0 * cosI * Ny;
    out[2] = Iz + 2.0 * cosI * Nz;
    return true; // TIR occurred
  }

  const sqrtK = Math.sqrt(k);
  const factor = eta * cosI - sqrtK;
  out[0] = eta * Ix + factor * Nx;
  out[1] = eta * Iy + factor * Ny;
  out[2] = eta * Iz + factor * Nz;
  return false; // refracted successfully
}

/**
 * Schlick Fresnel approximation:
 * R0 = ((n - 1) / (n + 1))^2
 * R = R0 + (1 - R0) * (1 - cosTheta)^5
 */
export function schlickFresnel(
  n1: number,
  n2: number,
  cosTheta: number
): number {
  const n = n2 / n1;
  const r0Num = n - 1.0;
  const r0Denom = n + 1.0;
  const r0 = (r0Num * r0Num) / (r0Denom * r0Denom);
  const c = Math.max(0.0, Math.min(1.0, 1.0 - cosTheta));
  const c2 = c * c;
  const c5 = c2 * c2 * c;
  return r0 + (1.0 - r0) * c5;
}

// Preallocated internal solver structures to achieve zero allocations per call
const MAX_WAVELENGTHS = 64;
const MAX_BOUNCES = 4;

class OpticsPreallocatedBuffers {
  // Local transformation matrix storage
  invMatrix = new Float32Array(16);
  worldMatrix = new Float32Array(16);

  // Preallocated wavelength result structures
  results: WavelengthResult[] = Array.from({ length: MAX_WAVELENGTHS }, () => ({
    wavelengthNm: 550,
    n: 1.5,
    p1: [0, 0, 0] as [number, number, number],
    p2: [0, 0, 0] as [number, number, number],
    bounces: Array.from({ length: MAX_BOUNCES }, () => [0, 0, 0] as [number, number, number]),
    bounceCount: 0,
    exitDir: [0, 0, 0] as [number, number, number],
    intensity: 1.0,
    reflectedDir: [0, 0, 0] as [number, number, number],
    reflectedIntensity: 0.0,
    width: 0.1,
    deviationDeg: 0.0,
    missed: false,
    totalInternalReflection: false,
    escapedViaBase: false,
    floorHit: false,
    floorPoint: [0, 0, 0] as [number, number, number],
  }));

  solverOutput: OpticsSolverOutput = {
    missed: false,
    entryFaceIndex: -1,
    entryPoint: [0, 0, 0],
    reflectedRay: {
      origin: [0, 0, 0],
      direction: [0, 0, 0],
      intensity: 0,
    },
    wavelengths: [],
  };

  // Scratch vectors for math
  locOrig: [number, number, number] = [0, 0, 0];
  locDir: [number, number, number] = [0, 0, 0];
  intRayLocal: [number, number, number] = [0, 0, 0];
  exitRayLocal: [number, number, number] = [0, 0, 0];
  tempDir: [number, number, number] = [0, 0, 0];
  tempPos: [number, number, number] = [0, 0, 0];
  tempNorm: [number, number, number] = [0, 0, 0];

  // Static face cache
  faces = [
    {
      name: "left",
      normal: [-Math.sqrt(3) / 2, 0.5, 0] as [number, number, number],
      point: [-0.5, 0, 0] as [number, number, number],
    },
    {
      name: "right",
      normal: [Math.sqrt(3) / 2, 0.5, 0] as [number, number, number],
      point: [0.5, 0, 0] as [number, number, number],
    },
    {
      name: "base",
      normal: [0, -1, 0] as [number, number, number],
      point: [0, -Math.sqrt(3) / 2, 0] as [number, number, number],
    },
  ];
}

const BUFFERS = new OpticsPreallocatedBuffers();

/**
 * Inverts a 4x4 column-major matrix
 */
function invertMatrix4(src: ArrayLike<number>, out: Float32Array): boolean {
  const m00 = src[0], m01 = src[1], m02 = src[2], m03 = src[3];
  const m10 = src[4], m11 = src[5], m12 = src[6], m13 = src[7];
  const m20 = src[8], m21 = src[9], m22 = src[10], m23 = src[11];
  const m30 = src[12], m31 = src[13], m32 = src[14], m33 = src[15];

  const b00 = m00 * m11 - m01 * m10;
  const b01 = m00 * m12 - m02 * m10;
  const b02 = m00 * m13 - m03 * m10;
  const b03 = m01 * m12 - m02 * m11;
  const b04 = m01 * m13 - m03 * m11;
  const b05 = m02 * m13 - m03 * m12;
  const b06 = m20 * m31 - m21 * m30;
  const b07 = m20 * m32 - m22 * m30;
  const b08 = m20 * m33 - m23 * m30;
  const b09 = m21 * m32 - m22 * m31;
  const b10 = m21 * m33 - m23 * m31;
  const b11 = m22 * m33 - m23 * m32;

  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-12) return false;
  const invDet = 1.0 / det;

  out[0] = (m11 * b11 - m12 * b10 + m13 * b09) * invDet;
  out[1] = (-m01 * b11 + m02 * b10 - m03 * b09) * invDet;
  out[2] = (m31 * b05 - m32 * b04 + m33 * b03) * invDet;
  out[3] = (-m21 * b05 + m22 * b04 - m23 * b03) * invDet;
  out[4] = (-m10 * b11 + m12 * b08 - m13 * b07) * invDet;
  out[5] = (m00 * b11 - m02 * b08 + m03 * b07) * invDet;
  out[6] = (-m30 * b05 + m32 * b02 - m33 * b01) * invDet;
  out[7] = (m20 * b05 - m22 * b02 + m23 * b01) * invDet;
  out[8] = (m10 * b10 - m11 * b08 + m13 * b06) * invDet;
  out[9] = (-m00 * b10 + m01 * b08 - m03 * b06) * invDet;
  out[10] = (m30 * b04 - m31 * b02 + m33 * b00) * invDet;
  out[11] = (-m20 * b04 + m21 * b02 - m23 * b00) * invDet;
  out[12] = (-m10 * b09 + m11 * b07 - m12 * b06) * invDet;
  out[13] = (m00 * b09 - m01 * b07 + m02 * b06) * invDet;
  out[14] = (-m30 * b03 + m31 * b01 - m32 * b00) * invDet;
  out[15] = (m20 * b03 - m21 * b01 + m22 * b00) * invDet;

  return true;
}

function transformPoint(m: ArrayLike<number>, x: number, y: number, z: number, out: [number, number, number]) {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1.0;
  out[0] = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w;
  out[1] = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
  out[2] = (m[2] * x + m[6] * y + m[10] * z + m[14]) / w;
}

function transformVector(m: ArrayLike<number>, x: number, y: number, z: number, out: [number, number, number]) {
  out[0] = m[0] * x + m[4] * y + m[8] * z;
  out[1] = m[1] * x + m[5] * y + m[9] * z;
  out[2] = m[2] * x + m[6] * y + m[10] * z;
  const len = Math.sqrt(out[0] * out[0] + out[1] * out[1] + out[2] * out[2]);
  if (len > 1e-9) {
    out[0] /= len;
    out[1] /= len;
    out[2] /= len;
  }
}

/**
 * Solves physical optics ray tracing through the 3D prism.
 *
 * @param worldMatrix 4x4 column-major matrix of the prism mesh
 * @param geometry Prism cross section & depth definition
 * @param beam World-space incoming beam
 * @param wavelengths List of wavelengths in nm
 * @param artisticGain Cauchy artistic dispersion gain (default 6.0)
 * @param overrideN Optional fixed refractive index for unit testing
 */
export function solvePrismOptics(
  worldMatrix: ArrayLike<number>,
  geometry: PrismGeometryDef,
  beam: RayDef,
  wavelengths: number[] = DEFAULT_WAVELENGTHS,
  artisticGain: number = DEFAULT_ARTISTIC_GAIN,
  overrideN?: number
): OpticsSolverOutput {
  const inv = BUFFERS.invMatrix;
  invertMatrix4(worldMatrix, inv);

  // 1. Transform world-space beam to local prism coordinates
  const bOrig = beam.origin;
  const bDir = beam.direction;

  const locOrig = BUFFERS.locOrig;
  const locDir = BUFFERS.locDir;
  transformPoint(inv, bOrig[0], bOrig[1], bOrig[2], locOrig);
  transformVector(inv, bDir[0], bDir[1], bDir[2], locDir);

  // 2. Local Equilateral Prism Faces
  // Side = s, height = s * sqrt(3) / 2
  // Centered: yTop = sqrt(3)/2, yBase = -sqrt(3)/2
  const s = geometry.side;
  const halfSide = s / 2.0;
  const halfHeight = (s * Math.sqrt(3)) / 4.0;
  const yC_top = halfHeight;
  const yC_base = -halfHeight;
  const halfDepth = geometry.depth / 2.0;

  // Face definition:
  // Face 0: Left Face (from (-halfSide, yC_base) to (0, yC_top))
  // Face 1: Right Face (from (0, yC_top) to (halfSide, yC_base))
  // Face 2: Base Face (from (halfSide, yC_base) to (-halfSide, yC_base))
  const faces = BUFFERS.faces;
  faces[0].point[0] = -halfSide / 2.0;
  faces[0].point[1] = 0;
  faces[1].point[0] = halfSide / 2.0;
  faces[1].point[1] = 0;
  faces[2].point[1] = yC_base;

  // 3. Find primary entry face hit
  let entryFaceIdx = -1;
  let minT = Infinity;
  let entryLocX = 0, entryLocY = 0, entryLocZ = 0;

  for (let f = 0; f < 3; f++) {
    const face = faces[f];
    const n = face.normal;
    const dotD = n[0] * locDir[0] + n[1] * locDir[1] + n[2] * locDir[2];

    // Beam must be traveling toward the face (dot product < 0)
    if (dotD < -1e-6) {
      const p0 = face.point;
      const num = n[0] * (p0[0] - locOrig[0]) + n[1] * (p0[1] - locOrig[1]) + n[2] * (p0[2] - locOrig[2]);
      const t = num / dotD;

      if (t > 0 && t < minT) {
        // Test if intersection point lies inside finite face boundary
        const hx = locOrig[0] + t * locDir[0];
        const hy = locOrig[1] + t * locDir[1];
        const hz = locOrig[2] + t * locDir[2];

        // Check depth bounds z in [-halfDepth, halfDepth]
        if (Math.abs(hz) <= halfDepth) {
          // Check y bounds
          if (hy >= yC_base - 1e-4 && hy <= yC_top + 1e-4) {
            // Check x bounds against triangle profile at this y
            const yFrac = (hy - yC_base) / (yC_top - yC_base);
            const maxX = halfSide * (1.0 - yFrac) + 1e-3;
            if (Math.abs(hx) <= maxX) {
              minT = t;
              entryFaceIdx = f;
              entryLocX = hx;
              entryLocY = hy;
              entryLocZ = hz;
            }
          }
        }
      }
    }
  }

  const out = BUFFERS.solverOutput;
  const numWavelengths = Math.min(wavelengths.length, MAX_WAVELENGTHS);
  out.wavelengths.length = numWavelengths;

  // Beam missed the prism
  if (entryFaceIdx === -1 || !Number.isFinite(minT)) {
    out.missed = true;
    out.entryFaceIndex = -1;
    for (let w = 0; w < numWavelengths; w++) {
      const wr = BUFFERS.results[w];
      wr.wavelengthNm = wavelengths[w];
      wr.missed = true;
      wr.intensity = 0;
      out.wavelengths[w] = wr;
    }
    return out;
  }

  out.missed = false;
  out.entryFaceIndex = entryFaceIdx;

  // Entry point P1 in world space
  transformPoint(worldMatrix, entryLocX, entryLocY, entryLocZ, out.entryPoint);

  const entryFaceNormal = faces[entryFaceIdx].normal;

  // Reflected ray at entry interface
  const cosEntry = -(locDir[0] * entryFaceNormal[0] + locDir[1] * entryFaceNormal[1] + locDir[2] * entryFaceNormal[2]);
  const refLocalX = locDir[0] + 2.0 * cosEntry * entryFaceNormal[0];
  const refLocalY = locDir[1] + 2.0 * cosEntry * entryFaceNormal[1];
  const refLocalZ = locDir[2] + 2.0 * cosEntry * entryFaceNormal[2];

  out.reflectedRay.origin[0] = out.entryPoint[0];
  out.reflectedRay.origin[1] = out.entryPoint[1];
  out.reflectedRay.origin[2] = out.entryPoint[2];
  transformVector(worldMatrix, refLocalX, refLocalY, refLocalZ, out.reflectedRay.direction);

  // 4. Trace each wavelength through the prism
  for (let w = 0; w < numWavelengths; w++) {
    const lambda = wavelengths[w];
    const nGlass = calculateSellmeierIndex(lambda, artisticGain, overrideN);
    const wr = BUFFERS.results[w];
    wr.wavelengthNm = lambda;
    wr.n = nGlass;
    wr.missed = false;
    wr.totalInternalReflection = false;
    wr.escapedViaBase = false;
    wr.bounceCount = 0;

    // Entry point P1
    wr.p1[0] = out.entryPoint[0];
    wr.p1[1] = out.entryPoint[1];
    wr.p1[2] = out.entryPoint[2];

    // Entry Fresnel: Air (n1=N_AIR) -> Glass (n2=nGlass)
    const rEntry = schlickFresnel(N_AIR, nGlass, cosEntry);
    const tEntry = 1.0 - rEntry;
    wr.reflectedIntensity = rEntry;

    // First refraction: Air (n1=N_AIR) -> Glass (n2=nGlass)
    const intRayLocal = BUFFERS.intRayLocal;
    snellRefractVector(
      locDir[0], locDir[1], locDir[2],
      entryFaceNormal[0], entryFaceNormal[1], entryFaceNormal[2],
      N_AIR / nGlass,
      intRayLocal
    );

    // Initial beam width ratio at entry
    const cosRefr1 = Math.abs(intRayLocal[0] * entryFaceNormal[0] + intRayLocal[1] * entryFaceNormal[1] + intRayLocal[2] * entryFaceNormal[2]);
    let currentWidth = beam.width * (cosRefr1 > 1e-4 ? cosRefr1 / cosEntry : 1.0);

    // Ray tracing inside glass toward exit face
    let currLocOrigX = entryLocX;
    let currLocOrigY = entryLocY;
    let currLocOrigZ = entryLocZ;
    let currLocDirX = intRayLocal[0];
    let currLocDirY = intRayLocal[1];
    let currLocDirZ = intRayLocal[2];
    let prevFace = entryFaceIdx;
    let currentIntensity = tEntry;

    let hasExited = false;
    let bounce = 0;

    while (bounce < MAX_BOUNCES && !hasExited) {
      // Find intersection with the other 2 faces
      let exitFaceIdx = -1;
      let minExitT = Infinity;
      let hitX = 0, hitY = 0, hitZ = 0;

      for (let f = 0; f < 3; f++) {
        if (f === prevFace) continue;
        const face = faces[f];
        const n = face.normal;
        // From inside, face normal points outside, so ray travels in same direction as normal (dot product > 0)
        const dotD = n[0] * currLocDirX + n[1] * currLocDirY + n[2] * currLocDirZ;

        if (dotD > 1e-6) {
          const p0 = face.point;
          const num = n[0] * (p0[0] - currLocOrigX) + n[1] * (p0[1] - currLocOrigY) + n[2] * (p0[2] - currLocOrigZ);
          const t = num / dotD;

          if (t > 1e-5 && t < minExitT) {
            minExitT = t;
            exitFaceIdx = f;
            hitX = currLocOrigX + t * currLocDirX;
            hitY = currLocOrigY + t * currLocDirY;
            hitZ = currLocOrigZ + t * currLocDirZ;
          }
        }
      }

      if (exitFaceIdx === -1 || !Number.isFinite(minExitT)) {
        // Fallback exit on right face
        exitFaceIdx = 1;
        hitX = halfSide / 2.0;
        hitY = 0;
        hitZ = 0;
      }

      // Check if exit face is the base
      if (exitFaceIdx === 2) {
        wr.escapedViaBase = true;
      }

      // Interface normal facing incident side (from inside, normal points opposite to outward normal: -N_face)
      const outFaceNormal = faces[exitFaceIdx].normal;
      const inFaceNormalX = -outFaceNormal[0];
      const inFaceNormalY = -outFaceNormal[1];
      const inFaceNormalZ = -outFaceNormal[2];

      const cosInc = -(currLocDirX * inFaceNormalX + currLocDirY * inFaceNormalY + currLocDirZ * inFaceNormalZ);
      const exitRayLocal = BUFFERS.exitRayLocal;

      // Glass (n1=nGlass) -> Air (n2=N_AIR)
      const isTir = snellRefractVector(
        currLocDirX, currLocDirY, currLocDirZ,
        inFaceNormalX, inFaceNormalY, inFaceNormalZ,
        nGlass / N_AIR,
        exitRayLocal
      );

      if (isTir) {
        wr.totalInternalReflection = true;
        // Record bounce point
        const bPt = wr.bounces[bounce];
        transformPoint(worldMatrix, hitX, hitY, hitZ, bPt);
        bounce++;
        wr.bounceCount = bounce;

        // Reflect inside
        currLocOrigX = hitX;
        currLocOrigY = hitY;
        currLocOrigZ = hitZ;
        currLocDirX = exitRayLocal[0];
        currLocDirY = exitRayLocal[1];
        currLocDirZ = exitRayLocal[2];
        prevFace = exitFaceIdx;
      } else {
        // Successfully refracted out into air
        hasExited = true;

        // Exit point P2
        transformPoint(worldMatrix, hitX, hitY, hitZ, wr.p2);
        transformVector(worldMatrix, exitRayLocal[0], exitRayLocal[1], exitRayLocal[2], wr.exitDir);

        // Fresnel at exit: Glass (n1=nGlass) -> Air (n2=N_AIR)
        const rExit = schlickFresnel(nGlass, N_AIR, cosInc);
        const tExit = 1.0 - rExit;
        currentIntensity *= tExit;
        wr.intensity = currentIntensity;

        // Beam width expansion/contraction at exit
        const cosExit = Math.abs(exitRayLocal[0] * outFaceNormal[0] + exitRayLocal[1] * outFaceNormal[1] + exitRayLocal[2] * outFaceNormal[2]);
        currentWidth *= (cosInc > 1e-4 ? cosExit / cosInc : 1.0);
        wr.width = currentWidth;

        // Angular deviation in degrees: angle between incident beam and exit ray
        const dotTotal = beam.direction[0] * wr.exitDir[0] + beam.direction[1] * wr.exitDir[1] + beam.direction[2] * wr.exitDir[2];
        const clampedDot = Math.max(-1.0, Math.min(1.0, dotTotal));
        wr.deviationDeg = Math.acos(clampedDot) * (180.0 / Math.PI);

        // Floor intersection: y = 0
        if (wr.exitDir[1] < -1e-4 && wr.p2[1] > 0) {
          const tFloor = -wr.p2[1] / wr.exitDir[1];
          wr.floorHit = true;
          wr.floorPoint[0] = wr.p2[0] + tFloor * wr.exitDir[0];
          wr.floorPoint[1] = 0.002;
          wr.floorPoint[2] = wr.p2[2] + tFloor * wr.exitDir[2];
        } else {
          wr.floorHit = false;
        }
      }
    }

    if (!hasExited) {
      // Ray stayed trapped in TIR or exceeded max bounces
      wr.intensity = 0.0;
      wr.totalInternalReflection = true;
      transformPoint(worldMatrix, currLocOrigX, currLocOrigY, currLocOrigZ, wr.p2);
      transformVector(worldMatrix, currLocDirX, currLocDirY, currLocDirZ, wr.exitDir);
    }

    out.wavelengths[w] = wr;
  }

  // Reflected ray intensity is entry face Fresnel
  out.reflectedRay.intensity = out.wavelengths[0]?.reflectedIntensity || 0.04;

  return out;
}
