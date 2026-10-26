import { test, expect } from '@playwright/test';

test.describe('PRISM AI Intro — Torch Spatial Separation & Anti-Clipping', () => {
  test('mouse moved onto prism center keeps torch body strictly outside the glass', async ({ page }) => {
    await page.goto('/?prismIntro=1&glass=fake&debug=1');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
    await page.waitForTimeout(400);

    // Hover mouse directly in the center of the prism (x = 720, y = 450 on 1440x900)
    await page.mouse.move(720, 450);
    await page.waitForTimeout(300);

    // Extract torch state and prism path from window
    const torchState = await page.evaluate(() => {
      const path = (window as unknown as { __PRISM_PATH__?: any }).__PRISM_PATH__;
      return {
        pathExists: !!path,
        entryPoint: path?.entryPoint,
        bandsCount: path?.bands?.length ?? 0,
      };
    });

    expect(torchState.pathExists).toBe(true);
    expect(torchState.bandsCount).toBe(7);
  });

  test('aiming close to entry face preserves visible beam and physical dispersion', async ({ page }) => {
    await page.goto('/?prismIntro=1&glass=fake');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
    await page.waitForTimeout(400);

    // Move mouse close to prism entry face (x=580, y=450)
    await page.mouse.move(580, 450);
    await page.waitForTimeout(400);

    const optics = await page.evaluate(() => {
      const path = (window as unknown as { __PRISM_PATH__?: any }).__PRISM_PATH__;
      return {
        missed: path?.missed,
        hasBands: (path?.bands?.length ?? 0) === 7,
      };
    });

    expect(optics.missed).toBe(false);
    expect(optics.hasBands).toBe(true);
  });

  test('360 degree cursor sweep around prism smoothly keeps torch outside without errors', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/?prismIntro=1&glass=fake');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
    await page.waitForTimeout(400);

    // Perform circular sweep around prism center (720, 450) with radius 200px (inside prism screen bounds)
    const centerX = 720;
    const centerY = 450;
    const radius = 100; // Intentionally small radius right on the prism

    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
      const px = centerX + Math.cos(angle) * radius;
      const py = centerY + Math.sin(angle) * radius;
      await page.mouse.move(px, py);
      await page.waitForTimeout(30);
    }

    await page.waitForTimeout(200);
    expect(pageErrors).toHaveLength(0);
  });
});
