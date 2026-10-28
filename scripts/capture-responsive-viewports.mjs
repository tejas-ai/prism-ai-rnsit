import { chromium } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const brainArtifactDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';
const projectArtifactDir = 'artifacts/responsive-verification';
await mkdir(projectArtifactDir, { recursive: true });

const viewports = [
  { name: 'mobile-320x568', width: 320, height: 568, isMobile: true, hasTouch: true },
  { name: 'mobile-360x800', width: 360, height: 800, isMobile: true, hasTouch: true },
  { name: 'mobile-390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'mobile-412x915', width: 412, height: 915, isMobile: true, hasTouch: true },
  { name: 'tablet-768x1024', width: 768, height: 1024, isMobile: false, hasTouch: true },
  { name: 'desktop-1440x900', width: 1440, height: 900, isMobile: false, hasTouch: false },
];

const app = createApp({ databasePath: ':memory:', rateLimit: 100000 });
const server = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
const port = server.address().port;

let browser;
for (const channel of ['chrome', 'msedge', undefined]) {
  try {
    browser = await chromium.launch({ channel, headless: true });
    break;
  } catch (e) {
    // try next
  }
}

if (!browser) {
  throw new Error('Could not launch browser');
}

const records = [];

try {
  for (const vp of viewports) {
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
    });

    const consoleErrors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', err => consoleErrors.push(err.message));

    await page.goto(`http://127.0.0.1:${port}/?prismIntro=1&quality=high&glass=real`);
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
    await page.waitForTimeout(2000);

    const metrics = await page.evaluate(() => {
      const perf = window.__PRISM_PERF__ || {};
      const hud = document.querySelector('.prism-optics-hud');
      const enterBtn = document.querySelector('.prism-intro__enter');
      const enterRect = enterBtn ? enterBtn.getBoundingClientRect() : null;
      return {
        perf,
        enterVisible: Boolean(enterBtn && enterRect.width > 0 && enterRect.height > 0 && enterRect.top >= 0 && enterRect.bottom <= window.innerHeight),
        enterRect: enterRect ? { top: enterRect.top, left: enterRect.left, width: enterRect.width, height: enterRect.height } : null,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });

    const filename = `${vp.name}.png`;
    const localPath = path.join(projectArtifactDir, filename);
    await page.screenshot({ path: localPath });

    if (existsSync(brainArtifactDir)) {
      const brainPath = path.join(brainArtifactDir, filename);
      await copyFile(localPath, brainPath);
    }

    records.push({
      ...vp,
      metrics,
      errors: consoleErrors,
      screenshot: localPath,
    });
    console.log(`Captured ${vp.name}: enterVisible=${metrics.enterVisible}, fanWidthRatio=${metrics.perf?.fanWidthRatio?.toFixed(3)}, errors=${consoleErrors.length}`);
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise(r => server.close(r));
  app.locals.close();
}

console.log('All responsive verification viewports captured successfully!');
