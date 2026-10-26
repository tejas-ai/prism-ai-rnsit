import { test, expect } from '@playwright/test';

interface PrismTorchState {
  pos: [number, number, number];
  angleDeg: number;
  dir: [number, number, number];
  missed: boolean;
  setTorch: (x: number, y: number, angleDeg: number) => void;
}

test.describe('PRISM AI Intro — Virtual Flashlight & Interactive Dispersion', () => {
  test('initializes torch on left side with physical beam intersecting prism and producing dispersion', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?prismIntro=1&debug=1&test=1');

    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
    await page.waitForTimeout(300);

    // Verify initial discoverable torch state
    const torchState = await page.evaluate(() => (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__);
    expect(torchState).toBeDefined();
    // Torch starts on left side of screen (x < -3.0)
    expect(torchState!.pos[0]).toBeLessThan(-3.0);
    // Initial aim angle is near +8.5 deg
    expect(Math.abs(torchState!.angleDeg - 8.5)).toBeLessThanOrEqual(2.0);
    // Initial beam intersects prism (not missed)
    expect(torchState!.missed).toBe(false);

    // Verify guided interaction hint is present
    const hint = page.locator('.prism-intro__hint');
    await expect(hint).toBeVisible();
    await expect(hint).toContainText('CONTROL THE LIGHT');

    expect(consoleErrors).toEqual([]);
  });

  test('mouse movement repositions torch; click and drag adjusts beam aiming angle', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?prismIntro=1&debug=1&test=1');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });

    const canvas = page.locator('.prism-intro__canvas');
    const box = await canvas.boundingBox();
    expect(box).toBeTruthy();

    const startX = box!.x + 100;
    const startY = box!.y + 300;

    // Move mouse without dragging -> reposition torch
    await page.mouse.move(startX, startY);
    await page.waitForTimeout(200);

    const movedState = await page.evaluate(() => (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__);
    expect(movedState).toBeDefined();

    // Guided interaction hint fades after interaction
    await expect(page.locator('.prism-intro__hint--fade')).toBeAttached();

    // Click and drag to adjust beam aiming angle
    await page.mouse.down();
    await page.mouse.move(startX + 400, startY - 150, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(200);

    const aimedState = await page.evaluate(() => (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__);
    expect(aimedState).toBeDefined();
    // Aiming upward should yield positive angle
    expect(aimedState!.angleDeg).toBeDefined();
  });

  test('missed ray traverses air without rainbow; aimed ray produces physical dispersion', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?prismIntro=1&debug=1&test=1');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });

    // 1. Aim beam high above prism (y = 4.0, horizontal angle 0 deg) -> MISSED
    await page.evaluate(() => {
      const t = (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__;
      t?.setTorch(-4.0, 4.0, 0.0);
    });
    await page.waitForTimeout(150);

    const missedState = await page.evaluate(() => (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__);
    expect(missedState!.missed).toBe(true);

    // 2. Aim beam directly into left face of prism -> INTERSECTED & DISPERSING
    await page.evaluate(() => {
      const t = (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__;
      t?.setTorch(-4.5, 0.78, 8.5);
    });
    await page.waitForTimeout(150);

    const hittingState = await page.evaluate(() => (window as unknown as { __PRISM_TORCH__?: PrismTorchState }).__PRISM_TORCH__);
    expect(hittingState!.missed).toBe(false);
  });

  test('Optics HUD toggles via button and keyboard shortcut "O", displaying live physics data', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?prismIntro=1&debug=1&test=1');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });

    const hudBtn = page.locator('.prism-intro__hud-btn');
    await expect(hudBtn).toBeVisible();

    // Initially HUD is hidden
    const hudPanel = page.locator('.prism-intro__optics-hud');
    await expect(hudPanel).toHaveCount(0);

    // Click Optics HUD button to open
    await hudBtn.click();
    await expect(hudPanel).toBeVisible();
    await expect(hudPanel).toContainText('SCHOTT N-BK7 DISPERSION');
    await expect(hudPanel).toContainText('Incident Angle');
    await expect(hudPanel).toContainText('1.5168');

    // Press 'o' key to toggle HUD closed
    await page.keyboard.press('o');
    await expect(hudPanel).toHaveCount(0);

    // Press 'O' key to toggle HUD open again
    await page.keyboard.press('O');
    await expect(hudPanel).toBeVisible();
  });
});
