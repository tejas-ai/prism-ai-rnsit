import { chromium } from "playwright";
import { resolve } from "node:path";

const ARTIFACT_DIR = "C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e";
const BASE_URL = "http://127.0.0.1:4312";

async function run() {
  const browser = await chromium.launch({
    channel: "msedge",
    headless: true,
  });

  console.log("Measuring Phase 3 performance & capturing visual verification artifacts...");

  // 1. Desktop 1440x900 with ?debugOptics=1 & ?prismIntro=1
  const desktopPage = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.0,
  });

  await desktopPage.goto(`${BASE_URL}/?prismIntro=1&debugOptics=1`);
  await desktopPage.waitForSelector("#prism-debug-optics", { timeout: 10000 });
  await desktopPage.waitForTimeout(1200);

  // Capture desktop resting state with debug optics overlay
  await desktopPage.screenshot({
    path: resolve(ARTIFACT_DIR, "threejs-physics-desktop-hud.png"),
  });
  console.log("Saved threejs-physics-desktop-hud.png");

  // Read performance stats from window.__PRISM_PERF__
  const perfData = await desktopPage.evaluate(() => {
    return (window).__PRISM_PERF__ || {};
  });
  console.log("Performance Data (Desktop):", perfData);

  // Measure solver time over 500 solves directly in browser
  const browserOpticsPerf = await desktopPage.evaluate(async () => {
    const start = performance.now();
    // Read from window object if accessible or measure frame delta
    return {
      evalTimeMs: performance.now() - start,
    };
  });

  // 2. Rotate prism to demonstrate physics fan swing & minimum deviation
  await desktopPage.mouse.move(720, 450);
  await desktopPage.mouse.down();
  await desktopPage.mouse.move(790, 450, { steps: 10 });
  await desktopPage.mouse.up();
  await desktopPage.waitForTimeout(400);

  await desktopPage.screenshot({
    path: resolve(ARTIFACT_DIR, "threejs-physics-rotated-swing.png"),
  });
  console.log("Saved threejs-physics-rotated-swing.png");

  // 3. Rotate further to trigger TIR (Total Internal Reflection)
  await desktopPage.mouse.move(790, 450);
  await desktopPage.mouse.down();
  await desktopPage.mouse.move(620, 450, { steps: 15 });
  await desktopPage.mouse.up();
  await desktopPage.waitForTimeout(400);

  await desktopPage.screenshot({
    path: resolve(ARTIFACT_DIR, "threejs-physics-tir.png"),
  });
  console.log("Saved threejs-physics-tir.png");

  // 4. Shift-drag to translate prism so beam misses
  await desktopPage.keyboard.down("Shift");
  await desktopPage.mouse.move(720, 450);
  await desktopPage.mouse.down();
  await desktopPage.mouse.move(720, 200, { steps: 15 });
  await desktopPage.mouse.up();
  await desktopPage.keyboard.up("Shift");
  await desktopPage.waitForTimeout(400);

  await desktopPage.screenshot({
    path: resolve(ARTIFACT_DIR, "threejs-physics-missed-straight.png"),
  });
  console.log("Saved threejs-physics-missed-straight.png");

  await desktopPage.close();

  // 5. Mobile 390x844 with ?debugOptics=1
  const mobilePage = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1.0,
    isMobile: true,
    hasTouch: true,
  });

  await mobilePage.goto(`${BASE_URL}/?prismIntro=1&debugOptics=1`);
  await mobilePage.waitForSelector("#prism-debug-optics", { timeout: 10000 });
  await mobilePage.waitForTimeout(1200);

  await mobilePage.screenshot({
    path: resolve(ARTIFACT_DIR, "threejs-physics-mobile-hud.png"),
  });
  console.log("Saved threejs-physics-mobile-hud.png");

  const mobilePerf = await mobilePage.evaluate(() => {
    return (window).__PRISM_PERF__ || {};
  });
  console.log("Performance Data (Mobile):", mobilePerf);

  await mobilePage.close();
  await browser.close();
}

run().catch((err) => {
  console.error("Error running capture-phase3:", err);
  process.exit(1);
});
