import { chromium } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const brainArtifactDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';
const outDir = 'artifacts/hero-verification';
await mkdir(outDir, { recursive: true });

const app = createApp({ databasePath: ':memory:', rateLimit: 100000 });
const server = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
const port = server.address().port;

let browser;
for (const channel of ['chrome', 'msedge', undefined]) {
  try {
    browser = await chromium.launch({ channel, headless: true });
    break;
  } catch (e) {}
}

const targets = [
  { name: 'hero-desktop-1440x900', width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: 'hero-mobile-390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'hero-mobile-360x800', width: 360, height: 800, isMobile: true, hasTouch: true },
];

try {
  for (const t of targets) {
    const page = await browser.newPage({
      viewport: { width: t.width, height: t.height },
      deviceScaleFactor: 1,
      isMobile: t.isMobile,
      hasTouch: t.hasTouch,
    });

    // Bypass intro to go directly inside website
    await page.addInitScript(() => {
      localStorage.setItem('prism:intro:automated-test-bypass:v2', '1');
    });

    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', err => consoleErrors.push(err.message));

    await page.goto(`http://127.0.0.1:${port}/`);
    await page.locator('h1#hero-title').waitFor();
    await page.waitForTimeout(2000);

    const videoInfo = await page.evaluate(() => {
      const vid = document.querySelector('video.hero-media-element');
      return {
        found: Boolean(vid),
        src: vid?.currentSrc || vid?.src,
        paused: vid?.paused,
        readyState: vid?.readyState,
        videoWidth: vid?.videoWidth,
        videoHeight: vid?.videoHeight,
      };
    });

    const filename = `${t.name}.png`;
    const localPath = path.join(outDir, filename);
    await page.screenshot({ path: localPath });

    if (existsSync(brainArtifactDir)) {
      const brainPath = path.join(brainArtifactDir, filename);
      await copyFile(localPath, brainPath);
    }

    console.log(`Captured ${t.name}: video=${JSON.stringify(videoInfo)}, errors=${consoleErrors.length}`);
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise(r => server.close(r));
  app.locals.close();
}

console.log('Hero video verification captures complete!');
