import { test, expect } from '@playwright/test';

test('prism stays centered with a loaded galaxy background on laptop and phone', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?prismIntro=1&glass=fake');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
    await expect.poll(() => page.evaluate(() => {
      const p = (window as unknown as { __PRISM_PERF__: { prismLeft: number; prismRight: number } }).__PRISM_PERF__;
      return Math.abs((p.prismLeft + p.prismRight) / 2 - .5);
    })).toBeLessThan(.005);
    const image = await page.locator('.prism-intro__wallpaper').evaluate(e => getComputedStyle(e).backgroundImage);
    expect(image).toContain(width <= 650 ? 'galaxy-mobile.webp' : 'galaxy.webp');
    expect(await page.locator('canvas.prism-intro__canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')?.getError())).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.getByRole('button', { name: 'Skip intro', exact: true }).click();
    await expect(page.locator('.prism-intro__wallpaper')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});
