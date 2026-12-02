import { defineConfig, devices } from "@playwright/test";

const PORT = 3210;

/**
 * End-to-end tests against a production build. Uses the locally installed
 * Google Chrome (`channel: "chrome"`), so no browser download is needed.
 * The server runs WITHOUT an API key: these tests cover demo mode and the
 * "live not configured" state, never a paid call.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
        viewport: { width: 1440, height: 900 },
      },
    },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { ANTHROPIC_API_KEY: "" },
    timeout: 120_000,
  },
});
