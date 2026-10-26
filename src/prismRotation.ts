/**
 * PRISM AI — Prism Rotation & Yaw Limit Controller
 * Single source of truth for intro prism rotation boundaries, sign convention,
 * soft rubber-band approach, inertia damping, and velocity limits.
 *
 * SIGN CONVENTION & ORIENTATION:
 * - Coordinate system: Three.js right-handed Cartesian (X: right, Y: up, Z: toward camera/viewer).
 * - Yaw rotation axis: +Y (vertical axis).
 * - 0° = Face-on: front triangular cross-section is parallel to the camera view plane, apex pointing up.
 * - Positive rotation (+yaw): Counter-clockwise when viewed from above (+Y).
 *   The front triangular face moves to +X (screen right), and the right base corner swings
 *   away from the viewer toward -Z (FARTHER from the camera, as seen in Photo 1: +72.5°).
 * - Negative rotation (-yaw): Clockwise when viewed from above (+Y).
 *   The front triangular face moves to -X (screen left), and the right base corner swings
 *   toward the viewer toward +Z (NEARER to the camera, as seen in Photo 2: -67.0°).
 *
 * ALLOWED WINDOW:
 * - [-67.0°, +72.5°] (139.5° wide window passing through 0° face-on).
 * - Rest / Idle yaw: +14.0° (inside the allowed window).
 * - Pitch and Roll are locked to 0.0° (rest pose).
 */

export const PRISM_YAW_MIN_DEG = -67.0;
export const PRISM_YAW_MAX_DEG = 72.5;
export const PRISM_YAW_REST_DEG = 14.0;
export const PRISM_PITCH_DEG = 0.0;
export const PRISM_ROLL_DEG = 0.0;

export const DEG_PER_PIXEL = 0.35;
export const SOFT_APPROACH_DEG = 8.0;

// Window span = 72.5 - (-67.0) = 139.5°. Max speed = span / 400ms = ~0.34875 deg/ms.
export const MAX_YAW_VELOCITY_DEG_PER_MS = (PRISM_YAW_MAX_DEG - PRISM_YAW_MIN_DEG) / 400.0;

export interface PrismRotationState {
  targetYawDeg: number;
  velocityDegPerMs: number;
  isAtMinLimit: boolean;
  isAtMaxLimit: boolean;
  pushingIntoLimit: boolean;
}

/**
 * Clamps yaw strictly to [PRISM_YAW_MIN_DEG, PRISM_YAW_MAX_DEG].
 * Plain scalar, no wrap-around, guards against NaN/Infinity.
 */
export function clampYawDeg(yawDeg: number): number {
  if (!Number.isFinite(yawDeg)) return PRISM_YAW_REST_DEG;
  return Math.max(PRISM_YAW_MIN_DEG, Math.min(PRISM_YAW_MAX_DEG, yawDeg));
}

/**
 * Applies smoothstep easing in the last 8° approaching a limit.
 * Rubber-band feel when pushing into limit; 100% full response immediately
 * when reversing direction away from the limit.
 */
export function computeDeltaYaw(currentYawDeg: number, rawDeltaDeg: number): number {
  if (!Number.isFinite(rawDeltaDeg) || rawDeltaDeg === 0) return 0;
  if (!Number.isFinite(currentYawDeg)) return 0;

  // Moving toward MAX limit
  if (rawDeltaDeg > 0) {
    const distToMax = PRISM_YAW_MAX_DEG - currentYawDeg;
    if (distToMax <= 0) return 0; // Already at limit, cannot advance further
    if (distToMax < SOFT_APPROACH_DEG) {
      const t = Math.max(0, Math.min(1, distToMax / SOFT_APPROACH_DEG));
      const smooth = t * t * (3.0 - 2.0 * t); // smoothstep
      return rawDeltaDeg * Math.max(0.08, smooth);
    }
  }

  // Moving toward MIN limit
  if (rawDeltaDeg < 0) {
    const distToMin = currentYawDeg - PRISM_YAW_MIN_DEG;
    if (distToMin <= 0) return 0; // Already at limit, cannot retreat further
    if (distToMin < SOFT_APPROACH_DEG) {
      const t = Math.max(0, Math.min(1, distToMin / SOFT_APPROACH_DEG));
      const smooth = t * t * (3.0 - 2.0 * t); // smoothstep
      return rawDeltaDeg * Math.max(0.08, smooth);
    }
  }

  // Moving away from limit or outside soft zone: 100% immediate responsiveness
  return rawDeltaDeg;
}

