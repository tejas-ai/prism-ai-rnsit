import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Scroll independently of the navigation handlers to exercise the reading spy.
async function readSpectrumChapter(page: Page, chapter: string) {
  await page.locator(`#spectrum-${chapter}`).evaluate((element) => {
    const previousBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    const box = element.getBoundingClientRect();
    window.scrollTo(
      0,
      window.scrollY + box.top + box.height / 2 - innerHeight / 2,
    );
    document.documentElement.style.scrollBehavior = previousBehavior;
  });
}

function spectrumNavigation(page: Page) {
  return page.getByRole("navigation", {
    name: "Explore PRISM AI",
    exact: true,
  });
}
async function expectPaintedSpectrum(page: Page) {
  await page
    .locator(".spectrum-observatory")
    .evaluate((element) =>
      element.scrollIntoView({ block: "center", behavior: "instant" }),
    );
  await expect
    .poll(() =>
      page
        .locator(".spectrum-beam-scene canvas")
        .evaluate((element: HTMLCanvasElement) => {
          const pixels = element
            .getContext("2d")!
            .getImageData(0, 0, element.width, element.height).data;
          let painted = 0;
          for (let index = 3; index < pixels.length; index += 4)
            if (pixels[index] > 20) painted++;
          return painted;
        }),
    )
    .toBeGreaterThan(100);
}

const paths = [
  "/",
  "/about",
  "/events",
  "/events/agentic-ai-lab",
  "/projects",
  "/projects/submit",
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
];
test("all public and gated routes render at nine viewport widths", async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 360, 375, 390, 428, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      const box = await page.evaluate(() => ({
        width: innerWidth,
        scroll: document.documentElement.scrollWidth,
      }));
      expect(box.scroll, `${path} at ${width}px overflows`).toBeLessThanOrEqual(
        box.width + 1,
      );
    }
  }
  expect(errors).toEqual([]);
});
test("member journey persists registration, mission, discussion, reply and profile", async ({
  page,
}) => {
  const email = `qa-${Date.now()}@example.test`;
  const password = "  verified-long-password!  ";
  await page.goto("/");
  await page
    .getByRole("button", { name: "Join the community", exact: true })
    .click();
  await page.getByLabel("Your name", { exact: true }).fill("Browser QA Member");
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Let’s explore" }).click();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.goto("/events/agentic-ai-lab");
  await page.getByRole("button", { name: "Register for event" }).click();
  await expect(
    page.getByRole("button", { name: "You’re registered" }),
  ).toBeDisabled();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "You’re registered" }),
  ).toBeDisabled();
  await page.goto("/promptverse");
  await page
    .getByRole("button", { name: "Join this mission", exact: true })
    .click();
  await page.getByLabel("Project title").fill("A grounded campus helper");
  await page
    .getByLabel("Project or document link")
    .fill("https://example.test/qa");
  await page
    .getByLabel("Your approach")
    .fill(
      "A tested retrieval workflow with grounded sources and a documented evaluation plan.",
    );
  await page.getByRole("button", { name: "Submit your mission" }).click();
  await expect(page.getByText("Mission received.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Mission received.")).toBeVisible();
  await expect(page.getByLabel("Project title")).toHaveCount(0);
  await page.goto("/community");
  await page.getByRole("button", { name: "Start a discussion" }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Build something together");
  await page
    .getByLabel("Your message")
    .fill("Looking for collaborators for an accessible campus project.");
  await page.getByRole("button", { name: "Publish discussion" }).click();
  await expect(page.locator(".pp-discussion-top strong")).toHaveText(
    "Browser QA Member",
  );
  await page.getByRole("button", { name: "Join the conversation" }).click();
  await page.getByLabel("Add your reply").fill("Here is the next step.");
  await page.getByRole("button", { name: "Post reply" }).click();
  await expect(page.locator(".pp-reply strong")).toHaveText(
    "Browser QA Member",
  );
  await page.goto("/profile");
  await expect(
    page.getByRole("link", { name: /Build your first AI agent/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page
    .getByLabel("A little about you", { exact: true })
    .fill("Building thoughtful AI experiences.");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Your profile has been updated.",
  );
  await page.reload();
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "A little about you", exact: true }),
  ).toHaveValue("Building thoughtful AI experiences.");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in or create an account" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Sign in or create an account" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Sign in", exact: true }).click();
  await dialog.getByLabel("Email address", { exact: true }).fill(email);
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("incorrect-password");
  await dialog
    .locator("form")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await dialog.getByLabel("Password", { exact: true }).fill(password);
  await dialog
    .locator("form")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: /Browser QA Member/ }),
  ).toBeVisible();
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "This space needs an admin key." }),
  ).toBeVisible();
  await expect(page.getByRole("group", { name: "Admin sections" })).toHaveCount(
    0,
  );
});

