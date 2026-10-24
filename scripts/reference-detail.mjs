import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("https://www.rockstargames.com/VI", {
    waitUntil: "domcontentloaded",
    timeout: 45000,
  });
  await page.waitForTimeout(20000);
  await page.screenshot({ path: "artifacts/gta-loaded.png" });
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `artifacts/gta-chapter-${i}.png` });
  }
  console.log(
    JSON.stringify({
      title: await page.title(),
      errors,
      state: await page.evaluate(() => ({
        scroll: scrollY,
        height: document.documentElement.scrollHeight,
        images: [...document.images].filter((i) => i.complete && i.naturalWidth)
          .length,
      })),
    }),
  );
} finally {
  await browser.close();
}
