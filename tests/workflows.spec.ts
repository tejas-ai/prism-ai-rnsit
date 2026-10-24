import { test, expect } from "@playwright/test";

const origin = "http://127.0.0.1:4180";
test("project submission, private review, publication, verified XP and reversal work across student and admin screens", async ({
  page,
  browser,
}) => {
  test.setTimeout(60000);
  const email = `workflow-${Date.now()}@example.test`;
  const projectTitle = `Accessible learning assistant ${Date.now()}`;
  const registered = await page.request.post("/api/auth/register", {
    headers: { Origin: origin },
    data: {
      name: "Workflow Student",
      email,
      password: "private-workflow-password!",
    },
  });
  expect(registered.status()).toBe(201);
  await page.goto("/projects/submit");
  await page.getByLabel("Project title", { exact: true }).fill(projectTitle);
  await page
    .getByLabel("Short description")
    .fill(
      "An accessible learning interface with documented sources and limitations.",
    );
  await page
    .getByLabel("Problem statement")
    .fill(
      "Students need a simple way to find accessible learning documentation.",
    );
  await page
    .getByLabel("Your solution")
    .fill(
      "A searchable interface with citations and a documented evaluation plan.",
    );
  await page.getByLabel("Technologies (comma separated)").fill("Python, React");
  await page
    .getByLabel("Team members (comma separated)")
    .fill("Workflow Student");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(
    page.getByText("Saved. Your project is awaiting review."),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: projectTitle })).toBeVisible();
  const publicBefore = await page.request.get("/api/content");
  expect(
    (await publicBefore.json()).projects.some(
      (item: any) => item.title === projectTitle,
    ),
  ).toBe(false);

  const context = await browser.newContext();
  const admin = await context.newPage();
  const login = await context.request.post(origin + "/api/auth/login", {
    headers: { Origin: origin },
    data: {
      email: "browser-admin@example.test",
      password: process.env.PRISM_TEST_ADMIN_PASSWORD,
    },
  });
  expect(login.status()).toBe(200);
  await admin.goto(origin + "/admin");
  await admin
    .getByRole("button", { name: "Project reviews", exact: true })
    .click();
  const project = admin
    .locator("article")
    .filter({ has: admin.getByRole("heading", { name: projectTitle }) });
  await project.getByLabel("Decision").selectOption("approved");
  await project
    .getByLabel("Review note")
    .fill("Confirmed project evidence and contributor permission.");
  await project.getByRole("button", { name: "Save project review" }).click();
  await expect(project.getByText("approved", { exact: true })).toBeVisible();
  await page.goto("/projects");
  await page
    .getByRole("link")
    .filter({ has: page.getByRole("heading", { name: projectTitle }) })
    .click();
  await expect(page.locator("h1")).toContainText(projectTitle);

  await admin
    .getByRole("button", { name: "Points & levels", exact: true })
    .click();
  const award = admin
    .locator("form")
    .filter({ has: admin.getByRole("heading", { name: "Award verified XP" }) });
  await award
    .getByLabel("Member", { exact: true })
    .selectOption({ label: "Workflow Student" });
  await award.getByLabel("Category", { exact: true }).selectOption("Projects");
  await award.getByLabel("Points", { exact: true }).fill("300");
  await award
    .getByLabel("Evidence URL")
    .fill("https://example.test/verified-project");
  await award
    .getByLabel("Verification reason")
    .fill("Reviewed the documented implementation and contributor evidence.");
  await award.getByRole("button", { name: "Record verified award" }).click();
  const entry = admin
    .locator("article")
    .filter({ hasText: "Workflow Student · +300 XP" });
  await expect(entry).toBeVisible();
  await page.goto("/profile");
  await page
    .getByRole("button", { name: "Contributions", exact: true })
    .click();
  await expect(page.getByText("+300 XP", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit profile", exact: true }).click();
  await page.getByRole("checkbox", { name: /Show my name/ }).check();
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await page.goto("/leaderboard");
  await expect(
    page.getByRole("cell", { name: /Workflow Student/ }),
  ).toBeVisible();
  await page.getByLabel("Contribution category").selectOption("Projects");
  await expect(
    page.getByRole("cell", { name: /Workflow Student/ }),
  ).toBeVisible();
  await entry.getByRole("button", { name: "Correct this award" }).click();
  await entry
    .getByLabel("Why is this award being reversed?")
    .fill("Evidence was withdrawn and the award needs correction.");
  await entry.getByRole("button", { name: "Record reversal" }).click();
  await expect(
    admin.getByText("Workflow Student · -300 XP", { exact: true }),
  ).toBeVisible();
  await page.goto("/profile");
  await page
    .getByRole("button", { name: "Contributions", exact: true })
    .click();
  await expect(page.getByText("-300 XP", { exact: true })).toBeVisible();
  await admin.getByRole("button", { name: "Audit log", exact: true }).click();
  await expect(
    admin.getByText("reverse points", { exact: true }),
  ).toBeVisible();
  await context.close();
});

test("reported routes survive refresh, client navigation, history and correct missing-asset responses", async ({
  page,
}) => {
  test.setTimeout(90000);
  const paths = [
    "/about",
    "/events",
    "/projects",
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
    "/admin",
    "/events/agentic-ai-lab",
    "/projects/campus-copilot",
  ];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of paths) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    await page.reload();
    await expect(page.locator("h1")).not.toContainText("small detour");
  }
  await page.goto("/projects");
  await page.getByRole("link", { name: /Share your project/ }).click();
  await expect(page).toHaveURL(/\/projects\/submit$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/projects$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/projects\/submit$/);
  const missing = await page.request.get("/assets/does-not-exist.js");
  expect(missing.status()).toBe(404);
  expect(missing.headers()["content-type"]).toContain("text/plain");
  const invalid = await page.goto("/not-a-valid-prism-page");
  expect(invalid?.status()).toBe(404);
  expect(errors).toEqual([]);
});