test("administrator can publish, update and delete an announcement", async ({
  page,
}) => {
  await page.goto("/admin");
  await page
    .getByRole("button", { name: "Sign in or create an account" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Sign in", exact: true }).click();
  await dialog
    .getByLabel("Email address", { exact: true })
    .fill("browser-admin@example.test");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill(process.env.PRISM_TEST_ADMIN_PASSWORD!);
  await dialog
    .locator("form")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByLabel("Content collection").selectOption("announcements");
  await page.getByRole("button", { name: "Add item", exact: true }).click();
  const title = `QA announcement ${Date.now()}`;
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Category", { exact: true }).fill("Opportunities");
  await page
    .getByLabel("Description", { exact: true })
    .fill("A published message for the isolated browser test.");
  await page
    .getByLabel("Publication", { exact: true })
    .selectOption("published");
  await page
    .getByLabel("Announcement date", { exact: true })
    .fill(new Date().toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Save content", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page.goto("/announcements");
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await page.goto("/admin");
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByLabel("Content collection").selectOption("announcements");
  const record = page
    .locator(".pp-admin-record")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
  await record.getByRole("button", { name: "Edit", exact: true }).click();
  const updatedTitle = `${title} updated`;
  await page.getByLabel("Title", { exact: true }).fill(updatedTitle);
  await page.getByRole("button", { name: "Save content", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: updatedTitle, exact: true }),
  ).toBeVisible();
  await page.goto("/announcements");
  await expect(
    page.getByRole("heading", { name: updatedTitle, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toHaveCount(0);
  await page.goto("/admin");
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByLabel("Content collection").selectOption("announcements");
  const updatedRecord = page.locator(".pp-admin-record").filter({
    has: page.getByRole("heading", { name: updatedTitle, exact: true }),
  });
  await updatedRecord
    .getByRole("button", { name: `Delete ${updatedTitle}`, exact: true })
    .click();
  await updatedRecord
    .getByRole("button", { name: "Confirm deletion", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: updatedTitle, exact: true }),
  ).toHaveCount(0);
  await page.goto("/announcements");
  await expect(
    page.getByRole("heading", { name: updatedTitle, exact: true }),
  ).toHaveCount(0);
});
test("dialogs, mobile navigation, URL filters and reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Join the community", exact: true })
    .click();
  await page.keyboard.press("Control+k");
  await expect(page.locator("dialog[open]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search the platform").fill("career");
  await page
    .getByRole("dialog")
    .getByRole("link", { name: /Career roadmaps/ })
    .click();
  await expect(page).toHaveURL(/roadmaps/);
  await page.goto("/learn?category=AI%20Agents");
  await expect(
    page.getByRole("button", { name: "AI Agents", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  const mobileNav = page.getByRole("navigation", { name: "Explore navigation" });
  await mobileNav.getByText("Find your people", { exact: true }).click();
  await mobileNav.getByRole("link", { name: "Community", exact: true }).click();
  await expect(page).toHaveURL(/community/);
  await expect(
    page.getByRole("navigation", { name: "Explore navigation" }),
  ).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await expect(page.locator(".hero-copy")).toBeVisible();
});
test("spectrum follows native scrolling in both directions and cleans up across routes", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const story = page.locator(".spectrum-story");
  const navigation = spectrumNavigation(page);
  await expectPaintedSpectrum(page);
  await expect(navigation.getByRole("button")).toHaveCount(3);
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  for (const [chapter, index] of [
    ["explore", 0],
    ["innovate", 1],
    ["impact", 2],
    ["innovate", 1],
  ] as const) {
    await readSpectrumChapter(page, chapter);
    await expect(story).toHaveAttribute("data-active-step", String(index));
    await expect(navigation.getByRole("button").nth(index)).toHaveAttribute(
      "aria-current",
      "step",
    );
    await expect(navigation.locator('[aria-current="step"]')).toHaveCount(1);
  }
  await expect(story).toHaveAttribute("data-scroll-direction", "up");
  // All destinations remain discoverable in the document as ordinary content.
  await expect(page.getByRole("tabpanel")).toHaveCount(0);
  for (const [name, href] of [
    ["Find my starting point", "/learn"],
    ["Explore career paths", "/roadmaps"],
    ["Step into the project lab", "/projects"],
    ["Try a PromptVerse mission", "/promptverse"],
    ["Find my community", "/community"],
    ["Meet the PRISM team", "/about"],
  ]) {
    await expect(story.getByRole("link", { name })).toHaveAttribute(
      "href",
      href,
    );
  }
  await page
    .locator(".desktop-nav")
    .getByRole("link", { name: "Events", exact: true })
    .click();
  await expect(story).toHaveCount(0);
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await page
    .getByRole("link", { name: "PRISM AI home", exact: true })
    .first()
    .click();
  await expect(story).toBeVisible();
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await page.setViewportSize({ width: 1440, height: 800 });
  await readSpectrumChapter(page, "impact");
  await expect(story).toHaveAttribute("data-active-step", "2");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await readSpectrumChapter(page, "explore");
  await expect(story).toHaveAttribute("data-active-step", "0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await readSpectrumChapter(page, "innovate");
  await expect(story).toHaveAttribute("data-active-step", "1");
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("discovery paths work with a keyboard and navigation returns focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const navigation = spectrumNavigation(page);
  const explore = navigation.getByRole("button", { name: /Explore/ });
  const innovate = navigation.getByRole("button", { name: /Innovate/ });
  const impact = navigation.getByRole("button", { name: /Impact/ });
  await explore.focus();
  await page.keyboard.press("ArrowRight");
  await expect(innovate).toBeFocused();
  await expect(innovate).toHaveAttribute("aria-current", "step");
  await expect(page.locator("#spectrum-innovate h3")).toBeInViewport();
  await page.keyboard.press("End");
  await expect(impact).toBeFocused();
  await expect(impact).toHaveAttribute("aria-current", "step");
  await expect(page.locator("#spectrum-impact h3")).toBeInViewport();
  await page.keyboard.press("Home");
  await expect(explore).toBeFocused();
  await expect(explore).toHaveAttribute("aria-current", "step");
  await page.keyboard.press("ArrowLeft");
  await expect(impact).toBeFocused();
  await expect(impact).toHaveAttribute("aria-current", "step");
  await page
    .locator("#spectrum-impact")
    .getByRole("link", { name: "Find my community" })
    .click();
  await expect(page).toHaveURL(/community/);
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole("button", { name: "Open menu", exact: true });
  await menu.click();
  const mobileNav = page.getByRole("navigation", { name: "Explore navigation" });
  // All 15 routes remain present, but accordion links become available
  // to assistive technology only after the corresponding group is expanded.
  await expect(mobileNav.locator("a")).toHaveCount(15);
  await expect(mobileNav.getByRole("link")).toHaveCount(0);
  await mobileNav.getByText("Find your people", { exact: true }).click();
  await expect(mobileNav.getByRole("link")).toHaveCount(5);
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole("button", { name: /Find something good/ }).click();
  await expect(page.locator("dialog[open]")).toHaveCount(1);
  await expect(page.getByLabel("Search the platform")).toBeVisible();
});
test("mobile spectrum highlights visible chapters and buttons scroll to their content", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expectPaintedSpectrum(page);
  const story = page.locator(".spectrum-story");
  const navigation = spectrumNavigation(page);
  for (const [chapter, index] of [
    ["explore", 0],
    ["innovate", 1],
    ["impact", 2],
  ] as const) {
    await readSpectrumChapter(page, chapter);
    await expect(navigation.getByRole("button").nth(index)).toHaveAttribute(
      "aria-current",
      "step",
    );
    await expect(page.locator(`#spectrum-${chapter} h3`)).toBeInViewport();
  }
  await navigation.getByRole("button", { name: /Explore/ }).click();
  await expect(story).toHaveAttribute("data-active-step", "0");
  await expect(page.locator("#spectrum-explore h3")).toBeInViewport();
  await navigation.getByRole("button", { name: /Impact/ }).click();
  await expect(story).toHaveAttribute("data-active-step", "2");
  await expect(page.locator("#spectrum-impact h3")).toBeInViewport();
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("key surfaces have no serious or critical axe violations", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of [
    "/",
    "/events",
    "/learn",
    "/promptverse",
    "/community",
    "/recruitment",
  ]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    const result = await new AxeBuilder({ page }).analyze();
    expect(
      result.violations
        .filter((v) => ["serious", "critical"].includes(v.impact || ""))
        .map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      path,
    ).toEqual([]);
  }
});
