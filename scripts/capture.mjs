import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const url = process.env.PRISM_BASE_URL || "http://127.0.0.1:3001/";
page.on("pageerror", (e) => console.log("ERROR", e.message));
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
await page.screenshot({ path: "artifacts/after-hero.png" });
await page.locator(".spectrum-story").scrollIntoViewIfNeeded();
await page.waitForTimeout(500);
await page.screenshot({ path: "artifacts/after-story.png" });
await page.locator(".mission-section").scrollIntoViewIfNeeded();
await page.waitForTimeout(1000);
await page.screenshot({ path: "artifacts/after-mission.png" });
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(url);
await page.waitForTimeout(1500);
await page.screenshot({ path: "artifacts/after-mobile.png" });
await page.goto(new URL("/promptverse", url).href);
await page.locator("h1").waitFor();
await page.screenshot({
  path: "artifacts/after-promptverse.png",
  fullPage: true,
});
await browser.close();
