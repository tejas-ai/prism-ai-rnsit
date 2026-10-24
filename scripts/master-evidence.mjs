import { chromium } from "@playwright/test";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createApp } from "../server/app.mjs";

const state = JSON.parse(
  readFileSync(".local-preview/public.json", "utf8").replace(/^\uFEFF/, ""),
);
const destination = process.env.PRISM_EVIDENCE_DIR || "artifacts/master";
if (process.env.PRISM_EVIDENCE_BASE)
  state.url = process.env.PRISM_EVIDENCE_BASE;
mkdirSync(destination, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
const errors = [],
  screenshots = [];
let server, app;
async function capture(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await page.waitForTimeout(200);
  await page.screenshot({
    path: `${destination}/${name}.png`,
    animations: "disabled",
  });
  screenshots.push(name);
}
try {
  for (const [device, width, height] of [
    ["desktop", 1440, 1000],
    ["mobile", 390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    await context.route("**/api/analytics", (route) =>
      route.fulfill({ json: { success: true } }),
    );
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    for (const [name, path] of [
      ["home", "/"],
      ["events", "/events/agentic-ai-lab"],
      ["projects", "/projects"],
      ["learn", "/learn"],
      ["promptverse", "/promptverse"],
    ]) {
      await page.goto(state.url + path, { waitUntil: "networkidle" });
      await page.locator("h1").first().waitFor();
      await capture(page, `${device}-${name}`);
      if (path === "/") {
        await page
          .locator(".spectrum-observatory")
          .evaluate((element) =>
            element.scrollIntoView({ block: "center", behavior: "instant" }),
          );
        await capture(page, `${device}-spectrum`);
      }
    }
    await context.close();
  }
  // Administrative screenshots use disposable QA records, never real student data.
  const secret = randomUUID();
  app = createApp({
    seed: true,
    adminEmail: "evidence-admin@example.test",
    adminPassword: secret,
    rateLimit: 100000,
  });
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const [device, width, height] of [
    ["desktop", 1440, 1000],
    ["mobile", 390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    await context.request.post(base + "/api/auth/register", {
      headers: { Origin: base },
      data: {
        name: "QA Student",
        email: `${randomUUID()}@example.test`,
        password: randomUUID(),
      },
    });
    await page.goto(base + "/projects/submit");
    await page.getByLabel("Project title", { exact: true }).waitFor();
    await capture(page, `${device}-qa-project-submit`);
    await context.request.post(base + "/api/auth/login", {
      headers: { Origin: base },
      data: { email: "evidence-admin@example.test", password: secret },
    });
    await page.goto(base + "/admin");
    await page
      .getByRole("button", { name: "Points & levels", exact: true })
      .click();
    await page.getByRole("heading", { name: "Award verified XP" }).waitFor();
    await capture(page, `${device}-qa-admin-points`);
    await page.getByRole("button", { name: "Content", exact: true }).click();
    await page.getByLabel("Content collection").selectOption("announcements");
    await page.getByRole("button", { name: "Add item", exact: true }).click();
    await page
      .getByLabel("Publication", { exact: true })
      .scrollIntoViewIfNeeded();
    await capture(page, `${device}-qa-admin-publishing`);
    if (process.env.PRISM_EVIDENCE_EXTRA === "1") {
      await page.getByRole("button", { name: "Close content editor" }).click();
      await page.getByLabel("Content collection").selectOption("events");
      await page.getByRole("button", { name: "Add item", exact: true }).click();
      await page
        .getByLabel("Starts at", { exact: true })
        .scrollIntoViewIfNeeded();
      await capture(page, `${device}-qa-admin-event-fields`);
      await page
        .locator(".cms-editor")
        .screenshot({
          path: `${destination}/${device}-qa-admin-event-full.png`,
        });
      screenshots.push(`${device}-qa-admin-event-full`);
    }
    await context.close();
  }
  writeFileSync(
    `${destination}/screenshots.json`,
    JSON.stringify(
      {
        at: new Date().toISOString(),
        publicBase: state.url,
        screenshots,
        errors,
        privateScreens:
          "Screens with qa in their name use a disposable in-memory database and contain no real student records.",
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({
      screenshots: screenshots.length,
      errors,
      folder: destination,
    }),
  );
} finally {
  await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
  app?.locals.close();
}
