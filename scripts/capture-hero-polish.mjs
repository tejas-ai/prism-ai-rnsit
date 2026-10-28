import { chromium } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { copyFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const brainArtifactDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';
const outDir = 'artifacts/hero-polish';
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
  // 1. Desktop full Hero view (1440x900)
  const deskPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await deskPage.addInitScript(() => { localStorage.setItem('prism:intro:automated-test-bypass:v2', '1'); });
  await deskPage.goto(`http://127.0.0.1:${port}/`);
  await deskPage.locator('.hero').waitFor();
  await deskPage.waitForTimeout(1600);

  const deskHeroPath = path.join(outDir, 'hero-desktop-1440x900.png');
  await deskPage.screenshot({ path: deskHeroPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(deskHeroPath, path.join(brainArtifactDir, 'hero-desktop-1440x900.png'));
  }

  // 1b. Desktop Navbar close-up showing prominent logo
  const navHeaderPath = path.join(outDir, 'navbar-prominent-logo-desktop.png');
  await deskPage.locator('.site-header').screenshot({ path: navHeaderPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(navHeaderPath, path.join(brainArtifactDir, 'navbar-prominent-logo-desktop.png'));
  }

  // 1c. Desktop Bottom-Right close-up showing RNSIT badge and Ask PRISM separation
  const bottomPath = path.join(outDir, 'hero-bottom-desktop.png');
  await deskPage.locator('.hero-bottom').screenshot({ path: bottomPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(bottomPath, path.join(brainArtifactDir, 'hero-bottom-desktop.png'));
  }

  await deskPage.close();

  // 2. Tablet Hero view (768x1024)
  const tabPage = await browser.newPage({ viewport: { width: 768, height: 1024 } });
  await tabPage.addInitScript(() => { localStorage.setItem('prism:intro:automated-test-bypass:v2', '1'); });
  await tabPage.goto(`http://127.0.0.1:${port}/`);
  await tabPage.locator('.hero').waitFor();
  await tabPage.waitForTimeout(1600);

  const tabHeroPath = path.join(outDir, 'hero-tablet-768x1024.png');
  await tabPage.screenshot({ path: tabHeroPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(tabHeroPath, path.join(brainArtifactDir, 'hero-tablet-768x1024.png'));
  }
  await tabPage.close();

  // 3. Mobile Hero view (390x844 - iPhone standard)
  const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await mobilePage.addInitScript(() => { localStorage.setItem('prism:intro:automated-test-bypass:v2', '1'); });
  await mobilePage.goto(`http://127.0.0.1:${port}/`);
  await mobilePage.locator('.hero').waitFor();
  await mobilePage.waitForTimeout(1600);

  const mobileHeroPath = path.join(outDir, 'hero-mobile-390x844.png');
  await mobilePage.screenshot({ path: mobileHeroPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(mobileHeroPath, path.join(brainArtifactDir, 'hero-mobile-390x844.png'));
  }

  // 3b. Mobile Header close-up showing logo
  const mobileNavPath = path.join(outDir, 'navbar-prominent-logo-mobile.png');
  await mobilePage.locator('.site-header').screenshot({ path: mobileNavPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(mobileNavPath, path.join(brainArtifactDir, 'navbar-prominent-logo-mobile.png'));
  }

  await mobilePage.close();

  // 4. Mobile Narrow Hero view (360x800 - Android standard)
  const narrowPage = await browser.newPage({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });
  narrowPage.addInitScript(() => { localStorage.setItem('prism:intro:automated-test-bypass:v2', '1'); });
  await narrowPage.goto(`http://127.0.0.1:${port}/`);
  await narrowPage.locator('.hero').waitFor();
  await narrowPage.waitForTimeout(1600);

  const narrowHeroPath = path.join(outDir, 'hero-mobile-360x800.png');
  await narrowPage.screenshot({ path: narrowHeroPath });
  if (existsSync(brainArtifactDir)) {
    await copyFile(narrowHeroPath, path.join(brainArtifactDir, 'hero-mobile-360x800.png'));
  }
  await narrowPage.close();

} finally {
  await browser.close();
  await new Promise(r => server.close(r));
  app.locals.close();
}

console.log('Hero polish verification screenshots captured successfully!');