/**
 * Core rotation controller class managing target state, drag, inertia, and display clamping.
 */
export class PrismRotationController {
  private targetYaw: number = PRISM_YAW_REST_DEG;
  private velocity: number = 0.0; // deg per ms
  private pushingLimit: boolean = false;

  constructor(initialYaw: number = PRISM_YAW_REST_DEG) {
    this.targetYaw = clampYawDeg(initialYaw);
  }

  public getTargetYawDeg(): number {
    return this.targetYaw;
  }

  public getVelocityDegPerMs(): number {
    return this.velocity;
  }

  public isPushingLimit(): boolean {
    return this.pushingLimit;
  }

  /**
   * Directly sets the target yaw with clamping.
   */
  public setTargetYaw(yawDeg: number): number {
    this.targetYaw = clampYawDeg(yawDeg);
    this.pushingLimit = (this.targetYaw >= PRISM_YAW_MAX_DEG || this.targetYaw <= PRISM_YAW_MIN_DEG);
    return this.targetYaw;
  }

  /**
   * Applies horizontal drag in pixels.
   * Immediately clamps target so raw drag never accumulates outside the limits.
   */
  public onDrag(deltaPx: number, dtMs: number = 16.6): number {
    if (!Number.isFinite(deltaPx) || deltaPx === 0) {
      this.pushingLimit = false;
      return this.targetYaw;
    }

    const rawDeltaDeg = deltaPx * DEG_PER_PIXEL;
    const effectiveDeltaDeg = computeDeltaYaw(this.targetYaw, rawDeltaDeg);

    const prevYaw = this.targetYaw;
    this.targetYaw = clampYawDeg(this.targetYaw + effectiveDeltaDeg);

    // Track whether the user is actively pushing against a boundary
    if ((rawDeltaDeg > 0 && prevYaw >= PRISM_YAW_MAX_DEG - 0.01) ||
        (rawDeltaDeg < 0 && prevYaw <= PRISM_YAW_MIN_DEG + 0.01)) {
      this.pushingLimit = true;
    } else {
      this.pushingLimit = false;
    }

    // Update velocity with speed cap
    if (dtMs > 0) {
      const rawVel = (this.targetYaw - prevYaw) / dtMs;
      this.velocity = Math.max(-MAX_YAW_VELOCITY_DEG_PER_MS, Math.min(MAX_YAW_VELOCITY_DEG_PER_MS, rawVel));
    }

    return this.targetYaw;
  }

  /**
   * Advances inertia simulation for one frame.
   * Zeroes out any velocity pushing into a boundary.
   */
  public updateInertia(deltaMs: number, friction: number = 0.94): number {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return this.targetYaw;

    if (Math.abs(this.velocity) > 0.0001) {
      const rawDeltaDeg = this.velocity * deltaMs;
      const effectiveDeltaDeg = computeDeltaYaw(this.targetYaw, rawDeltaDeg);

      const nextYaw = clampYawDeg(this.targetYaw + effectiveDeltaDeg);

      // If we hit or exceeded a limit, zero the velocity in that direction immediately (no bounce)
      if (nextYaw >= PRISM_YAW_MAX_DEG && this.velocity > 0) {
        this.velocity = 0;
      } else if (nextYaw <= PRISM_YAW_MIN_DEG && this.velocity < 0) {
        this.velocity = 0;
      } else {
        this.velocity *= Math.pow(friction, deltaMs / 16.6);
      }

      this.targetYaw = nextYaw;
    } else {
      this.velocity = 0;
    }

    this.pushingLimit = false;
    return this.targetYaw;
  }

  /**
   * Computes the strictly bounded displayed yaw (in degrees) incorporating
   * pointer parallax tilt and subtle idle wobble.
   * GUARANTEE: Never exceeds [PRISM_YAW_MIN_DEG, PRISM_YAW_MAX_DEG] by even 0.001°.
   */
  public getDisplayedYawDeg(idleWobbleDeg: number = 0, parallaxTiltDeg: number = 0): number {
    const rawDisplay = this.targetYaw +
      (Number.isFinite(idleWobbleDeg) ? idleWobbleDeg : 0) +
      (Number.isFinite(parallaxTiltDeg) ? parallaxTiltDeg : 0);
    return clampYawDeg(rawDisplay);
  }

  public reset(yawDeg: number = PRISM_YAW_REST_DEG): void {
    this.targetYaw = clampYawDeg(yawDeg);
    this.velocity = 0;
    this.pushingLimit = false;
  }
}
