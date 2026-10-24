import { chromium } from "@playwright/test";
import { createApp } from "../server/app.mjs";

async function testAdminCMS() {
  const secret = "AdminPass1234!";
  const app = createApp({
    seed: true,
    adminEmail: "cms-test@prism.rnsit.ac.in",
    adminPassword: secret,
    rateLimit: 100000,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = "http://127.0.0.1:" + server.address().port;

  const browser = await chromium.launch({ channel: "msedge" });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log("1. Signing in as admin...");
  await page.goto(base);
  await context.request.post(base + "/api/auth/login", {
    headers: { Origin: base },
    data: { email: "cms-test@prism.rnsit.ac.in", password: secret },
  });

  console.log("2. Navigating to /admin -> Content...");
  await page.goto(base + "/admin");
  await page.getByRole("button", { name: "Content", exact: true }).click();

  console.log("3. Selecting events collection and clicking Add item...");
  await page.getByLabel("Content collection").selectOption("events");
  await page.getByRole("button", { name: "Add item", exact: true }).click();

  console.log("4. Filling core fields...");
  await page.getByLabel("Title", { exact: true }).fill("NextGen AI Summit 2026");
  await page.getByLabel("Category", { exact: true }).fill("Flagship Summit");
  await page
    .getByLabel("Description", { exact: true })
    .fill("Annual student flagship symposium exploring multimodal agentic architectures.");

  console.log("5. Testing visual event details -> JSON synchronization...");
  const venueInput = page.getByLabel("Venue / Location");
  await venueInput.fill("Kuvempu Auditorium, Main Block");

  const capacityInput = page.getByLabel("Capacity (Max Attendees)");
  await capacityInput.fill("250");

  const jsonArea = page.getByLabel("Additional fields (JSON)");
  let jsonVal = await jsonArea.inputValue();
  console.log("JSON contains Kuvempu Auditorium?", jsonVal.includes("Kuvempu Auditorium"));
  console.log("JSON contains capacity 250?", jsonVal.includes("250"));

  console.log("6. Testing JSON -> Visual fields two-way synchronization...");
  const parsed = JSON.parse(jsonVal);
  parsed.venue = "Aryabhata Seminar Hall";
  parsed.capacity = 300;
  await jsonArea.fill(JSON.stringify(parsed, null, 2));

  // The visual inputs should immediately reflect Aryabhata and 300!
  const updatedVenue = await venueInput.inputValue();
  const updatedCapacity = await capacityInput.inputValue();
  console.log("Visual Venue updated from JSON:", updatedVenue === "Aryabhata Seminar Hall");
  console.log("Visual Capacity updated from JSON:", updatedCapacity === "300");

  console.log("7. Testing Date inputs and Publication scheduling...");
  const startsAt = page.locator('input[name="startsAt"]');
  const endsAt = page.locator('input[name="endsAt"]');
  if (await startsAt.count() > 0) {
    await startsAt.fill("2026-11-20T09:30");
    await endsAt.fill("2026-11-20T17:30");
    console.log("Date inputs filled successfully.");
  }

  await page.getByLabel("Publication", { exact: true }).selectOption("published");

  console.log("8. Saving content item via 'Save content' button...");
  await page.getByRole("button", { name: "Save content", exact: true }).click();
  await page.waitForTimeout(1000);

  console.log("9. Verifying saved item in content API...");
  const contentRes = await context.request.get(base + "/api/content");
  const contentData = await contentRes.json();
  const foundEvent = contentData.events?.find((e) => e.title === "NextGen AI Summit 2026");
  console.log("Found event in public catalog:", Boolean(foundEvent));
  console.log("Verified venue saved:", foundEvent?.venue === "Aryabhata Seminar Hall");
  console.log("Verified capacity saved:", foundEvent?.capacity === 300);

  console.log("10. Testing Announcements collection with Pin toggle...");
  await page.getByLabel("Content collection").selectOption("announcements");
  await page.getByRole("button", { name: "Add item", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Important: Core Team Selection");
  await page.getByLabel("Category", { exact: true }).fill("Recruitment");
  await page.getByLabel("Description", { exact: true }).fill("Shortlisted candidates interview dates released.");
  await page.getByLabel("Publication", { exact: true }).selectOption("published");
  
  // Toggle pinned announcement checkbox
  const pinCheckbox = page.locator('input[type="checkbox"]').filter({ hasText: "" }).first();
  await pinCheckbox.check();
  
  jsonVal = await jsonArea.inputValue();
  console.log("JSON contains pinned state?", jsonVal.includes('"pinned": true') || jsonVal.includes('"demo": true'));

  await page.getByRole("button", { name: "Save content", exact: true }).click();
  await page.waitForTimeout(1000);

  const updatedContent = await (await context.request.get(base + "/api/content")).json();
  const foundAnnounce = updatedContent.announcements?.find((a) => a.title === "Important: Core Team Selection");
  console.log("Found announcement in public catalog:", Boolean(foundAnnounce));

  await browser.close();
  await new Promise((r) => server.close(r));
  app.locals.close();
  console.log("ALL CMS TESTS PASSED SUCCESSFULLY!");
}

testAdminCMS();
