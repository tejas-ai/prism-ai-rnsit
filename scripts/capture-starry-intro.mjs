import { chromium } from 'playwright';
import path from 'node:path';
import { copyFile } from 'node:fs/promises';

const brainDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';
const browser = await chromium.launch({ headless: true });

async function capture(name, width, height, setupFn) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));

  await page.goto('http://127.0.0.1:4312/?prismIntro=1&glass=fake&debug=1');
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

// 1. Desktop Intro with Starry Wallpaper
await capture('intro-starry-desktop', 1440, 900, async (page) => {
  // Move torch slightly to showcase 3D body + beam + rainbow over stars
  await page.mouse.move(360, 460);
  await page.waitForTimeout(400);
});

// 2. Tablet Intro with Starry Wallpaper
await capture('intro-starry-tablet', 768, 1024, async (page) => {
  await page.waitForTimeout(300);
});

// 3. Mobile Intro with Starry Wallpaper
await capture('intro-starry-mobile', 390, 844, async (page) => {
  await page.waitForTimeout(300);
});

// 4. Main website after entering PRISM AI (normal website background, intro wallpaper unmounted)
await capture('website-main-after-intro', 1440, 900, async (page) => {
  await page.locator('.prism-intro__cta').click();
  await page.waitForTimeout(1200);
  // Verify intro is gone and main content is visible
  const introCount = await page.locator('.prism-intro').count();
  console.log('Intro elements on page after dismissal:', introCount);
});

await browser.close();
console.log('All starry intro captures completed successfully!');
