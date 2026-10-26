import { chromium } from 'playwright';
import path from 'node:path';
import { copyFile } from 'node:fs/promises';

const brainDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';
const browser = await chromium.launch({ headless: true });

async function capture(name, width, height, setupFn) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));

  await page.goto('http://127.0.0.1:4312/?prismIntro=1&glass=fake');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
  await page.waitForTimeout(600);

  if (setupFn) {
    await setupFn(page);
  }

  const filePath = path.join('artifacts', `${name}.png`);
  await page.screenshot({ path: filePath });
  console.log(`Saved ${filePath}`);

  try {
    const dest = path.join(brainDir, `${name}.png`);
    await copyFile(filePath, dest);
    console.log(`Copied to brain: ${dest}`);
  } catch (err) {
    console.error('Brain copy error:', err);
  }

  await context.close();
}

// 1. Move mouse close to prism left face (x=620, y=450 in 1440x900)
await capture('torch-proximity-left-face', 1440, 900, async (page) => {
  await page.mouse.move(620, 450);
  await page.waitForTimeout(400);
});

// 2. Move mouse directly onto prism center (x=720, y=450)
await capture('torch-hover-prism-center', 1440, 900, async (page) => {
  await page.mouse.move(720, 450);
  await page.waitForTimeout(400);
});

// 3. Move mouse above prism apex (x=720, y=250)
await capture('torch-above-prism-apex', 1440, 900, async (page) => {
  await page.mouse.move(720, 250);
  await page.waitForTimeout(400);
});

// 4. Move mouse to right side of prism (x=850, y=450)
await capture('torch-right-side-clearance', 1440, 900, async (page) => {
  await page.mouse.move(850, 450);
  await page.waitForTimeout(400);
});

// 5. Drag outside prism to aim closely into entry face
await capture('torch-drag-aim-close', 1440, 900, async (page) => {
  await page.mouse.move(300, 500);
  await page.mouse.down();
  await page.mouse.move(680, 440);
  await page.mouse.up();
  await page.waitForTimeout(400);
});

await browser.close();
console.log('All proximity and bounds captures complete!');
