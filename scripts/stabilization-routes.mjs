import { chromium } from "@playwright/test";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
const base =
  process.env.PRISM_AUDIT_BASE_URL ||
  JSON.parse(
    readFileSync(".local-preview/public.json", "utf8").replace(/^\uFEFF/, ""),
  ).url;
const phase = process.env.PRISM_PHASE || "before";
const dir = `artifacts/stabilization/${phase}`;
mkdirSync(dir, { recursive: true });
const routes = [
  "/",
  "/about",
  "/events",
  "/events/agentic-ai-lab",
  "/projects",
  "/projects/campus-copilot",
  "/projects/submit",
  "/learn",
  "/promptverse",
  "/roadmaps",
  "/community",
  "/tools",
  "/announcements",
  "/recruitment",
  "/news",
  "/gallery",
  "/playground",
  "/leaderboard",
  "/profile",
  "/admin",
];
const browser = await chromium.launch({ channel: "msedge" });
const results = [];
try {
  for (const path of routes) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    async function visibleLink(target) {
      const selector = `a[href="${target}"]`;
      const link = page.locator(`${selector}:visible`).first();
      if (!(await link.count())) {
        const group = page
          .locator(".mobile-footer-links details")
          .filter({
            has: page.locator(selector),
          })
          .first();
        if (await group.count()) await group.locator("summary").click();
      }
      return link;
    }
    const errors = [],
      failedRequests = [],
      badResponses = [];
    page.on("pageerror", (e) => errors.push(e.stack));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("requestfailed", (r) =>
      failedRequests.push({ url: r.url(), error: r.failure() }),
    );
    page.on("response", (r) => {
      if (r.status() >= 400)
        badResponses.push({
          url: r.url(),
          status: r.status(),
          type: r.headers()["content-type"],
        });
    });
    await context.route("**/api/analytics", (r) =>
      r.fulfill({ json: { success: true } }),
    );
    const row = { path, errors, failedRequests, badResponses, modes: [] };
    try {
      for (const mode of ["direct", "refresh", "internal"]) {
        let response;
        if (mode === "direct")
          response = await page.goto(base + path, {
            waitUntil: "networkidle",
            timeout: 20000,
          });
        if (mode === "refresh")
          response = await page.reload({
            waitUntil: "networkidle",
            timeout: 20000,
          });
        if (mode === "internal") {
          if (path === "/admin") {
            row.modes.push({
              mode,
              notApplicable:
                "Admin intentionally has no public navigation link.",
            });
            continue;
          }
          await page.goto(base + "/", { waitUntil: "networkidle" });
          // Exercise React Router navigation through a real link; routes without homepage links use their parent.
          let link = await visibleLink(path);
          if (!(await link.count()) && path.startsWith("/events/")) {
            await (await visibleLink("/events")).click();
            await page.locator(".pp-event-card").first().waitFor();
            link = page.locator(`a[href="${path}"]:visible`).first();
          }
          if (!(await link.count()) && path.startsWith("/projects/")) {
            await (await visibleLink("/projects")).click();
            await page
              .getByRole("link", { name: "Share your project" })
              .waitFor();
            link = page.locator(`a[href="${path}"]:visible`).first();
          }
          if (!(await link.count()) && path === "/profile") {
            await (await visibleLink("/events")).click();
            await page.locator(".pp-event-card").first().waitFor();
            await page
              .locator('a[href="/events/agentic-ai-lab"]:visible')
              .first()
              .click();
            await page
              .getByRole("link", { name: "Open your profile" })
              .waitFor();
            link = page.getByRole("link", { name: "Open your profile" });
          }
          if (await link.count()) await link.click();
          else {
            row.modes.push({
              mode,
              skipped: "No internal link exposed to signed-out users",
            });
            continue;
          }
          await page.waitForURL(base + path);
          await page
            .locator("main .home")
            .waitFor({ state: "detached", timeout: 500 })
            .catch(() => {});
          if (path !== "/")
            await page.waitForFunction(
              () =>
                !document
                  .querySelector("h1")
                  ?.textContent?.includes("Stay curious"),
            );
        }
        await page.locator("h1").first().waitFor();
        const heading = await page.locator("h1").first().innerText();
        row.modes.push({
          mode,
          status: response?.status(),
          heading,
          fallback: heading.includes("small detour"),
        });
      }
      if (["/events", "/projects", "/promptverse"].includes(path))
        await page.screenshot({ path: `${dir}/route-${path.slice(1)}.png` });
    } catch (e) {
      row.failure = e.message;
    }
    results.push(row);
    console.log(JSON.stringify(row));
    await context.close();
  }
} finally {
  await browser.close();
  writeFileSync(
    `${dir}/clean-routes.json`,
    JSON.stringify(
      {
        at: new Date().toISOString(),
        base,
        cleanContextPerRoute: true,
        results,
      },
      null,
      2,
    ),
  );
}
