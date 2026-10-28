/**
 * PRISM AI — Cinematic Gyroscope Motion & Mobile Sensor Controller
 *
 * Implements smooth, natural, and forgiving smartphone orientation interaction.
 * Provides dead-zone filtering, exponential smoothing, axis mapping across screen rotations,
 * automatic neutral-pose calibration, and micro-haptic feedback with hysteresis.
 */

export interface GyroscopeConfig {
  deadZoneDeg?: number; // Involuntary tremor filter (~1.2°)
  maxTiltRangeDeg?: number; // Comfortable wrist rotation limit (~15°)
  smoothingTimeConstant?: number; // ~0.14s (140ms perceived response)
  maxStepDegPerFrame?: number; // Glitch / spike rejection (~45°)
  hapticsEnabled?: boolean;
}

export interface OrientationAngles {
  pitch: number; // Forward/backward tilt (degrees)
  roll: number; // Left/right tilt (degrees)
}

export interface SmoothedTiltState {
  tiltX: number; // Normalized -1.0 (tilted left) to +1.0 (tilted right)
  tiltY: number; // Normalized -1.0 (tilted forward) to +1.0 (tilted backward)
  rawPitch: number;
  rawRoll: number;
  deltaPitchDeg: number;
  deltaRollDeg: number;
  hasMovedSignificantly: boolean;
  isActive: boolean;
}

export type SensorPermissionStatus =
  | "unsupported"
  | "prompt"
  | "granted"
  | "denied";

/**
 * Calculates the shortest angular difference in degrees (-180 to +180).
 */
export function shortestAngleDiff(target: number, source: number): number {
  let diff = (target - source) % 360;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
}

/**
 * Filters out sharp accidental micro-tremor around the resting position.
 */
export function applyDeadzone(value: number, thresholdDeg: number): number {
  const abs = Math.abs(value);
  if (abs <= thresholdDeg) return 0;
  const sign = value < 0 ? -1 : 1;
  return sign * (abs - thresholdDeg);
}

/**
 * Maps raw DeviceOrientationEvent (beta, gamma) according to screen orientation.
 * Screen orientation angle can be 0, 90, 180, or 270 (-90).
 */
export function mapOrientationToScreenAngles(
  beta: number,
  gamma: number,
  screenOrientationAngle = 0
): OrientationAngles {
  const normAngle = ((screenOrientationAngle % 360) + 360) % 360;

  switch (normAngle) {
    case 90:
      return { pitch: gamma, roll: -beta };
    case 180:
      return { pitch: -beta, roll: -gamma };
    case 270:
      return { pitch: -gamma, roll: beta };
    case 0:
    default:
      return { pitch: beta, roll: gamma };
  }
}

/**
 * Normalizes an angle difference to the [-1, +1] range with soft clamping.
 */
export function normalizeTilt(deltaDeg: number, maxRangeDeg = 15): number {
  const clamped = Math.max(-maxRangeDeg, Math.min(maxRangeDeg, deltaDeg));
  return clamped / maxRangeDeg;
}

/**
 * Rejects abnormal hardware sensor spikes.
 */
export function filterSensorSpike(
  current: number,
  last: number,
  maxStepDeg = 45
): number {
  const step = shortestAngleDiff(current, last);
  if (Math.abs(step) > maxStepDeg) {
    return last + Math.sign(step) * maxStepDeg;
  }
  return current;
}

export class GyroscopeController {
  private config: Required<GyroscopeConfig>;
  private baselinePitch = 0;
  private baselineRoll = 0;
  private isCalibrated = false;

  private targetTiltX = 0;
  private targetTiltY = 0;
  private currentTiltX = 0;
  private currentTiltY = 0;

  private lastRawPitch = 0;
  private lastRawRoll = 0;
  private lastDeltaPitch = 0;
  private lastDeltaRoll = 0;

  private eventCount = 0;
  private validEventCount = 0;
  private startTime = 0;
  private hasMoved = false;

  private isListening = false;
  private orientationListener: ((e: DeviceOrientationEvent) => void) | null =
    null;

  // Haptic feedback state and cooldown management
  private lastAlignHapticTime = -10000;
  private lastDispersionHapticTime = -10000;
  private wasAligned = false;
  private unalignedTime = 0;
  private wasDispersing = false;
  private undispersingTime = 0;

  constructor(config: GyroscopeConfig = {}) {
    this.config = {
      deadZoneDeg: config.deadZoneDeg ?? 1.2,
      maxTiltRangeDeg: config.maxTiltRangeDeg ?? 15.0,
      smoothingTimeConstant: config.smoothingTimeConstant ?? 0.14,
      maxStepDegPerFrame: config.maxStepDegPerFrame ?? 45.0,
      hapticsEnabled: config.hapticsEnabled ?? true,
    };
  }

