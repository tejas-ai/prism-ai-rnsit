import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function capture() {
  const browser = await chromium.launch({ channel: 'msedge' });
  const artifactDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';

  // 1. Real Glass Desktop (1440x900)
  console.log('Capturing Real Glass Desktop...');
  const ctxRealD = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    storageState: { cookies: [], origins: [] }
  });
  const pageRealD = await ctxRealD.newPage();
  await pageRealD.goto('http://127.0.0.1:4312/?prismIntro=1&glass=real&quality=high');
  await pageRealD.waitForSelector('.prism-intro__canvas-wrap--ready', { timeout: 6000 });
  await pageRealD.waitForTimeout(1600);
  const pRealD = path.join(artifactDir, 'threejs-glass-real-desktop.png');
  await pageRealD.screenshot({ path: pRealD });
  console.log('Saved:', pRealD);
  await pageRealD.close();
  await ctxRealD.close();

  // 2. Fake Glass Desktop (1440x900)
  console.log('Capturing Fake Glass Desktop...');
  const ctxFakeD = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    storageState: { cookies: [], origins: [] }
  });
  const pageFakeD = await ctxFakeD.newPage();
  await pageFakeD.goto('http://127.0.0.1:4312/?prismIntro=1&glass=fake&quality=medium');
  await pageFakeD.waitForSelector('.prism-intro__canvas-wrap--ready', { timeout: 6000 });
  await pageFakeD.waitForTimeout(1600);
  const pFakeD = path.join(artifactDir, 'threejs-glass-fake-desktop.png');
  await pageFakeD.screenshot({ path: pFakeD });
  console.log('Saved:', pFakeD);
  await pageFakeD.close();
  await ctxFakeD.close();

  // 3. Real Glass Mobile (390x844)
  console.log('Capturing Real Glass Mobile...');
  const ctxRealM = await browser.newContext({
    viewport: { width: 390, height: 844 },
    storageState: { cookies: [], origins: [] }
  });
  const pageRealM = await ctxRealM.newPage();
  await pageRealM.goto('http://127.0.0.1:4312/?prismIntro=1&glass=real&quality=high');
  await pageRealM.waitForSelector('.prism-intro__canvas-wrap--ready', { timeout: 6000 });
  await pageRealM.waitForTimeout(1600);
  const pRealM = path.join(artifactDir, 'threejs-glass-real-mobile.png');
  await pageRealM.screenshot({ path: pRealM });
  console.log('Saved:', pRealM);
  await pageRealM.close();
  await ctxRealM.close();

  // 4. Fake Glass Mobile (390x844)
  console.log('Capturing Fake Glass Mobile...');
  const ctxFakeM = await browser.newContext({
    viewport: { width: 390, height: 844 },
    storageState: { cookies: [], origins: [] }
  });
  const pageFakeM = await ctxFakeM.newPage();
  await pageFakeM.goto('http://127.0.0.1:4312/?prismIntro=1&glass=fake&quality=medium');
  await pageFakeM.waitForSelector('.prism-intro__canvas-wrap--ready', { timeout: 6000 });
  await pageFakeM.waitForTimeout(1600);
  const pFakeM = path.join(artifactDir, 'threejs-glass-fake-mobile.png');
  await pageFakeM.screenshot({ path: pFakeM });
  console.log('Saved:', pFakeM);
  await pageFakeM.close();
  await ctxFakeM.close();

  await browser.close();
  console.log('All 4 Phase 2 screenshots captured!');
}

capture().catch(console.error);
