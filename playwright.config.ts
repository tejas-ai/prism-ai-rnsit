import { defineConfig, devices } from "@playwright/test";
import { randomUUID } from "node:crypto";

// Ephemeral credentials belong only to the disposable in-memory browser server.
process.env.PRISM_TEST_ADMIN_PASSWORD ??= randomUUID();

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:4180",
    storageState: { cookies: [], origins: [{ origin: "http://127.0.0.1:4180", localStorage: [{ name: "prism:intro:automated-test-bypass:v2", value: "1" }] }] },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 10_000,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel: process.env.PLAYWRIGHT_CHANNEL || "msedge",
        viewport: { width: 1440, height: 1000 },
      },
    },
  ],
  webServer: {
    command: "node scripts/test-server.mjs",
    url: "http://127.0.0.1:4180/api/content",
    reuseExistingServer: false,
    env: { PRISM_TEST_ADMIN_PASSWORD: process.env.PRISM_TEST_ADMIN_PASSWORD },
  },
});
