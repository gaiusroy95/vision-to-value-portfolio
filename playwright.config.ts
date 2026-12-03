import { defineConfig, devices } from "@playwright/test";

const PORT = 3210;
const MAILTO_PORT = 3211;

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
  // CI runners have 2 vCPUs; two workers keep both servers responsive.
  workers: process.env.CI ? 2 : undefined,
  // CI (Phase 20): an HTML report and JUnit XML for the uploaded artifacts,
  // plus inline annotations on pull requests. Locally: the console list only.
  reporter: process.env.CI
    ? [
        ["list"],
        ["github"],
        ["html", { outputFolder: "playwright-report", open: "never" }],
        ["junit", { outputFile: "playwright-report/junit.xml" }],
      ]
    : [["list"]],
  outputDir: "test-results",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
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
  webServer: [
    {
      // Main server. Contact delivery is "configured" with fake credentials so
      // the form renders in deliver mode; every e2e test mocks /api/contact,
      // so nothing reaches the email provider.
      command: `npm run start -- -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      env: {
        ANTHROPIC_API_KEY: "",
        RESEND_API_KEY: "re_e2e_not_a_real_key",
        CONTACT_EMAIL: "hello@portfolio.test",
        CONTACT_FROM_EMAIL: "Portfolio <form@portfolio.test>",
      },
      timeout: 120_000,
    },
    {
      // Same build without provider credentials: the contact page falls back
      // to the visitor's email app (mailto mode).
      command: `npm run start -- -p ${MAILTO_PORT}`,
      url: `http://localhost:${MAILTO_PORT}`,
      reuseExistingServer: !process.env.CI,
      env: { ANTHROPIC_API_KEY: "", RESEND_API_KEY: "", CONTACT_EMAIL: "hello@portfolio.test" },
      timeout: 120_000,
    },
  ],
});
