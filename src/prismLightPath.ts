/**
 * PRISM AI — LightPath Provider
 * Synchronously solves physical optics (Sellmeier dispersion, vector Snell's law,
 * Schlick Fresnel, Total Internal Reflection) to drive all scene illumination.
 */
import {
  solvePrismOptics,
  wavelengthToRGBHex,
  DEFAULT_WAVELENGTHS,
  FULL_SPECTRUM_WAVELENGTHS,
  DEFAULT_ARTISTIC_GAIN,
} from "./prismOptics.ts";

export type Point3 = [number, number, number];

export interface LightBand {
  wavelengthNm?: number;
  origin: Point3;
  direction: Point3;
  width: number;
  intensity: number;
  color: string;
  totalInternalReflection: boolean;
  floorHit: boolean;
  floorPoint: Point3;
  deviationDeg: number;
}

export interface LightPath {
  missed: boolean;
  entryFaceIndex: number;
  entryPoint: Point3;
  exitPoint: Point3;
  bands: [LightBand, LightBand, LightBand, LightBand, LightBand, LightBand, LightBand];
  spectralSamples: LightBand[];
  reflectedRay: {
    origin: Point3;
    direction: Point3;
    intensity: number;
  };
}

export const SPECTRUM = [
  "#ff0000", // 650nm Red
  "#ff1100", // 600nm Orange
  "#ffa800", // 575nm Yellow
  "#00ff00", // 530nm Green
  "#00dbff", // 490nm Cyan
  "#0000ff", // 460nm Blue
  "#2d00ff", // 420nm Violet
] as const;

export interface LightSceneState {
  matrix: ArrayLike<number>;
  emitter: { position: Point3; direction: Point3 };
  portrait: boolean;
  artisticGain?: number;
}

export function getLightPath(state: LightSceneState): LightPath {
  const solverRes = solvePrismOptics(
    state.matrix,
    { side: 2.0, depth: 0.80 },
    {
      origin: state.emitter.position,
      direction: state.emitter.direction,
      width: 0.055,
    },
    FULL_SPECTRUM_WAVELENGTHS,
    state.artisticGain ?? DEFAULT_ARTISTIC_GAIN
  );

  const spectralSamples: LightBand[] = solverRes.wavelengths.map((w) => ({
    wavelengthNm: w.wavelengthNm,
    origin: [w.p2[0], w.p2[1], w.p2[2]] as Point3,
    direction: [w.exitDir[0], w.exitDir[1], w.exitDir[2]] as Point3,
    width: w.width,
    intensity: w.intensity,
    color: wavelengthToRGBHex(w.wavelengthNm),
    totalInternalReflection: w.totalInternalReflection,
    floorHit: w.floorHit,
    floorPoint: [w.floorPoint[0], w.floorPoint[1], w.floorPoint[2]] as Point3,
    deviationDeg: w.deviationDeg,
  }));

  // Canonical 7 bands for backward compatibility with HUD and metrics
  const canonicalTargets = [650, 600, 580, 530, 490, 460, 420];
  const bands = canonicalTargets.map((target) => {
    let closest = spectralSamples[0];
    let minDiff = Infinity;
    for (let i = 0; i < spectralSamples.length; i++) {
      const diff = Math.abs((spectralSamples[i].wavelengthNm ?? 0) - target);
      if (diff < minDiff) {
        minDiff = diff;
        closest = spectralSamples[i];
      }
    }
    return closest;
  }) as LightPath["bands"];

  const midP2 = spectralSamples[Math.floor(spectralSamples.length / 2)]?.origin ?? [
    solverRes.entryPoint[0],
    solverRes.entryPoint[1],
    solverRes.entryPoint[2],
  ];
  const exitPoint: Point3 = [midP2[0], midP2[1], midP2[2]];

  return {
    missed: solverRes.missed,
    entryFaceIndex: solverRes.entryFaceIndex,
    entryPoint: [solverRes.entryPoint[0], solverRes.entryPoint[1], solverRes.entryPoint[2]],
    exitPoint,
    spectralSamples,
    bands,
    reflectedRay: {
      origin: [
        solverRes.reflectedRay.origin[0],
        solverRes.reflectedRay.origin[1],
        solverRes.reflectedRay.origin[2],
      ],
      direction: [
        solverRes.reflectedRay.direction[0],
        solverRes.reflectedRay.direction[1],
        solverRes.reflectedRay.direction[2],
      ],
      intensity: solverRes.reflectedRay.intensity,
    },
  };
}
