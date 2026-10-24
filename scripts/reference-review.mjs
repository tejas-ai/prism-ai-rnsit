import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
for (const [name, url] of [
  ["discord", "https://discord.com/"],
  ["gta", "https://www.rockstargames.com/VI"],
  ["before", "http://127.0.0.1:5173/"],
]) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `artifacts/${name}-hero.png` });
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `artifacts/${name}-scroll.png` });
    console.log(
      name,
      await page.title(),
      (await page.locator("body").innerText()).slice(0, 700),
    );
  } catch (e) {
    console.log(name, e.message);
  }
  await page.close();
}
await browser.close();
