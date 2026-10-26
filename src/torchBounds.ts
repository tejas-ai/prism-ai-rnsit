/**
 * PRISM AI — Torch Spatial Boundary & Proximity Constraint System
 *
 * Enforces realistic physical spatial separation between the interactive 3D
 * flashlight model (`small_plastic_torch.glb`) and the 3D triangular glass prism.
 *
 * Guarantees that:
 * 1. The torch body (cylindrical handle, grip, and tail cap) never penetrates or clips into the glass.
 * 2. The glass lens maintains a realistic minimum safe distance (air gap) from the prism surface.
 * 3. The light beam originates cleanly from the physical lens and travels through the air to illuminate the glass.
 * 4. Movement remains continuous, natural, and smooth without hard popping or geometric embedding.
 */

export interface SafeTorchOptions {
  desiredX: number;
  desiredY: number;
  aimAngleRad: number;
  mobileScale?: number;
  mobileOffsetX?: number;
  prismPivotY?: number;
  prismYawRad?: number;
  currentX?: number;
  currentY?: number;
  baseLensGap?: number;
}

export interface SafeTorchResult {
  x: number;
  y: number;
  clamped: boolean;
  minSafeR: number;
  prismSurfaceR: number;
}

/**
 * 6 canonical bounding vertices of the extruded triangular prism in local space:
 * Top apex (+0.866), bottom-right (+1.0, -0.866), bottom-left (-1.0, -0.866),
 * extruded in Z between +0.408 and -0.408.
 */
export const PRISM_LOCAL_VERTS: readonly (readonly [number, number, number])[] = [
  [0, 0.866, 0.408],
  [0, 0.866, -0.408],
  [1.0, -0.866, 0.408],
  [1.0, -0.866, -0.408],
  [-1.0, -0.866, 0.408],
  [-1.0, -0.866, -0.408],
];

/**
 * Computes the exact bounding envelope projection of the 3D triangular prism
 * in direction `phi` (radians in the XY view plane), guaranteeing complete clearance
 * across all valid yaw rotations [-67°, +72.5°].
 *
 * Being invariant under yaw rotation guarantees that rotating or dragging the prism
 * NEVER alters, pushes, or nudges the torch position, fulfilling the requirement of
 * completely independent physical objects.
 */
export function getPrismSurfaceRadius(phi: number, _yawRad?: number): number {
  const cosPhi = Math.abs(Math.cos(phi));
  const sinPhi = Math.sin(phi);
  const pApex = 0.408 * cosPhi + 0.866 * sinPhi;
  const pBase = 1.080 * cosPhi - 0.866 * sinPhi;
  return Math.max(pApex, pBase);
}

/**
 * Calculates the safe world-space coordinates for the flashlight lens anchor.
 *
 * If the user's cursor or movement moves too close to or inside the glass prism,
 * this function smoothly projects the torch to the nearest physically valid
 * position on the safe perimeter outside the prism envelope.
 */
export function getSafeTorchPosition(options: SafeTorchOptions): SafeTorchResult {
  const {
    desiredX,
    desiredY,
    aimAngleRad,
    mobileScale = 1.0,
    mobileOffsetX = 0,
    prismPivotY = 0.8785,
    prismYawRad = 0,
    currentX,
    currentY,
    baseLensGap = 0.50,
  } = options;

  const Cx = mobileOffsetX;
  const Cy = prismPivotY * mobileScale;

  const dx = desiredX - Cx;
  const dy = desiredY - Cy;
  const r = Math.hypot(dx, dy);

  // When desired position is directly at the center of the prism (r ~ 0),
  // preserve the radial angle from current torch position to prevent jump discontinuities.
  let phi: number;
  if (r > 0.05) {
    phi = Math.atan2(dy, dx);
  } else if (
    currentX !== undefined &&
    currentY !== undefined &&
    Math.hypot(currentX - Cx, currentY - Cy) > 0.05
  ) {
    phi = Math.atan2(currentY - Cy, currentX - Cx);
  } else {
    phi = Math.PI; // Default to natural left-hand optical entry focus
  }

  const prismSurfaceR = getPrismSurfaceRadius(phi, prismYawRad) * mobileScale;

  // Torch body alignment relative to radial vector from prism center to torch:
  // - phi is angle of vector from prism to torch.
  // - aimAngleRad is angle of beam forward direction.
  // - angleDiff = (aimAngleRad - phi):
  //     * cos(angleDiff) > 0: torch points away from prism, so tail points TOWARD prism!
  //     * cos(angleDiff) <= 0: torch points toward prism, so lens is closest and tail points away.
  const angleDiff = aimAngleRad - phi;
  const tailTowardsPrism = Math.max(0, Math.cos(angleDiff));
  const sideTowardsPrism = Math.abs(Math.sin(angleDiff));

  // Minimum physical clearance envelopes (scaled with viewport mobileScale):
  // - baseLensGap: minimum air gap (0.50 units) between lens face and glass surface.
  // - extraTailClearance: up to 1.08 units when flashlight is aimed away and tail points back at glass.
  // - extraSideClearance: up to 0.24 units when flashlight is aimed sideways (body radius).
  const lensGap = baseLensGap * mobileScale;
  const extraTail = 1.08 * tailTowardsPrism * mobileScale;
  const extraSide = 0.24 * sideTowardsPrism * mobileScale;

  const minSafeR = prismSurfaceR + lensGap + extraTail + extraSide;

  if (r >= minSafeR) {
    return {
      x: desiredX,
      y: desiredY,
      clamped: false,
      minSafeR,
      prismSurfaceR,
    };
  }

  // Constrain to the safe perimeter outside the prism
  const clampedX = Cx + minSafeR * Math.cos(phi);
  const clampedY = Cy + minSafeR * Math.sin(phi);

  return {
    x: clampedX,
    y: clampedY,
    clamped: true,
    minSafeR,
    prismSurfaceR,
  };
}

/**
 * Checks whether a given 3D world-space point is inside the extruded prism volume.
 */
export function isPointInPrismVolume(
  worldX: number,
  worldY: number,
  worldZ: number,
  mobileScale: number = 1.0,
  mobileOffsetX: number = 0,
  prismPivotY: number = 0.8785,
  prismYawRad: number = 0,
  margin: number = 0.0
): boolean {
  const Cx = mobileOffsetX;
  const Cy = prismPivotY * mobileScale;

  // Transform world coordinates into local unrotated prism coordinates
  const dx = (worldX - Cx) / mobileScale;
  const dy = (worldY - Cy) / mobileScale;
  const dz = worldZ / mobileScale;

  // Inverse yaw rotation around Y-axis
  const cosYaw = Math.cos(-prismYawRad);
  const sinYaw = Math.sin(-prismYawRad);
  const localX = dx * cosYaw + dz * sinYaw;
  const localZ = -dx * sinYaw + dz * cosYaw;
  const localY = dy;

  // Check Z extrusion bounds (depth = 0.80 -> [-0.408, +0.408])
  if (Math.abs(localZ) > 0.408 + margin) return false;

  // Check Y bounds ([-0.866, +0.866])
  if (localY < -0.866 - margin || localY > 0.866 + margin) return false;

  // Check triangle half-width at height localY:
  // At apex (localY = +0.866): half-width = 0
  // At base (localY = -0.866): half-width = 1.0
  const normY = (0.866 - localY) / 1.732;
  const halfWidth = normY * 1.0 + margin;

  return Math.abs(localX) <= halfWidth;
}
