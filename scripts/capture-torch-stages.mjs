import { chromium } from 'playwright';
import { mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';

const outDir = 'artifacts/intro-torch';
const brainDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true });

async function captureScenario(name, width, height, setupFn) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));

  await page.goto('http://127.0.0.1:4312/?prismIntro=1&glass=fake&debug=1&test=1');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
  await page.waitForTimeout(400);

  if (setupFn) {
    await setupFn(page);
  }
  await page.waitForTimeout(300);

  const filePath = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: filePath });
  console.log(`Captured: ${filePath}`);

  // Copy to brain directory for user artifact embedding
  try {
    const brainDest = path.join(brainDir, `${name}.png`);
    await copyFile(filePath, brainDest);
    console.log(`Copied to brain: ${brainDest}`);
  } catch (err) {
    console.error(`Failed to copy to brain:`, err);
  }

  await context.close();
}

console.log('Capturing Torch & Interactive Dispersion Screenshots...');

// Test A — Valid dispersion (Desktop 1440x900)
await captureScenario('test-a-valid-dispersion', 1440, 900, async (page) => {
  await page.evaluate(() => {
    const t = window.__PRISM_TORCH__;
    t?.setTorch(-4.5, 0.78, 8.5);
  });
});

// Test B — Moving the torch (Different position and angle)
await captureScenario('test-b-moving-torch', 1440, 900, async (page) => {
  await page.evaluate(() => {
    const t = window.__PRISM_TORCH__;
    t?.setTorch(-4.0, 1.25, 12.0);
  });
});

// Test C — Torch misses (White beam through air, zero rainbow)
await captureScenario('test-c-torch-misses', 1440, 900, async (page) => {
  await page.evaluate(() => {
    const t = window.__PRISM_TORCH__;
    t?.setTorch(-4.2, 3.2, 5.0);
  });
});

// Test D — Total internal reflection (Steep angle produces TIR; no external rainbow)
await captureScenario('test-d-total-internal-reflection', 1440, 900, async (page) => {
  await page.evaluate(() => {
    const t = window.__PRISM_TORCH__;
    t?.setTorch(-4.5, 0.50, 0.0);
  });
});

// Test E — Mobile (390x844, clearly framed continuous rainbow)
await captureScenario('test-e-mobile', 390, 844, async (page) => {
  await page.evaluate(() => {
    const t = window.__PRISM_TORCH__;
    t?.setTorch(-2.2, 1.2, 10.0);
  });
});

// Canonical captures for backwards-compatibility
await captureScenario('desktop-torch-aim-prism', 1440, 900, async (page) => {
  await page.evaluate(() => {
    const t = window.__PRISM_TORCH__;
    t?.setTorch(-4.5, 0.78, 8.5);
  });
});

await captureScenario('desktop-torch-aim-miss', 1440, 900, async (page) => {
  await page.evaluate(() => {
    const t = window.__PRISM_TORCH__;
    t?.setTorch(-4.2, 3.2, 5.0);
  });
});

await captureScenario('desktop-torch-optics-hud', 1440, 900, async (page) => {
  await page.locator('.prism-intro__hud-btn').click();
  await page.locator('.prism-intro__optics-hud').waitFor();
});

await captureScenario('mobile-torch-aim-prism', 390, 844, async (page) => {
  await page.evaluate(() => {
    const t = window.__PRISM_TORCH__;
    t?.setTorch(-2.2, 1.2, 10.0);
  });
});

await captureScenario('mobile-torch-aim-miss', 390, 844, async (page) => {
  await page.evaluate(() => {
    const t = window.__PRISM_TORCH__;
    t?.setTorch(-2.2, 3.6, -15.0);
  });
});

await browser.close();
console.log('All Torch Stage captures complete!');
