import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFileSync } from "node:fs";

// Read-only audit of the compiled app, including dialogs and mobile navigation.
const browser = await chromium.launch({ channel: "msedge" });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const reports = [];
async function audit(surface) {
  const result = await new AxeBuilder({ page }).analyze();
  const violations = result.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => ({
      target: n.target,
      summary: n.failureSummary,
    })),
  }));
  reports.push({ surface, violations });
  console.log(JSON.stringify({ surface, violations }));
}
try {
  for (const path of [
    "/",
    "/about",
    "/events",
    "/events/agentic-ai-lab",
    "/projects",
    "/projects/campus-copilot",
    "/learn",
    "/roadmaps",
    "/tools",
    "/promptverse",
    "/leaderboard",
    "/community",
    "/news",
    "/gallery",
    "/announcements",
    "/recruitment",
    "/playground",
    "/profile",
    "/admin",
  ]) {
    await page.goto(`http://127.0.0.1:3001${path}`);
    await page.locator("h1").waitFor();
    await audit(path);
  }
  await page.goto("http://127.0.0.1:3001/");
  await page
    .getByRole("button", { name: "Join the community", exact: true })
    .click();
  await audit("signup dialog");
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Ask PRISM — open club guide" })
    .click();
  await audit("club guide");
  await page.goto("http://127.0.0.1:3001/");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await audit("mobile menu");
  writeFileSync(
    "artifacts/accessibility.json",
    JSON.stringify(reports, null, 2),
  );
} finally {
  await browser.close();
}
