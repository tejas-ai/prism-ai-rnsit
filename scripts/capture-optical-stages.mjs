import { chromium } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { mkdir } from 'node:fs/promises';

const outDir = 'artifacts/intro-r1b/stages';
await mkdir(outDir, { recursive: true });

const app = createApp({ databasePath: ':memory:', rateLimit: 100000 });
const server = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  for (const [vpName, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      hasTouch: vpName === 'mobile',
      isMobile: vpName === 'mobile',
    });
    await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));

    // Stage 1: Entrance (~25% progress)
    await page.goto(`http://127.0.0.1:${server.address().port}/?prismIntro=1`);
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
    await page.waitForTimeout(450); // early entrance stage
    await page.screenshot({ path: `${outDir}/${vpName}-stage1-entrance.png` });

    // Stage 2: Internal dispersion (~60% progress)
    await page.waitForTimeout(650); // internal dispersion stage
    await page.screenshot({ path: `${outDir}/${vpName}-stage2-internal-dispersion.png` });

    // Stage 3: Exit / Ready (100% progress)
    await page.waitForTimeout(1400); // fully calibrated exit stage
    await page.screenshot({ path: `${outDir}/${vpName}-stage3-exit-ready.png` });

    await page.close();
  }
} finally {
  await browser.close();
  await new Promise(r => server.close(r));
  app.locals.close();
}
console.log('Successfully captured optical stages screenshots in', outDir);
