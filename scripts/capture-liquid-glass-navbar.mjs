import { chromium } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { copyFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const brainArtifactDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';
const outDir = 'artifacts/liquid-glass-navbar';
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

try {
  // 1. Desktop full top view (Navbar + Hero background)
  const deskPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await deskPage.addInitScript(() => { localStorage.setItem('prism:intro:automated-test-bypass:v2', '1'); });
  await deskPage.goto(`http://127.0.0.1:${port}/`);
  await deskPage.locator('.site-header').waitFor();
  await deskPage.waitForTimeout(1500);

  const deskPath = path.join(outDir, 'navbar-liquid-glass-desktop.png');
  await deskPage.screenshot({ path: deskPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(deskPath, path.join(brainArtifactDir, 'navbar-liquid-glass-desktop.png'));
  }

  // 1b. Desktop close-up of header
  const deskHeaderPath = path.join(outDir, 'navbar-header-zoom-desktop.png');
  await deskPage.locator('.site-header').screenshot({ path: deskHeaderPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(deskHeaderPath, path.join(brainArtifactDir, 'navbar-header-zoom-desktop.png'));
  }
  await deskPage.close();

  // 2. Mobile full top view (390x844)
  const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await mobilePage.addInitScript(() => { localStorage.setItem('prism:intro:automated-test-bypass:v2', '1'); });
  await mobilePage.goto(`http://127.0.0.1:${port}/`);
  await mobilePage.locator('.site-header').waitFor();
  await mobilePage.waitForTimeout(1500);

  const mobilePath = path.join(outDir, 'navbar-liquid-glass-mobile.png');
  await mobilePage.screenshot({ path: mobilePath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(mobilePath, path.join(brainArtifactDir, 'navbar-liquid-glass-mobile.png'));
  }

  // 2b. Mobile close-up of header
  const mobileHeaderPath = path.join(outDir, 'navbar-header-zoom-mobile.png');
  await mobilePage.locator('.site-header').screenshot({ path: mobileHeaderPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(mobileHeaderPath, path.join(brainArtifactDir, 'navbar-header-zoom-mobile.png'));
  }

  // 3. Mobile menu drawer with liquid glass sheet modal
  await mobilePage.getByRole('button', { name: 'Open menu', exact: true }).click();
  await mobilePage.waitForTimeout(600);
  const mobileMenuPath = path.join(outDir, 'navbar-liquid-glass-mobile-menu.png');
  await mobilePage.screenshot({ path: mobileMenuPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(mobileMenuPath, path.join(brainArtifactDir, 'navbar-liquid-glass-mobile-menu.png'));
  }

  await mobilePage.close();
} finally {
  await browser.close();
  await new Promise(r => server.close(r));
  app.locals.close();
}

console.log('Liquid glass navbar screenshots captured successfully!');
