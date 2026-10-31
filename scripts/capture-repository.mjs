import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createApp } from '../server/app.mjs';

// Capture the local production build without using member data or production APIs.
const directory = 'docs/screenshots';
await mkdir(directory, { recursive: true });
const app = createApp({ databasePath: ':memory:' });
const server = app.listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
let browser;
const captures = [];
try {
  browser = await chromium.launch({ channel: 'msedge' });
  for (const [device, width, height] of [
    ['desktop', 1440, 900], ['tablet', 768, 1024], ['phone', 390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/?prismIntro=0`);
    await page.locator('.spectrum-navigation').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${directory}/${device}-home.png` });
    await page.getByRole('button', { name: /Impact/ }).click();
    await page.waitForTimeout(500);
    const metrics = await page.evaluate(() => ({
      gap: document.querySelector('.spectrum-navigation').getBoundingClientRect().top
        - document.querySelector('.site-header').getBoundingClientRect().bottom,
      overflow: document.documentElement.scrollWidth > innerWidth,
    }));
    await page.screenshot({ path: `${directory}/${device}-spectrum.png` });
    captures.push({ device, width, height, ...metrics, errors });
    await page.close();
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  app.locals.close();
}
await writeFile(`${directory}/capture.json`, JSON.stringify({
  capturedAt: new Date().toISOString(),
  sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  environment: 'Local production build, isolated demonstration data, reduced motion, intro bypassed',
  captures,
}, null, 2) + '\n');
console.log(JSON.stringify(captures, null, 2));
if (captures.some(c => Math.abs(c.gap) > 0.5 || c.overflow || c.errors.length)) process.exitCode = 1;
