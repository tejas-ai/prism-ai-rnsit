/** R1a art-directed geometry. Phase 3 can replace this provider without changing uploaders. */
export type Point3 = [number, number, number];
export interface LightBand { origin: Point3; direction: Point3; width: number; intensity: number; color: string }
export interface LightPath { entryPoint: Point3; exitPoint: Point3; bands: [LightBand, LightBand, LightBand, LightBand, LightBand, LightBand, LightBand] }
export interface LightSceneState {
  matrix: ArrayLike<number>;
  emitter: { position: Point3; direction: Point3 };
  portrait: boolean;
}
export const SPECTRUM = ['#FF3B4E', '#FF8A3D', '#FFD84A', '#4BE38A', '#35C9FF', '#4F6BFF', '#A957FF'] as const;
function transform(p: Point3, m: ArrayLike<number>): Point3 {
  return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
}
export function getLightPath(state: LightSceneState): LightPath {
  // Fixed entry/exit on the front-facing cross-section. Emission is an explicit input,
  // reserved for the future laser solver; no implicit pointer dependency in rendering.
  const entryPoint = transform([-.57, -.121, .23], state.matrix);
  const exitPoint = transform([.64, -.242, .23], state.matrix);
  const incidentAngle = Math.atan2(state.emitter.direction[1], state.emitter.direction[0]);
  const angle = Math.max(-.35, Math.min(.1, incidentAngle));
  const bands = SPECTRUM.map((color, i) => {
    const a = angle - (state.portrait ? .04 : .015) - i * .045;
    return { origin: exitPoint, direction: [Math.cos(a), Math.sin(a), 0] as Point3, width: .065, intensity: .83, color };
  }) as LightPath['bands'];
  return { entryPoint, exitPoint, bands };
}
