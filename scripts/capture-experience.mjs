import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const url = process.env.PRISM_BASE_URL || "http://127.0.0.1:3001/";
async function shot(name, selector) {
  if (selector)
    await page
      .locator(selector)
      .evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `artifacts/experience-${name}.png` });
}
try {
  await page.goto(url);
  await page.locator("h1").waitFor();
  await shot("hero");
  await shot("journey", "#spectrum-explore");
  await page
    .getByRole("navigation", { name: "Explore PRISM AI", exact: true })
    .getByRole("button", { name: /Innovate/ })
    .click();
  await shot("innovate");
  await shot("events", "#events-preview");
  await shot("clubhouse", ".clubhouse");
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await shot("navigation");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await page.locator("h1").waitFor();
  await shot("mobile-hero");
  await shot("mobile-journey", "#spectrum-explore");
  await shot("mobile-events", "#events-preview");
  await shot("mobile-clubhouse", ".clubhouse-scene");
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await shot("mobile-navigation");
  console.log(JSON.stringify({ errors }));
} finally {
  await browser.close();
}
