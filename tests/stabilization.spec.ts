import { test, expect } from "@playwright/test";

test.use({ timezoneId: "Asia/Kolkata" });

for (const path of ["/events", "/projects", "/promptverse"]) {
  test(`interrupted module download recovers the original deep link ${path}`, async ({
    page,
  }) => {
    let attempts = 0;
    await page.route("**/assets/PlatformPages-*.js", (route) =>
      ++attempts === 1 ? route.abort("connectionclosed") : route.continue(),
    );
    await page.goto(path);
    await expect(page.locator("h1")).not.toHaveText("A small detour.");
    await expect.poll(() => attempts).toBe(2);
    await expect(page.locator(".pp-intro h1")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  });
}
test("persistent module failures stop after one recovery instead of reloading forever", async ({
  page,
}) => {
  let attempts = 0;
  let documentLoads = 0;
  page.on("request", (request) => {
    if (
      request.isNavigationRequest() &&
      request.resourceType() === "document" &&
      new URL(request.url()).pathname === "/events"
    ) {
      documentLoads++;
    }
  });
  await page.route("**/assets/PlatformPages-*.js", (route) => {
    attempts++;
    return route.abort("connectionclosed");
  });
  await page.goto("/events");
  await expect(
    page.getByRole("heading", { name: "A small detour." }),
  ).toBeVisible();
  // A browser may report same-document history changes as frame navigations.
  // Only real HTML document requests establish whether full reloads occurred.
  expect(attempts).toBeGreaterThanOrEqual(2);
  expect(documentLoads).toBe(2); // Initial visit + one automatic recovery.
  await expect(
    page.getByRole("button", { name: "Reload the platform" }),
  ).toBeVisible();
  await page.waitForTimeout(750);
  expect(documentLoads).toBe(2); // No further HTML reloads after the error screen becomes visible.
});

test("blocked stylesheets do not break lazy page loading", async ({ page }) => {
  await page.route("**/*.css", (route) => route.abort("blockedbyclient"));
  await page.goto("/events");
  await expect(page.locator(".pp-intro h1")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "A small detour." }),
  ).toHaveCount(0);
});

