import { test, expect } from "@playwright/test";

// Normal tests opt out of the intro through a dedicated test-only flag.
// These tests clear that flag and check the real visitor experience.
test.use({ storageState: { cookies: [], origins: [] } });

test("every fresh website load shows entrance; Skip and Enter dismiss only this page", async ({ page }) => {
  const intro = page.getByRole("dialog", { name: "Enter PRISM AI" });
  await page.goto("/");
  await expect(intro).toBeVisible();
  await expect(intro.getByRole("button", { name: /Enter the PRISM/i })).toBeFocused();
  await intro.getByRole("button", { name: /Skip intro/i }).click();
  await expect(intro).toHaveCount(0);

  // Refreshing the same page MUST show the cinematic entrance again.
  await page.reload();
  await expect(intro).toBeVisible();
  await intro.getByRole("button", { name: /Enter the PRISM/i }).click();
  await expect(intro).toHaveCount(0);

  // Fresh direct visits to inner routes also show it without changing the URL.
  await page.goto("/events");
  await expect(intro).toBeVisible();
  await intro.getByRole("button", { name: /Skip intro/i }).click();
  await expect(intro).toHaveCount(0);
  await expect(page).toHaveURL(/\/events$/);

  // Explicit ?prismIntro=0 is an opt-out for troubleshooting.
  await page.goto("/?prismIntro=0");
  await expect(intro).toHaveCount(0);
  await page.goto("/?prismIntro=1");
  await expect(intro).toBeVisible();
  await intro.getByRole("button", { name: /Enter the PRISM/i }).click();
  await expect(intro).toHaveCount(0);
  await expect(page).not.toHaveURL(/prismIntro=1/);
});

test("mobile, keyboard escape and reduced motion remain accessible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?prismIntro=1");
  const intro = page.getByRole("dialog", { name: "Enter PRISM AI" });
  await expect(intro).toBeVisible();
  const bounds = await intro.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.width).toBeLessThanOrEqual(390);
  await page.keyboard.press("Escape");
  await expect(intro).toHaveCount(0);
});
