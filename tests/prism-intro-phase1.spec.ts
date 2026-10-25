import { test, expect } from "@playwright/test";

test.describe("PRISM AI Intro - Phase 1 Performance Foundation", () => {
  test.beforeEach(async ({ page }) => {
    // Disable webdriver fast-path to exercise the real visitor calibration pipeline
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
    });
  });

  test("creates exactly 1 WebGL renderer across entire intro progress lifecycle", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto("/?prismIntro=1&quality=medium&glass=fake");
    await page.waitForSelector("canvas.prism-intro__canvas", { timeout: 8000 });

    const enterButton = page.getByRole("button", { name: "Enter the PRISM AI" });
    await expect(enterButton).toBeVisible({ timeout: 15_000 });

    const creations = await page.evaluate(() => {
      return (window as unknown as { __prismRendererCreations?: number })
        .__prismRendererCreations;
    });

    expect(creations).toBe(1);
    expect(consoleErrors).toEqual([]);
  });

  test("produces zero WebGL or shader errors/warnings in fake glass mode", async ({
    page,
  }) => {
    const warningsAndErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning") {
        warningsAndErrors.push(msg.text());
      }
    });

    await page.goto("/?prismIntro=1&quality=medium&glass=fake");
    await page.waitForSelector("canvas.prism-intro__canvas", { timeout: 8000 });

    const enterButton = page.getByRole("button", { name: "Enter the PRISM AI" });
    await expect(enterButton).toBeVisible({ timeout: 15_000 });

    // Check WebGL gl.getError() directly
    const glError = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("canvas.prism-intro__canvas");
      if (!canvas) return null;
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      return gl ? (gl as WebGLRenderingContext).getError() : null;
    });

    expect(glError).toBe(0);
    expect(warningsAndErrors).toEqual([]);
  });

  test("produces zero WebGL or shader errors in real glass mode", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto("/?prismIntro=1&quality=high&glass=real");
    await page.waitForSelector("canvas.prism-intro__canvas", { timeout: 8000 });

    const enterButton = page.getByRole("button", { name: "Enter the PRISM AI" });
    await expect(enterButton).toBeVisible({ timeout: 15_000 });

    const glError = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("canvas.prism-intro__canvas");
      if (!canvas) return null;
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      return gl ? (gl as WebGLRenderingContext).getError() : null;
    });

    expect(glError).toBe(0);
    expect(consoleErrors).toEqual([]);
  });

  test("maintains clean lifecycle across 5 consecutive mount/unmount cycles", async ({
    page,
  }) => {
    for (let cycle = 1; cycle <= 5; cycle++) {
      await page.goto("/?prismIntro=1&quality=medium&glass=fake");
      const skipButton = page.getByRole("button", { name: "Skip intro" });
      await expect(skipButton).toBeVisible();

      await page.waitForSelector("canvas.prism-intro__canvas", { timeout: 8000 });

      await skipButton.click();
      await expect(page.getByRole("dialog")).toBeHidden({ timeout: 4000 });
    }
  });

  test("respects 60 FPS cap on normal tiers and 30 FPS cap on low tier", async ({
    page,
  }) => {
    // 1. Low tier (capped at 30 fps)
    await page.goto("/?prismIntro=1&quality=low&glass=fake");
    await page.waitForSelector("canvas.prism-intro__canvas", { timeout: 8000 });

    // Wait until warm (15 warmup frames + 30 buffer frames = 45 frames @ 30fps = 1.5s)
    await page.waitForTimeout(2500);

    const lowTierFps = await page.evaluate(async () => {
      const perf = (window as unknown as { __PRISM_PERF__?: { fps?: number; tier?: string } }).__PRISM_PERF__;
      return perf?.fps;
    });

    // 2. Medium tier (capped at 60 fps)
    await page.goto("/?prismIntro=1&quality=medium&glass=fake");
    await page.waitForSelector("canvas.prism-intro__canvas", { timeout: 8000 });
    await page.waitForTimeout(2200);

    const mediumFps = await page.evaluate(async () => {
      const perf = (window as unknown as { __PRISM_PERF__?: { fps?: number; tier?: string } }).__PRISM_PERF__;
      return perf?.fps;
    });

    // Normal tier capped at 60 fps, low tier capped at 30 fps
    expect(Math.abs(lowTierFps! - 30)).toBeLessThanOrEqual(2);
    expect(mediumFps).toBeGreaterThanOrEqual(57);
    expect(mediumFps).toBeLessThanOrEqual(61);
  });
});
