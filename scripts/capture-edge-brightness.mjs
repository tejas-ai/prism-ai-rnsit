import { chromium } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { mkdir, copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

const outDir = 'artifacts/intro-edge-brightness';
const artifactBrainDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';
await mkdir(outDir, { recursive: true });

const app = createApp({ databasePath: ':memory:', rateLimit: 100000 });
const server = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
const port = server.address().port;

const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // 1. Edge Brightness at 1917x797 across the 4 key yaws: -67.0°, 0.0°, +14.0°, +72.5°
  const yaws = [-67.0, 0.0, 14.0, 72.5];
  for (const yaw of yaws) {
    const page = await browser.newPage({
      viewport: { width: 1917, height: 797 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));

    const url = `http://127.0.0.1:${port}/?prismIntro=1&quality=high&glass=fake&yaw=${yaw}`;
    await page.goto(url);
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
    await page.waitForTimeout(2000);

    const filename = `edge-yaw-${yaw < 0 ? 'neg' + Math.abs(yaw).toFixed(1) : 'pos' + yaw.toFixed(1)}.png`;
    const fullPath = resolve(outDir, filename);
    await page.screenshot({ path: fullPath });
    console.log(`Captured edge brightness screenshot at yaw ${yaw}°: ${fullPath}`);

    // Copy to brain artifact directory
    await copyFile(fullPath, resolve(artifactBrainDir, filename));
    await page.close();
  }

  // 2. Extrusion Depths D = 0.46, 0.8, 1.2 at Rest Yaw (+14°) at 1440x900
  for (const depth of [0.46, 0.8, 1.2]) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));

    const url = `http://127.0.0.1:${port}/?prismIntro=1&quality=high&glass=fake&depth=${depth}&yaw=14`;
    await page.goto(url);
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
    await page.waitForTimeout(2000);

    const filename = `depth-${depth.toFixed(2)}-rest-yaw.png`;
    const fullPath = resolve(outDir, filename);
    await page.screenshot({ path: fullPath });
    console.log(`Captured depth screenshot at D = ${depth}: ${fullPath}`);

    await copyFile(fullPath, resolve(artifactBrainDir, filename));
    await page.close();
  }

  // 3. Side-by-Side Comparisons:
  // (a) Photo 1 (right corner farther, ~+73°) vs edge-yaw-pos72.5.png
  // (b) Photo 2 (right corner nearer, ~-68°) vs edge-yaw-neg67.0.png
  const photo1Path = 'docs/prism-intro/yaw-photos/photo1.png';
  const photo2Path = 'docs/prism-intro/yaw-photos/photo2.png';
  const simYawPos = resolve(outDir, 'edge-yaw-pos72.5.png');
  const simYawNeg = resolve(outDir, 'edge-yaw-neg67.0.png');

  // Comparison 1:
  const comp1Out = resolve(outDir, 'comparison-photo1-vs-yaw72.5.png');
  const p1Meta = await sharp(photo1Path).metadata();
  const simPosResized = await sharp(simYawPos).resize(p1Meta.width, p1Meta.height).toBuffer();
  await sharp({
    create: {
      width: p1Meta.width * 2 + 20,
      height: p1Meta.height,
      channels: 4,
      background: { r: 5, g: 3, b: 10, alpha: 1 },
    },
  }).composite([
    { input: photo1Path, left: 0, top: 0 },
    { input: simPosResized, left: p1Meta.width + 20, top: 0 },
  ]).png().toFile(comp1Out);
  await copyFile(comp1Out, resolve(artifactBrainDir, 'comparison-photo1-vs-yaw72.5.png'));
  console.log(`Generated comparison 1: ${comp1Out}`);

  // Comparison 2:
  const comp2Out = resolve(outDir, 'comparison-photo2-vs-yaw-neg67.png');
  const p2Meta = await sharp(photo2Path).metadata();
  const simNegResized = await sharp(simYawNeg).resize(p2Meta.width, p2Meta.height).toBuffer();
  await sharp({
    create: {
      width: p2Meta.width * 2 + 20,
      height: p2Meta.height,
      channels: 4,
      background: { r: 5, g: 3, b: 10, alpha: 1 },
    },
  }).composite([
    { input: photo2Path, left: 0, top: 0 },
    { input: simNegResized, left: p2Meta.width + 20, top: 0 },
  ]).png().toFile(comp2Out);
  await copyFile(comp2Out, resolve(artifactBrainDir, 'comparison-photo2-vs-yaw-neg67.png'));
  console.log(`Generated comparison 2: ${comp2Out}`);

} finally {
  await browser.close();
  await new Promise(r => server.close(r));
  app.locals.close();
}
