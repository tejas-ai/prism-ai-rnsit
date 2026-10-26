import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRISM_YAW_MIN_DEG,
  PRISM_YAW_MAX_DEG,
  PRISM_YAW_REST_DEG,
  PRISM_PITCH_DEG,
  PRISM_ROLL_DEG,
  clampYawDeg,
  computeDeltaYaw,
  PrismRotationController,
} from '../src/prismRotation.ts';

test.describe('PRISM AI Prism Rotation & Yaw Limit Controller (prismRotation.ts)', () => {
  test('constants define the exact fitted 139.5 degree window and locked rest pose', () => {
    assert.equal(PRISM_YAW_MIN_DEG, -67.0);
    assert.equal(PRISM_YAW_MAX_DEG, 72.5);
    assert.equal(PRISM_PITCH_DEG, 0.0);
    assert.equal(PRISM_ROLL_DEG, 0.0);
    assert.equal(PRISM_YAW_REST_DEG, 14.0);

    // Verify rest pose sits safely inside window
    assert.ok(PRISM_YAW_REST_DEG > PRISM_YAW_MIN_DEG);
    assert.ok(PRISM_YAW_REST_DEG < PRISM_YAW_MAX_DEG);
    assert.equal(PRISM_YAW_MAX_DEG - PRISM_YAW_MIN_DEG, 139.5);
  });

  test('clampYawDeg strictly bounds values and guards NaN / Infinity', () => {
    assert.equal(clampYawDeg(100.0), 72.5);
    assert.equal(clampYawDeg(-100.0), -67.0);
    assert.equal(clampYawDeg(14.0), 14.0);
    assert.equal(clampYawDeg(NaN), 14.0);
    assert.equal(clampYawDeg(Infinity), 14.0);
    assert.equal(clampYawDeg(-Infinity), 14.0);
  });

  test('immediate response when dragging away from a boundary limit (no dead zone)', () => {
    const controller = new PrismRotationController(PRISM_YAW_MAX_DEG);
    assert.equal(controller.getTargetYawDeg(), 72.5);

    // Drag further right (into max limit) -> remains clamped at 72.5
    controller.onDrag(500); // 500 px right
    assert.equal(controller.getTargetYawDeg(), 72.5);
    assert.equal(controller.isPushingLimit(), true);

    // On the very next input frame, drag left by just 1px -> MUST decrease immediately!
    const updated = controller.onDrag(-1);
    assert.ok(updated < 72.5, `Expected yaw to immediately decrease from limit, got ${updated}`);
    assert.ok(updated >= PRISM_YAW_MIN_DEG);

    // Repeat for MIN limit (-67.0)
    controller.setTargetYaw(PRISM_YAW_MIN_DEG);
    assert.equal(controller.getTargetYawDeg(), -67.0);

    controller.onDrag(-500); // 500 px left
    assert.equal(controller.getTargetYawDeg(), -67.0);

    // Dragging right by 1px responds on the very next frame
    const updatedFromMin = controller.onDrag(1);
    assert.ok(updatedFromMin > -67.0, `Expected yaw to immediately increase from min limit, got ${updatedFromMin}`);
  });

  test('zeroes inertia velocity when hitting a limit (no bounce beyond limit)', () => {
    const controller = new PrismRotationController(70.0);

    // Simulate high velocity toward max limit
    controller.onDrag(100, 16.6); // moving right
    assert.ok(controller.getVelocityDegPerMs() > 0);

    // Step inertia until max limit is hit
    for (let frame = 0; frame < 50; frame++) {
      controller.updateInertia(16.6);
      const yaw = controller.getTargetYawDeg();
      assert.ok(yaw <= PRISM_YAW_MAX_DEG, `Yaw ${yaw} exceeded MAX limit`);
      assert.ok(yaw >= PRISM_YAW_MIN_DEG, `Yaw ${yaw} went below MIN limit`);
      assert.ok(!Number.isNaN(yaw));
    }

    assert.equal(controller.getTargetYawDeg(), PRISM_YAW_MAX_DEG);
    assert.equal(controller.getVelocityDegPerMs(), 0.0);
  });

  test('property test: 10,000 random drag, flick, inertia, keyboard and parallax inputs stay strictly within [MIN, MAX]', () => {
    const controller = new PrismRotationController(PRISM_YAW_REST_DEG);

    // Pseudo-random deterministic sequence
    let seed = 123456789;
    function rand() {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    }

    for (let i = 0; i < 10000; i++) {
      const mode = Math.floor(rand() * 5);

      if (mode === 0) {
        // Normal drag
        const deltaPx = (rand() - 0.5) * 40;
        controller.onDrag(deltaPx, 16.6);
      } else if (mode === 1) {
        // Huge flick / stress test (thousands of pixels)
        const hugeDeltaPx = (rand() - 0.5) * 8000;
        controller.onDrag(hugeDeltaPx, 16.6);
      } else if (mode === 2) {
        // Inertia step
        const dt = 8 + rand() * 24;
        controller.updateInertia(dt);
      } else if (mode === 3) {
        // Corrupted / edge input (NaN, Infinity, 0)
        const edge = [NaN, Infinity, -Infinity, 0, 1e9, -1e9][Math.floor(rand() * 6)];
        controller.onDrag(edge, 16.6);
      } else if (mode === 4) {
        // Programmatic set
        const setVal = (rand() - 0.5) * 360;
        controller.setTargetYaw(setVal);
      }

      const targetYaw = controller.getTargetYawDeg();
      assert.ok(!Number.isNaN(targetYaw), `Target yaw became NaN at iteration ${i}`);
      assert.ok(Number.isFinite(targetYaw), `Target yaw became non-finite at iteration ${i}`);
      assert.ok(targetYaw >= PRISM_YAW_MIN_DEG - 0.001, `Target yaw ${targetYaw} < MIN at iteration ${i}`);
      assert.ok(targetYaw <= PRISM_YAW_MAX_DEG + 0.001, `Target yaw ${targetYaw} > MAX at iteration ${i}`);

      // Verify displayed yaw with random parallax and idle wobble
      const idleWobble = (rand() - 0.5) * 2.0;
      const parallax = (rand() - 0.5) * 4.0;
      const displayedYaw = controller.getDisplayedYawDeg(idleWobble, parallax);

      assert.ok(!Number.isNaN(displayedYaw), `Displayed yaw became NaN at iteration ${i}`);
      assert.ok(Number.isFinite(displayedYaw), `Displayed yaw became non-finite at iteration ${i}`);
      assert.ok(displayedYaw >= PRISM_YAW_MIN_DEG - 0.0001, `Displayed yaw ${displayedYaw} < MIN at iteration ${i}`);
      assert.ok(displayedYaw <= PRISM_YAW_MAX_DEG + 0.0001, `Displayed yaw ${displayedYaw} > MAX at iteration ${i}`);

      // Pitch and Roll remain strictly 0.0
      assert.equal(PRISM_PITCH_DEG, 0.0);
      assert.equal(PRISM_ROLL_DEG, 0.0);
    }
  });
});