test("content editor saves structured event fields, dates and speakers without JSON", async ({
  page,
}) => {
  const base = "http://127.0.0.1:4180";
  await page.request.post("/api/auth/login", {
    headers: { Origin: base },
    data: {
      email: "browser-admin@example.test",
      password: process.env.PRISM_TEST_ADMIN_PASSWORD,
    },
  });
  await page.goto("/admin");
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByLabel("Content collection").selectOption("events");
  await page.getByRole("button", { name: "Add item", exact: true }).click();
  await expect(
    page.getByText("Additional fields (JSON)", { exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Title", { exact: true }).fill("Stabilization event");
  await page
    .getByLabel("Description", { exact: true })
    .fill("A structured event saved entirely through the visual editor.");
  await page.getByLabel("Starts at", { exact: true }).fill("2030-02-03T14:00");
  await page.getByLabel("Ends at", { exact: true }).fill("2030-02-03T13:00");
  await page.getByRole("button", { name: "Save content", exact: true }).click();
  await expect(page.locator(".cms-editor").getByRole("alert")).toContainText(
    "end after it starts",
  );
  await expect(page.getByLabel("Ends at", { exact: true })).toBeFocused();
  await page.getByLabel("Ends at", { exact: true }).fill("2030-02-03T16:00");
  await page
    .getByLabel("Registration closes", { exact: true })
    .fill("2030-02-03T13:00");
  await page
    .getByLabel("Event display timezone", { exact: true })
    .fill("Asia/Kolkata");
  await page.getByRole("button", { name: "Add speakers", exact: true }).click();
  await page.getByLabel("Name 1", { exact: true }).fill("QA Speaker");
  await page.getByLabel("Role 1", { exact: true }).fill("Research facilitator");
  await page
    .getByLabel("What to bring", { exact: true })
    .pressSequentially("Laptop");
  await page.getByLabel("What to bring", { exact: true }).press("Enter");
  await page
    .getByLabel("What to bring", { exact: true })
    .pressSequentially("Curiosity");
  await page.getByRole("button", { name: "Save content", exact: true }).click();
  await expect(page.locator(".cms-editor")).toHaveCount(0);
  const data = await (await page.request.get("/api/admin")).json();
  const item = data.collections.events.find(
    (r: any) => r.title === "Stabilization event",
  );
  expect(item.startsAt).toBe("2030-02-03T08:30:00.000Z");
  expect(item.endsAt).toBe("2030-02-03T10:30:00.000Z");
  expect(item.speakers).toEqual([
    { name: "QA Speaker", role: "Research facilitator" },
  ]);
  expect(item.requirements).toEqual(["Laptop", "Curiosity"]);
  expect(item.publicationStatus).toBe("draft");
  const record = page.locator(".pp-admin-record").filter({
    has: page.getByRole("heading", {
      name: "Stabilization event",
      exact: true,
    }),
  });
  await record.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(page.getByLabel("Starts at", { exact: true })).toHaveValue(
    "2030-02-03T14:00",
  );
  await expect(page.getByLabel("Role 1", { exact: true })).toHaveValue(
    "Research facilitator",
  );
  // Existing records can retain explicit offsets. Editing one picker must
  // compare actual instants, not sort mixed UTC and offset strings.
  await page.getByRole("button", { name: "Close content editor" }).click();
  const update = await page.request.patch(
    `/api/admin/content/events/${item.id}`,
    {
      headers: { Origin: base },
      data: {
        startsAt: "2030-02-03T14:00:00+05:30",
        endsAt: "2030-02-03T16:00:00+05:30",
        registrationDeadline: "2030-02-03T13:00:00+05:30",
      },
    },
  );
  expect(update.ok()).toBe(true);
  await page.reload();
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByLabel("Content collection").selectOption("events");
  await record.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Starts at", { exact: true }).fill("2030-02-03T17:00");
  await page.getByRole("button", { name: "Save content", exact: true }).click();
  await expect(page.getByLabel("Ends at", { exact: true })).toBeFocused();
  await expect(page.locator(".cms-editor").getByRole("alert")).toContainText(
    "end after it starts",
  );
});

test("mobile prism survives resize, context loss, restored pages and reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const scene = page.locator(".spectrum-beam-scene");
  await scene.scrollIntoViewIfNeeded();
  await expect(scene).toHaveAttribute("data-painted", "true");
  for (const width of [320, 428, 768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(scene).toHaveAttribute("data-painted", "true");
  }
  await scene.locator("canvas").dispatchEvent("contextlost");
  await expect(scene.locator(".spectrum-static")).toBeVisible();
  await expect(scene.locator("canvas")).toHaveCSS("opacity", "0");
  await scene.locator("canvas").dispatchEvent("contextrestored");
  await expect(scene).toHaveAttribute("data-painted", "true");
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  );
  await expect(scene).toHaveAttribute("data-painted", "true");
  const painted = await scene
    .locator("canvas")
    .evaluate((canvas: HTMLCanvasElement) =>
      canvas
        .getContext("2d")!
        .getImageData(0, 0, canvas.width, canvas.height)
        .data.some((v, index) => index % 4 === 3 && v > 0),
    );
  expect(painted).toBe(true);
});

test("prism keeps a visible fallback when a canvas context is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = (() => null) as any;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const art = page.locator(".spectrum-static");
  await art.scrollIntoViewIfNeeded();
  await expect(art).toBeVisible();
});

test("mobile project form begins inside the first screen and submits successfully", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.request.post("/api/auth/register", {
    headers: { Origin: "http://127.0.0.1:4180" },
    data: {
      name: "Mobile QA",
      email: `mobile-${Date.now()}@example.test`,
      password: "mobile-QA-password-924",
    },
  });
  await page.goto("/projects/submit");
  const title = page.getByLabel("Project title", { exact: true });
  await expect(title).toBeVisible();
  const box = await title.boundingBox();
  expect(box!.y + box!.height).toBeLessThan(700);
  await title.fill("Mobile campus assistant");
  for (const label of [
    "Short description",
    "Problem statement",
    "Your solution",
  ])
    await page
      .getByLabel(label, { exact: true })
      .fill(
        "A useful campus project with documented evaluation and accessible design.",
      );
  await page
    .getByRole("button", { name: "Submit for review", exact: true })
    .click();
  await expect(
    page.getByText("Saved. Your project is awaiting review."),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".workflow-record h3")).toHaveText(
    "Mobile campus assistant",
  );
});

test("homepage artwork and headline arrive in HTML and hydrate without errors", async ({
  page,
  request,
}) => {
  const html = await (await request.get("/")).text();
  expect(html).toContain('data-prerendered="true"');
  expect(html).toContain('id="hero-title"');
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Find your people", exact: true })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});
