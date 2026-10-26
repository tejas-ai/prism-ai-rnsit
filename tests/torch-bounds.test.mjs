import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPrismSurfaceRadius,
  getSafeTorchPosition,
  isPointInPrismVolume,
  PRISM_LOCAL_VERTS,
} from '../src/torchBounds.ts';

test('PRISM AI Torch Spatial Boundaries & Proximity (torchBounds.ts)', async (t) => {
  await t.test('calculates accurate prism surface radius at cardinal angles for yaw = 0', () => {
    // Left face (phi = pi)
    const rLeft = getPrismSurfaceRadius(Math.PI, 0);
    assert.ok(Math.abs(rLeft - 1.08) < 1e-3, `Expected left face radius ~1.08, got ${rLeft}`);

    // Right face (phi = 0)
    const rRight = getPrismSurfaceRadius(0, 0);
    assert.ok(Math.abs(rRight - 1.08) < 1e-3, `Expected right face radius ~1.08, got ${rRight}`);

    // Apex (phi = pi/2)
    const rTop = getPrismSurfaceRadius(Math.PI / 2, 0);
    assert.ok(Math.abs(rTop - 0.866) < 1e-3, `Expected apex radius ~0.866, got ${rTop}`);

    // Base (phi = -pi/2)
    const rBottom = getPrismSurfaceRadius(-Math.PI / 2, 0);
    assert.ok(Math.abs(rBottom - 0.866) < 1e-3, `Expected base radius ~0.866, got ${rBottom}`);
  });

  await t.test('preserves position when torch is comfortably outside safe perimeter', () => {
    const res = getSafeTorchPosition({
      desiredX: -5.4,
      desiredY: 0.056,
      aimAngleRad: 0.148,
      mobileScale: 1.0,
      mobileOffsetX: 0,
      prismPivotY: 0.8785,
    });
    assert.equal(res.clamped, false);
    assert.ok(Math.abs(res.x - (-5.4)) < 1e-5);
    assert.ok(Math.abs(res.y - 0.056) < 1e-5);
  });

  await t.test('safely clamps position when cursor moves close to or inside prism', () => {
    // Attempt to place torch at x = -0.5, y = 0.8785 (inside prism)
    const res = getSafeTorchPosition({
      desiredX: -0.5,
      desiredY: 0.8785,
      aimAngleRad: 0, // Aiming at prism
      mobileScale: 1.0,
      mobileOffsetX: 0,
      prismPivotY: 0.8785,
      currentX: -3.0,
      currentY: 0.8785,
    });

    assert.equal(res.clamped, true);
    // Left face is at x = -1.0. With minSafeR = 1.0 + 0.50 = 1.50, x must be <= -1.50
    assert.ok(res.x <= -1.49, `Expected x <= -1.49, got ${res.x}`);
    const distToCenter = Math.hypot(res.x, res.y - 0.8785);
    assert.ok(distToCenter >= res.prismSurfaceR + 0.499);
  });

  await t.test('enforces extra tail clearance when flashlight is aimed away from prism', () => {
    // Torch on left side (phi = pi), aiming left (aimAngleRad = pi) -> tail points toward prism!
    const res = getSafeTorchPosition({
      desiredX: -1.2,
      desiredY: 0.8785,
      aimAngleRad: Math.PI, // Aiming away from prism!
      mobileScale: 1.0,
      mobileOffsetX: 0,
      prismPivotY: 0.8785,
    });

    assert.equal(res.clamped, true);
    // minSafeR must include extra tail clearance (~1.08)
    assert.ok(res.minSafeR >= 1.0 + 0.50 + 1.07, `Expected minSafeR >= 2.57, got ${res.minSafeR}`);
    assert.ok(res.x <= -2.57, `Expected x <= -2.57, got ${res.x}`);
  });

  await t.test('handles cursor dead-center gracefully without NaN or snapping', () => {
    const res = getSafeTorchPosition({
      desiredX: 0.0,
      desiredY: 0.8785,
      aimAngleRad: 0,
      mobileScale: 1.0,
      mobileOffsetX: 0,
      prismPivotY: 0.8785,
      currentX: -2.5,
      currentY: 0.8785,
    });

    assert.equal(res.clamped, true);
    assert.ok(!Number.isNaN(res.x));
    assert.ok(!Number.isNaN(res.y));
    // Since current was on left (-2.5), it clamps safely to left perimeter
    assert.ok(res.x < -1.4);
  });

  await t.test('isPointInPrismVolume accurately classifies internal vs external points', () => {
    // Center of prism
    assert.equal(isPointInPrismVolume(0, 0.8785, 0, 1.0, 0, 0.8785, 0), true);

    // Far outside left
    assert.equal(isPointInPrismVolume(-3.0, 0.8785, 0, 1.0, 0, 0.8785, 0), false);

    // Far outside right
    assert.equal(isPointInPrismVolume(3.0, 0.8785, 0, 1.0, 0, 0.8785, 0), false);

    // Far above
    assert.equal(isPointInPrismVolume(0, 3.0, 0, 1.0, 0, 0.8785, 0), false);

    // Inside at yaw = 30 deg
    const yaw30 = (30 * Math.PI) / 180;
    assert.equal(isPointInPrismVolume(0, 0.8785, 0, 1.0, 0, 0.8785, yaw30), true);
  });

  await t.test('property test: 10,000 random configurations verify zero torch body intersection', () => {
    const TORCH_BODY_LENGTH = 1.08;
    const TORCH_RADIUS = 0.22;

    for (let i = 0; i < 10000; i++) {
      const desiredX = (Math.random() - 0.5) * 10;
      const desiredY = (Math.random() - 0.5) * 6 + 0.8785;
      const aimAngleRad = (Math.random() - 0.5) * Math.PI * 2;
      const yawRad = ((Math.random() * 139.5 - 67.0) * Math.PI) / 180;
      const mobileScale = Math.random() > 0.5 ? 1.0 : 0.70;
      const mobileOffsetX = mobileScale < 1.0 ? -0.15 : 0.0;
      const prismPivotY = 0.8785;

      const safe = getSafeTorchPosition({
        desiredX,
        desiredY,
        aimAngleRad,
        mobileScale,
        mobileOffsetX,
        prismPivotY,
        prismYawRad: yawRad,
      });

      // Sample 5 points along the flashlight axis from lens (s = 0) to tail (s = 1)
      const uX = Math.cos(aimAngleRad);
      const uY = Math.sin(aimAngleRad);

      for (let s = 0; s <= 1.0; s += 0.25) {
        // Point along body: P(s) = Lens - s * bodyLength * u
        const px = safe.x - s * TORCH_BODY_LENGTH * mobileScale * uX;
        const py = safe.y - s * TORCH_BODY_LENGTH * mobileScale * uY;
        const pz = 0;

        // Verify point is NOT inside prism volume (with 0 margin)
        const inside = isPointInPrismVolume(
          px,
          py,
          pz,
          mobileScale,
          mobileOffsetX,
          prismPivotY,
          yawRad,
          0.0
        );

        assert.equal(
          inside,
          false,
          `Torch body point at s=${s} penetrated prism! px=${px}, py=${py}, safeX=${safe.x}, safeY=${safe.y}`
        );
      }
    }
  });
});
