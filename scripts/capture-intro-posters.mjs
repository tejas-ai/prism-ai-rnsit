import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { createApp } from '../server/app.mjs';

// Capture the real, current first composition, with UI excluded. These are
// fallback assets, not mockups or test screenshots. Uses a disposable database.
const app = createApp({databasePath:':memory:'});
const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
const browser = await chromium.launch({channel:'msedge'});
try {
  for (const [name, viewport] of [['desktop',{width:1440,height:900}],['mobile',{width:390,height:844}]]) {
    const page = await browser.newPage({viewport, reducedMotion:'reduce'});
    await page.goto(`http://127.0.0.1:${server.address().port}/?prismIntro=1&glass=fake`);
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
    await page.addStyleTag({content:'.prism-intro__topline,.prism-intro__footer,.prism-intro__poster{visibility:hidden!important}'});
    await page.waitForTimeout(200);
    const pixels = await page.screenshot();
    await sharp(pixels).webp({quality:85}).toFile(`public/art/intro/scene-${name}.webp`);
    await page.close();
  }
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); app.locals.close(); }
