import { test, expect } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

test('phone controls fit narrow screens and rotation keeps the intro usable', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?prismIntro=1&glass=fake');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
  await expect(page.getByRole('button', { name: 'Enter the PRISM AI', exact: true })).toBeVisible();
  for (const [width, height] of [[390, 844], [320, 568], [360, 680], [844, 390], [390, 700]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.locator('.prism-intro').evaluate(e => e.clientHeight)).toBe(height);
    const rects = await page.locator('.prism-intro button').evaluateAll(els => els.map(e => e.getBoundingClientRect().toJSON()));
    for (const rect of rects) {
      expect(rect.width).toBeGreaterThanOrEqual(44);
      expect(rect.height).toBeGreaterThanOrEqual(44);
      expect(rect.left).toBeGreaterThanOrEqual(0);
      expect(rect.right).toBeLessThanOrEqual(width);
      expect(rect.bottom).toBeLessThanOrEqual(height);
    }
    const brand = await page.locator('.prism-intro__brand').boundingBox();
    for (const rect of rects.slice(0, 2)) {
      expect(brand!.x + brand!.width <= rect.left || rect.right <= brand!.x).toBeTruthy();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  }
  await page.getByRole('button', { name: 'Toggle optical physics data overlay' }).tap();
  await expect(page.getByLabel('Live Optical Measurements')).toBeVisible();
  await page.getByRole('button', { name: 'Toggle optical physics data overlay' }).tap();
  await expect(page.getByLabel('Live Optical Measurements')).toHaveCount(0);
  await page.getByRole('button', { name: 'Enter the PRISM AI', exact: true }).tap();
  await expect(page.getByTestId('prism-entrance')).toHaveCount(0);
  await page.getByRole('button', { name: 'Open menu', exact: true }).tap();
  await expect(page.getByRole('dialog', { name: 'EXPLORE YOUR PRISM' })).toBeVisible();
});

test('a native touch drag aims the light without scrolling or rotating the prism', async ({ page, context }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/?prismIntro=1&glass=fake&test=1');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
  const read = () => page.evaluate(() => {
    const w = window as unknown as { __PRISM_STATE__: { yawDeg: number; dragTarget: string | null }; __PRISM_TORCH__: { angleDeg: number } };
    return { yaw: w.__PRISM_STATE__.yawDeg, target: w.__PRISM_STATE__.dragTarget, angle: w.__PRISM_TORCH__.angleDeg };
  });
  const before = await read();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 320, y: 240, id: 1 }] });
  for (let y = 250; y <= 320; y += 10) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 320, y, id: 1 }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(async () => Math.abs((await read()).angle - before.angle)).toBeGreaterThan(1);
  expect(Math.abs((await read()).yaw - before.yaw)).toBeLessThan(.1);
  await expect.poll(async () => (await read()).target).toBeNull();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(errors).toEqual([]);
  const skip = await page.getByRole('button', { name: 'Skip intro', exact: true }).boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: skip!.x + skip!.width / 2, y: skip!.y + skip!.height / 2, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.getByTestId('prism-entrance')).toHaveCount(0);
});
