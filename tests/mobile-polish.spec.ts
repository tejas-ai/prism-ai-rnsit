import { test, expect } from "@playwright/test";

test.describe("mobile navigation and footer", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("menu stays inside viewport and navigation works", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const dialog = page.getByRole("dialog", { name: "EXPLORE YOUR PRISM" });
    await expect(dialog).toBeVisible();
    const bounds = await dialog.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.height).toBeLessThanOrEqual(844);
    await dialog.locator(".mobile-explore-navigation summary").first().click();
    await dialog.getByRole("link", { name: "Events", exact: true }).click();
    await expect(page).toHaveURL(/\/events$/);
    await expect(dialog).toHaveCount(0);
  });

  test("footer keeps the important routes inside compact accordions", async ({
    page,
  }) => {
    await page.goto("/");
    const footer = page.locator("footer.site-footer");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.locator(".mobile-footer-links")).toBeVisible();
    await expect(footer.locator(".footer-wordmark")).toBeHidden();
    await footer.locator(".mobile-footer-links summary").first().click();
    await expect(
      footer.getByRole("link", { name: "Events & workshops" }),
    ).toBeVisible();
    await expect(page.locator('a[href="/admin"]')).toHaveCount(0);
  });
});

test("featured projects snap with reachable buttons and no page overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const carousel = page.getByRole("region", {
    name: "Featured projects carousel",
  });
  await carousel.scrollIntoViewIfNeeded();
  const cards = carousel.locator(".project-card");
  const cardCount = await cards.count();
  if (cardCount < 2) return; // real installations may not have featured projects
  await expect(
    page.getByRole("button", { name: "Next project" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next project" }).click();
  await expect(page.locator(".project-carousel-count")).toHaveText(
    `2 / ${cardCount}`,
  );
  const widths = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    window.innerWidth,
  ]);
  expect(widths[0]).toBeLessThanOrEqual(widths[1] + 1);
  await page.getByRole("button", { name: "Previous project" }).click();
  await expect(page.locator(".project-carousel-count")).toHaveText(
    `1 / ${cardCount}`,
  );
});
