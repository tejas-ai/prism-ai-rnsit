import { test, expect } from '@playwright/test';

interface PrismState {
  yawDeg: number;
  minDeg: number;
  maxDeg: number;
}

test.describe('PRISM AI Intro — Prism Yaw Limits & Kinematics', () => {
  test('drags far right and far left via mouse, verifying [MIN, MAX] bounds and immediate turnaround', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1917, height: 797 });
    await page.goto('/?prismIntro=1&debug=1&test=1');

    const canvas = page.locator('.prism-intro__canvas');
    await canvas.waitFor();
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
    await page.waitForTimeout(300);

    // Initial state: yaw is at rest pose (+14.0 deg)
    const initialState = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    expect(initialState).toBeDefined();
    expect(initialState?.minDeg).toBe(-67.0);
    expect(initialState?.maxDeg).toBe(72.5);
    expect(Math.abs(initialState!.yawDeg - 14.0)).toBeLessThanOrEqual(2.0);

    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();
    const cx = box!.x + box!.width / 2;
    const cy = box!.y + box!.height / 2;

    // 1. Drag FAR RIGHT by 3000px (thousands of pixels)
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    for (let step = 0; step < 15; step++) {
      await page.mouse.move(cx + (step + 1) * 200, cy, { steps: 2 });
    }
    await page.mouse.up();
    await page.waitForTimeout(500); // Allow inertia to settle

    // Read state at MAX limit
    const maxState = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    expect(maxState).toBeDefined();
    // Extremes reach MAX within 0.5 degrees and NEVER exceed it
    expect(maxState!.yawDeg).toBeGreaterThanOrEqual(72.0);
    expect(maxState!.yawDeg).toBeLessThanOrEqual(72.5001);

    // 2. Immediate turnaround: Drag back to the left by just 20px
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx - 20, cy, { steps: 2 });
    await page.mouse.up();
    await page.waitForTimeout(100);

    const turnaroundState = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    expect(turnaroundState!.yawDeg).toBeLessThan(72.5);

    // 3. Drag FAR LEFT by 4000px
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    for (let step = 0; step < 20; step++) {
      await page.mouse.move(cx - (step + 1) * 200, cy, { steps: 2 });
    }
    await page.mouse.up();
    await page.waitForTimeout(500); // Allow inertia to settle

    // Read state at MIN limit
    const minState = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    expect(minState).toBeDefined();
    // Extremes reach MIN within 0.5 degrees and NEVER exceed it
    expect(minState!.yawDeg).toBeLessThanOrEqual(-66.5);
    expect(minState!.yawDeg).toBeGreaterThanOrEqual(-67.0001);

    // Assert zero console errors
    expect(consoleErrors).toEqual([]);
  });

  test('enforces limits on touch drag and verifies Skip, Enter, and Escape still dismiss', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1917, height: 797 });
    await page.goto('/?prismIntro=1&debug=1&test=1');

    const canvas = page.locator('.prism-intro__canvas');
    await canvas.waitFor();
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });

    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();
    const cx = box!.x + box!.width / 2;
    const cy = box!.y + box!.height / 2;

    // Simulate touch drag far right
    await canvas.dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: cx, clientY: cy });
    for (let step = 1; step <= 10; step++) {
      await windowDispatch(page, 'pointermove', { pointerId: 1, pointerType: 'touch', clientX: cx + step * 300, clientY: cy });
    }
    await windowDispatch(page, 'pointerup', { pointerId: 1, pointerType: 'touch', clientX: cx + 3000, clientY: cy });
    await page.waitForTimeout(300);

    const touchMaxState = await page.evaluate(() => (window as unknown as { __PRISM_STATE__?: PrismState }).__PRISM_STATE__);
    expect(touchMaxState!.yawDeg).toBeGreaterThanOrEqual(72.0);
    expect(touchMaxState!.yawDeg).toBeLessThanOrEqual(72.5001);

    // Verify Skip Intro button works
    const skipButton = page.getByRole('button', { name: 'Skip intro' });
    await expect(skipButton).toBeVisible();
    await skipButton.click();
    await expect(page.getByTestId('prism-entrance')).toBeHidden();

    expect(consoleErrors).toEqual([]);
  });

  test('Escape key and Enter CTA still dismiss the intro cleanly', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    // Test Escape dismissal
    await page.goto('/?prismIntro=1&debug=1&test=1');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('prism-entrance')).toBeHidden();

    // Test Enter button dismissal
    await page.goto('/?prismIntro=1&debug=1&test=1');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
    const enterBtn = page.getByRole('button', { name: /Enter (the )?PRISM AI/i });
    await expect(enterBtn).toBeVisible();
    await enterBtn.click();
    await expect(page.getByTestId('prism-entrance')).toBeHidden();

    expect(consoleErrors).toEqual([]);
  });
});

async function windowDispatch(page: any, eventType: string, eventInit: any) {
  await page.evaluate(({ type, init }: { type: string; init: any }) => {
    window.dispatchEvent(new PointerEvent(type, init));
  }, { type: eventType, init: eventInit });
}
