import { test, expect } from '@playwright/test';

interface PrismState {
  yawDeg: number;
  minDeg: number;
  maxDeg: number;
  interactionMode?: string;
  dragTarget?: string | null;
  isPrismDragging?: boolean;
}

interface PrismTorchState {
  pos: [number, number, number];
  angleDeg: number;
  dir: [number, number, number];
  missed: boolean;
  setTorch: (x: number, y: number, angleDeg: number) => void;
}

test.describe('PRISM AI Intro — Complete Separation of Torch & Prism Controls', () => {
  test('moving the torch left, right, up, down, or rapidly does NOT rotate the prism', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?prismIntro=1&debug=1&test=1');

    const canvas = page.locator('.prism-intro__canvas');
    await canvas.waitFor();
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
    await page.waitForTimeout(300);

    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();

    // 1. Initial rest pose yaw
    const initialPrism = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    expect(initialPrism).toBeDefined();
    const initialYaw = initialPrism!.yawDeg;
    expect(Math.abs(initialYaw - 14.0)).toBeLessThanOrEqual(2.0);

    // 2. Move torch left and right across the upper half of screen
    for (let x = box!.x + 100; x <= box!.x + 600; x += 100) {
      await page.mouse.move(x, box!.y + 200);
      await page.waitForTimeout(40);
    }

    const stateAfterHorizontalMove = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    expect(Math.abs(stateAfterHorizontalMove!.yawDeg - initialYaw)).toBeLessThan(0.05);

    // 3. Move torch up and down on the left side
    for (let y = box!.y + 150; y <= box!.y + 750; y += 100) {
      await page.mouse.move(box!.x + 150, y);
      await page.waitForTimeout(40);
    }

    const stateAfterVerticalMove = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    expect(Math.abs(stateAfterVerticalMove!.yawDeg - initialYaw)).toBeLessThan(0.05);

    // 4. Rapid zigzag mouse movement across the entire viewport
    const points = [
      { x: box!.x + 100, y: box!.y + 100 },
      { x: box!.x + 400, y: box!.y + 800 },
      { x: box!.x + 200, y: box!.y + 300 },
      { x: box!.x + 500, y: box!.y + 150 },
      { x: box!.x + 100, y: box!.y + 600 },
    ];
    for (const pt of points) {
      await page.mouse.move(pt.x, pt.y, { steps: 3 });
      await page.waitForTimeout(30);
    }

    const stateAfterRapidMove = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    // Prism yaw must remain strictly identical to initial yaw!
    expect(Math.abs(stateAfterRapidMove!.yawDeg - initialYaw)).toBeLessThan(0.05);

    // 5. Verify torch followed pointer
    const torchState = await page.evaluate(() => (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__);
    expect(torchState).toBeDefined();
    expect(torchState!.pos).toBeDefined();

    expect(consoleErrors).toEqual([]);
  });

  test('clicking and dragging on empty space adjusts torch aim without rotating prism', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?prismIntro=1&debug=1&test=1');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });

    const canvas = page.locator('.prism-intro__canvas');
    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();

    const initialPrism = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    const initialYaw = initialPrism!.yawDeg;

    // Start mouse drag in empty space on the far left (off the prism)
    const startX = box!.x + 100;
    const startY = box!.y + 450;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 300, startY - 200, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(200);

    const prismAfterAim = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    // Prism yaw must NOT change from torch aiming!
    expect(Math.abs(prismAfterAim!.yawDeg - initialYaw)).toBeLessThan(0.05);
  });

  test('dragging directly on the prism rotates glass with inertia; torch maintains orientation', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?prismIntro=1&debug=1&test=1');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });

    const canvas = page.locator('.prism-intro__canvas');
    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();

    const cx = box!.x + box!.width / 2;
    const cy = box!.y + box!.height / 2;

    const initialPrism = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    const initialYaw = initialPrism!.yawDeg;

    // Move to prism center, wait for torch damping to settle at pointer, then press down
    await page.mouse.move(cx, cy);
    await page.waitForTimeout(300);
    await page.mouse.down();

    // Record torch position at the moment prism drag begins
    const torchAtDragStart = await page.evaluate(() => (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__);
    const dragStartTorchX = torchAtDragStart!.pos[0];

    // Drag prism to the right
    await page.mouse.move(cx + 150, cy, { steps: 5 });
    await page.mouse.up();

    // Allow rotational inertia to decelerate and settle
    await page.waitForTimeout(500);

    const rotatedPrism = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    // Prism yaw must have rotated to a new angle greater than initial
    expect(rotatedPrism!.yawDeg).toBeGreaterThan(initialYaw + 10.0);

    // Torch position must NOT have been dragged along by the prism drag
    const torchAfterPrismDrag = await page.evaluate(() => (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__);
    expect(Math.abs(torchAfterPrismDrag!.pos[0] - dragStartTorchX)).toBeLessThan(0.1);

    // Now move the torch around AFTER the prism was rotated
    const settledYaw = rotatedPrism!.yawDeg;
    await page.mouse.move(box!.x + 120, box!.y + 200, { steps: 3 });
    await page.waitForTimeout(100);
    await page.mouse.move(box!.x + 120, box!.y + 600, { steps: 3 });
    await page.waitForTimeout(100);

    const prismAfterTorchMove = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    // Prism must stay at its new rotated orientation!
    expect(Math.abs(prismAfterTorchMove!.yawDeg - settledYaw)).toBeLessThan(0.05);
  });

  test('optical ray path dynamically recalculates when illuminating rotated prism', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?prismIntro=1&debug=1&test=1');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });

    // Set torch to aim directly into prism
    await page.evaluate(() => {
      const t = (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__;
      t?.setTorch(-4.5, 0.78, 8.5);
    });
    await page.waitForTimeout(150);

    const path1 = await page.evaluate(() => (window as unknown as { __PRISM_PATH__?: { missed: boolean; exitPoint: [number, number, number] } }).__PRISM_PATH__);
    expect(path1).toBeDefined();
    expect(path1!.missed).toBe(false);
    const exitY1 = path1!.exitPoint[1];

    // Rotate prism to +35 deg
    await page.evaluate(() => {
      const p = (window as unknown as { __PRISM_STATE__?: { setYaw: (deg: number) => void } }).__PRISM_STATE__;
      p?.setYaw(35.0);
    });
    await page.waitForTimeout(150);

    const path2 = await page.evaluate(() => (window as unknown as { __PRISM_PATH__?: { missed: boolean; exitPoint: [number, number, number] } }).__PRISM_PATH__);
    expect(path2).toBeDefined();
    // Rotation of prism faces must update ray exit geometry
    expect(path2!.exitPoint[1]).not.toBe(exitY1);
  });
});