  public static isSupported(): boolean {
    if (typeof window === "undefined") return false;
    return "DeviceOrientationEvent" in window;
  }

  public static needsPermission(): boolean {
    if (typeof window === "undefined") return false;
    const doe = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    return typeof doe?.requestPermission === "function";
  }

  public async requestPermission(): Promise<SensorPermissionStatus> {
    if (!GyroscopeController.isSupported()) return "unsupported";
    if (!GyroscopeController.needsPermission()) return "granted";

    try {
      const doe = window.DeviceOrientationEvent as unknown as {
        requestPermission: () => Promise<string>;
      };
      const res = await doe.requestPermission();
      return res === "granted" ? "granted" : "denied";
    } catch {
      return "denied";
    }
  }

  /**
   * Starts listening to orientation events and prepares neutral calibration.
   */
  public start(onStalledCallback?: () => void): boolean {
    if (typeof window === "undefined") return false;
    if (this.isListening) return true;

    this.startTime = performance.now();
    this.eventCount = 0;
    this.validEventCount = 0;
    this.isCalibrated = false;
    this.hasMoved = false;

    this.orientationListener = (e: DeviceOrientationEvent) => {
      this.eventCount++;
      if (e.beta == null || e.gamma == null) {
        return;
      }
      this.validEventCount++;
      this.handleOrientation(e.beta, e.gamma);
    };

    try {
      window.addEventListener("deviceorientation", this.orientationListener, {
        passive: true,
      });
      this.isListening = true;

      // Monitor for stalled sensor streams (e.g. desktop browsers that define the event but send nothing)
      if (onStalledCallback) {
        window.setTimeout(() => {
          if (this.isListening && this.validEventCount === 0) {
            this.stop();
            onStalledCallback();
          }
        }, 1800);
      }

      return true;
    } catch {
      this.isListening = false;
      return false;
    }
  }

  public stop(): void {
    if (typeof window === "undefined") return;
    if (this.orientationListener) {
      window.removeEventListener("deviceorientation", this.orientationListener);
      this.orientationListener = null;
    }
    this.isListening = false;
  }

  /**
   * Calibrates current holding posture as the neutral zero baseline.
   */
  public calibrate(customPitch?: number, customRoll?: number): void {
    if (customPitch !== undefined && customRoll !== undefined) {
      this.baselinePitch = customPitch;
      this.baselineRoll = customRoll;
      this.isCalibrated = true;
    } else if (this.validEventCount > 0) {
      this.baselinePitch = this.lastRawPitch;
      this.baselineRoll = this.lastRawRoll;
      this.isCalibrated = true;
    } else {
      // Defer until next valid event
      this.isCalibrated = false;
    }

    this.targetTiltX = 0;
    this.targetTiltY = 0;
    this.triggerRecenterHaptic();
  }

  public getScreenAngle(): number {
    if (typeof window === "undefined") return 0;
    return (
      (window.screen?.orientation?.angle ??
        (window.orientation as number) ??
        0) || 0
    );
  }

  /**
   * Ingests beta and gamma readings.
   */
  public handleOrientation(rawBeta: number, rawGamma: number): void {
    const screenAngle = this.getScreenAngle();
    const mapped = mapOrientationToScreenAngles(rawBeta, rawGamma, screenAngle);

    // Filter sensor spike
    const cleanPitch = this.isCalibrated
      ? filterSensorSpike(
          mapped.pitch,
          this.lastRawPitch,
          this.config.maxStepDegPerFrame
        )
      : mapped.pitch;

    const cleanRoll = this.isCalibrated
      ? filterSensorSpike(
          mapped.roll,
          this.lastRawRoll,
          this.config.maxStepDegPerFrame
        )
      : mapped.roll;

    this.lastRawPitch = cleanPitch;
    this.lastRawRoll = cleanRoll;

    // Automatic neutral calibration on first valid reading
    if (!this.isCalibrated) {
      this.baselinePitch = cleanPitch;
      this.baselineRoll = cleanRoll;
      this.isCalibrated = true;
      return;
    }

    // Relative angle deviations
    const rawDeltaPitch = shortestAngleDiff(cleanPitch, this.baselinePitch);
    const rawDeltaRoll = shortestAngleDiff(cleanRoll, this.baselineRoll);

    // Detect if user has initiated intentional interaction (> 2.0° movement)
    if (
      !this.hasMoved &&
      (Math.abs(rawDeltaPitch) > 2.0 || Math.abs(rawDeltaRoll) > 2.0)
    ) {
      this.hasMoved = true;
    }

    // Dead-zone tremor attenuation
    const effectiveDeltaPitch = applyDeadzone(
      rawDeltaPitch,
      this.config.deadZoneDeg
    );
    const effectiveDeltaRoll = applyDeadzone(
      rawDeltaRoll,
      this.config.deadZoneDeg
    );

    this.lastDeltaPitch = effectiveDeltaPitch;
    this.lastDeltaRoll = effectiveDeltaRoll;

    // Normalized targets [-1.0, 1.0]
    this.targetTiltX = normalizeTilt(
      effectiveDeltaRoll,
      this.config.maxTiltRangeDeg
    );
    this.targetTiltY = normalizeTilt(
      effectiveDeltaPitch,
      this.config.maxTiltRangeDeg
    );
  }

