import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  shortestAngleDiff,
  applyDeadzone,
  mapOrientationToScreenAngles,
  normalizeTilt,
  filterSensorSpike,
  GyroscopeController,
} from "../src/sensor/gyroscopeMotion.ts";
import { getLightPath } from "../src/prismLightPath.ts";

describe("PRISM AI Gyroscope Motion Physics & Sensors", () => {
  it("computes shortest angular difference across 360° boundaries", () => {
    assert.equal(shortestAngleDiff(10, 0), 10);
    assert.equal(shortestAngleDiff(0, 10), -10);
    assert.equal(shortestAngleDiff(-170, 170), 20);
    assert.equal(shortestAngleDiff(170, -170), -20);
    assert.equal(shortestAngleDiff(350, 10), -20);
    assert.equal(shortestAngleDiff(10, 350), 20);
  });

  it("filters micro-tremor with dead-zone and ramps smoothly above it", () => {
    assert.equal(applyDeadzone(0, 1.2), 0);
    assert.equal(applyDeadzone(0.8, 1.2), 0);
    assert.equal(applyDeadzone(-1.0, 1.2), 0);
    assert.ok(Math.abs(applyDeadzone(2.2, 1.2) - 1.0) < 1e-6);
    assert.ok(Math.abs(applyDeadzone(-2.2, 1.2) - -1.0) < 1e-6);
  });

  it("maps device axes correctly across screen orientations (0, 90, 180, 270)", () => {
    const p0 = mapOrientationToScreenAngles(65, 10, 0);
    assert.equal(p0.pitch, 65);
    assert.equal(p0.roll, 10);

    const p90 = mapOrientationToScreenAngles(65, 10, 90);
    assert.equal(p90.pitch, 10);
    assert.equal(p90.roll, -65);

    const p180 = mapOrientationToScreenAngles(65, 10, 180);
    assert.equal(p180.pitch, -65);
    assert.equal(p180.roll, -10);

    const p270 = mapOrientationToScreenAngles(65, 10, 270);
    assert.equal(p270.pitch, -10);
    assert.equal(p270.roll, 65);
  });

  it("normalizes and clamps tilt angles to [-1.0, 1.0]", () => {
    assert.equal(normalizeTilt(0, 15), 0);
    assert.equal(normalizeTilt(7.5, 15), 0.5);
    assert.equal(normalizeTilt(-7.5, 15), -0.5);
    assert.equal(normalizeTilt(15, 15), 1.0);
    assert.equal(normalizeTilt(-15, 15), -1.0);
    assert.equal(normalizeTilt(30, 15), 1.0);
    assert.equal(normalizeTilt(-30, 15), -1.0);
  });

  it("rejects hardware sensor spikes and steps smoothly", () => {
    const lastAngle = 40;
    assert.equal(filterSensorSpike(45, lastAngle, 45), 45);
    assert.equal(filterSensorSpike(160, lastAngle, 45), 85);
  });

  it("auto-calibrates neutral posture on initial orientation event", () => {
    const controller = new GyroscopeController({ deadZoneDeg: 1.0, maxTiltRangeDeg: 15.0 });
    controller.handleOrientation(70, 5);
    let state = controller.update(0.016);
    assert.equal(state.tiltX, 0);
    assert.equal(state.tiltY, 0);

    controller.handleOrientation(70, 11);
    for (let i = 0; i < 40; i++) {
      state = controller.update(0.016);
    }
    assert.ok(Math.abs(state.tiltX - 0.333) < 0.02);
    assert.ok(Math.abs(state.tiltY) < 0.05);
    assert.equal(state.hasMovedSignificantly, true);
  });

  it("recalibrates instantly on recenter without jumps", () => {
    const controller = new GyroscopeController();
    controller.handleOrientation(60, 0);
    controller.handleOrientation(60, 10);
    
    for (let i = 0; i < 40; i++) controller.update(0.016);
    let state = controller.getState();
    assert.ok(state.tiltX > 0.5);

    controller.calibrate();
    for (let i = 0; i < 40; i++) controller.update(0.016);
    state = controller.getState();
    assert.ok(Math.abs(state.tiltX) < 0.02);
  });

  it("handles haptic triggers with strict cooldown and hysteresis", () => {
    let vibrateCalls = [];
    const originalVibrate = globalThis.navigator?.vibrate;
    
    Object.defineProperty(globalThis.navigator, "vibrate", {
      value: (pattern) => {
        vibrateCalls.push(pattern);
        return true;
      },
      configurable: true,
      writable: true,
    });

    globalThis.window = {
      matchMedia: () => ({ matches: false }),
    };

    const controller = new GyroscopeController({ hapticsEnabled: true });
    
    controller.reportLightAlignment(true);
    assert.deepEqual(vibrateCalls, [16]);

    controller.reportLightAlignment(true);
    assert.equal(vibrateCalls.length, 1);

    controller.reportRainbowDispersion(true);
    assert.deepEqual(vibrateCalls, [16, [15, 45, 20]]);

    controller.reportRainbowDispersion(true);
    assert.equal(vibrateCalls.length, 2);

    if (originalVibrate) {
      Object.defineProperty(globalThis.navigator, "vibrate", { value: originalVibrate });
    } else {
      delete globalThis.navigator.vibrate;
    }
    delete globalThis.window;
  });

  it("detects unsupported sensor environment cleanly", () => {
    const originalWindow = globalThis.window;
    globalThis.window = {}; // No DeviceOrientationEvent
    assert.equal(GyroscopeController.isSupported(), false);
    assert.equal(GyroscopeController.needsPermission(), false);
    globalThis.window = originalWindow;
  });

  it("handles iOS permission request flows (granted and denied)", async () => {
    const originalWindow = globalThis.window;
    
    // Mock iOS 13+ with requestPermission resolving to 'granted'
    globalThis.window = {
      DeviceOrientationEvent: {
        requestPermission: async () => "granted",
      },
    };
    assert.equal(GyroscopeController.needsPermission(), true);
    const controller = new GyroscopeController();
    assert.equal(await controller.requestPermission(), "granted");

    // Mock iOS 13+ with requestPermission resolving to 'denied'
    globalThis.window.DeviceOrientationEvent.requestPermission = async () => "denied";
    assert.equal(await controller.requestPermission(), "denied");

    globalThis.window = originalWindow;
  });

  it("discards null/undefined orientation readings gracefully", () => {
    const listeners = [];
    const originalWindow = globalThis.window;
    globalThis.window = {
      DeviceOrientationEvent: {},
      addEventListener: (type, fn) => listeners.push(fn),
      removeEventListener: () => {},
    };

    const controller = new GyroscopeController();
    controller.start();
    assert.equal(listeners.length, 1);

    // Dispatch event with null readings
    listeners[0]({ beta: null, gamma: null });
    const state = controller.getState();
    assert.equal(state.tiltX, 0);
    assert.equal(state.tiltY, 0);

    controller.stop();
    globalThis.window = originalWindow;
  });

  it("cleans up event listeners on stop to prevent memory leaks", () => {
    let removed = false;
    const originalWindow = globalThis.window;
    globalThis.window = {
      DeviceOrientationEvent: {},
      addEventListener: () => {},
      removeEventListener: (type, fn) => {
        if (type === "deviceorientation" && fn) removed = true;
      },
    };

    const controller = new GyroscopeController();
    controller.start();
    controller.stop();
    assert.equal(removed, true);

    globalThis.window = originalWindow;
  });

  it("guarantees optical ray recomputation without altering prism rotation matrix", () => {
    // Identity-like prism matrix (at rest yaw +14°)
    const yawRad = (14 * Math.PI) / 180;
    const cosY = Math.cos(yawRad);
    const sinY = Math.sin(yawRad);
    const prismMatrix = [
      cosY, 0, -sinY, 0,
      0, 1, 0, 0,
      sinY, 0, cosY, 0,
      0, 0, 0, 1,
    ];

    // Baseline aligned torch aiming at prism Face 0
    const basePath = getLightPath({
      matrix: prismMatrix,
      emitter: { position: [-3.0, 0.05, 0.13], direction: [0.993, 0.115, 0] },
      portrait: true,
      artisticGain: 2.2,
    });
    assert.equal(basePath.missed, false);
    assert.ok(basePath.spectralSamples.length > 0);

    // User tilts phone forward/backward causing small aim shift
    const tiltedPitchRad = (6.6 + 2.0) * (Math.PI / 180); // ~8.6°
    const tiltedPath = getLightPath({
      matrix: prismMatrix, // PRISM REMAINS STATIC!
      emitter: {
        position: [-3.0, 0.05 + 0.04, 0.13],
        direction: [Math.cos(tiltedPitchRad), Math.sin(tiltedPitchRad), 0],
      },
      portrait: true,
      artisticGain: 2.2,
    });
    // Optics recomputed! Still hits, but entry and exit points differ
    assert.equal(tiltedPath.missed, false);
    assert.notEqual(basePath.entryPoint[1], tiltedPath.entryPoint[1]);

    // Severe tilt aiming far away causes natural miss (rainbow vanishes)
    const missedPitchRad = 45 * (Math.PI / 180);
    const missedPath = getLightPath({
      matrix: prismMatrix,
      emitter: {
        position: [-3.0, 2.0, 0.13],
        direction: [Math.cos(missedPitchRad), Math.sin(missedPitchRad), 0],
      },
      portrait: true,
      artisticGain: 2.2,
    });
    assert.equal(missedPath.missed, true);
  });
});