  /**
   * Updates smoothed tilt values in the 60fps render loop.
   */
  public update(deltaSeconds: number): SmoothedTiltState {
    const dt = Math.max(0.001, Math.min(0.1, deltaSeconds));
    const tau = this.config.smoothingTimeConstant;
    const alpha = 1.0 - Math.exp(-dt / tau);

    this.currentTiltX += (this.targetTiltX - this.currentTiltX) * alpha;
    this.currentTiltY += (this.targetTiltY - this.currentTiltY) * alpha;

    return {
      tiltX: this.currentTiltX,
      tiltY: this.currentTiltY,
      rawPitch: this.lastRawPitch,
      rawRoll: this.lastRawRoll,
      deltaPitchDeg: this.lastDeltaPitch,
      deltaRollDeg: this.lastDeltaRoll,
      hasMovedSignificantly: this.hasMoved,
      isActive: this.isListening,
    };
  }

  public getState(): SmoothedTiltState {
    return {
      tiltX: this.currentTiltX,
      tiltY: this.currentTiltY,
      rawPitch: this.lastRawPitch,
      rawRoll: this.lastRawRoll,
      deltaPitchDeg: this.lastDeltaPitch,
      deltaRollDeg: this.lastDeltaRoll,
      hasMovedSignificantly: this.hasMoved,
      isActive: this.isListening,
    };
  }

  public getDebug() {
    return {
      isListening: this.isListening,
      eventCount: this.eventCount,
      validEventCount: this.validEventCount,
      isCalibrated: this.isCalibrated,
      baselinePitch: this.baselinePitch,
      baselineRoll: this.baselineRoll,
      lastRawPitch: this.lastRawPitch,
      lastRawRoll: this.lastRawRoll,
      hasMoved: this.hasMoved,
      currentTiltX: this.currentTiltX,
      targetTiltX: this.targetTiltX,
    };
  }

  public setHapticsEnabled(enabled: boolean): void {
    this.config.hapticsEnabled = enabled;
  }

  // --------------------------------------------------------------------------
  // Micro-Haptic Subsystem (Android navigator.vibrate with hysteresis & cooldown)
  // --------------------------------------------------------------------------

  private canVibrate(): boolean {
    if (!this.config.hapticsEnabled) return false;
    if (typeof window === "undefined" || typeof navigator === "undefined")
      return false;
    if (typeof navigator.vibrate !== "function") return false;
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return false;
    return true;
  }

  /**
   * Haptic pulse for optical alignment entrance.
   * Single crisp pulse ~16ms, cooldown >= 3000ms.
   */
  public reportLightAlignment(isAligned: boolean): void {
    const now = performance.now();

    if (!isAligned) {
      if (this.wasAligned && this.unalignedTime === 0) {
        this.unalignedTime = now;
      } else if (this.wasAligned && now - this.unalignedTime > 1200) {
        // Hysteresis: only reset alignment state after being out of alignment for 1.2s
        this.wasAligned = false;
        this.unalignedTime = 0;
      }
      return;
    }

    this.unalignedTime = 0;
    if (!this.wasAligned && now - this.lastAlignHapticTime > 3000) {
      this.wasAligned = true;
      this.lastAlignHapticTime = now;
      if (this.canVibrate()) {
        try {
          navigator.vibrate(16);
        } catch {}
      }
    }
  }

  /**
   * Haptic pulse for full chromatic rainbow dispersion.
   * Distinctive two-pulse pattern [15, 45, 20], cooldown >= 4000ms.
   */
  public reportRainbowDispersion(isDispersing: boolean): void {
    const now = performance.now();

    if (!isDispersing) {
      if (this.wasDispersing && this.undispersingTime === 0) {
        this.undispersingTime = now;
      } else if (this.wasDispersing && now - this.undispersingTime > 1500) {
        this.wasDispersing = false;
        this.undispersingTime = 0;
      }
      return;
    }

    this.undispersingTime = 0;
    if (!this.wasDispersing && now - this.lastDispersionHapticTime > 4000) {
      this.wasDispersing = true;
      this.lastDispersionHapticTime = now;
      if (this.canVibrate()) {
        try {
          navigator.vibrate([15, 45, 20]);
        } catch {}
      }
    }
  }

  /**
   * Subtle single pulse on manual recalibrate / recenter.
   */
  public triggerRecenterHaptic(): void {
    if (this.canVibrate()) {
      try {
        navigator.vibrate(12);
      } catch {}
    }
  }
}
