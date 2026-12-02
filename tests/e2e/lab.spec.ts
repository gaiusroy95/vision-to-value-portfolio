import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Phase 11 Lab: the exhibition index, Pulse and the three experiments.
 * Key interactions plus axe (WCAG 2.0–2.2 A/AA rules) in their main states.
 */

async function expectNoAxeViolations(page: Page, label: string) {
  // Scan from the top so the sticky header never "covers" controls (see products.spec.ts).
  await page.evaluate(() => window.scrollTo(0, 0));
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = results.violations.map(
    (v) =>
      `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} — ${n.failureSummary ?? ""}`).join(" | ")}`,
  );
  expect(summary, `axe violations: ${label}`).toEqual([]);
}

test.describe("Lab index", () => {
  test("presents nine numbered exhibits in two rooms with honest status labels", async ({
    page,
  }) => {
    await page.goto("/lab");
    await expect(page.getByRole("heading", { level: 1, name: "Working exhibits." })).toBeVisible();
    const products = page.getByRole("region", { name: "Products" });
    const experiments = page.getByRole("region", { name: "Experiments" });
    await expect(products.getByRole("listitem")).toHaveCount(6);
    await expect(experiments.getByRole("listitem")).toHaveCount(3);
    for (const name of [
      "Cortex",
      "FlowPilot",
      "Maison",
      "Orbit",
      "Finora",
      "Pulse",
      "API Explorer",
      "Event Stream",
      "Procedural Geometry",
    ]) {
      await expect(page.getByRole("heading", { level: 3, name: new RegExp(name) })).toBeVisible();
    }
    await expect(products.getByRole("link", { name: "Case study: Pulse" })).toHaveAttribute(
      "href",
      "/work/pulse",
    );
    await experiments.getByRole("link", { name: "Open the exhibit: API Explorer" }).click();
    await expect(page).toHaveURL(/\/lab\/api-explorer$/);
    await expect(page.getByRole("heading", { level: 1, name: "API Explorer" })).toBeVisible();
  });

  test("has no automatic accessibility violations", async ({ page }) => {
    await page.goto("/lab");
    await expectNoAxeViolations(page, "Lab index");
  });
});

test.describe("Pulse", () => {
  test("injects an outage, opens incidents, recovers and resolves them", async ({ page }) => {
    await page.goto("/lab/pulse");
    const services = page.getByRole("table", { name: /Simulated health/ });
    await expect(services.getByRole("row", { name: /Payments/ })).toContainText("Healthy");

    await page
      .getByRole("button", { name: "4× speed" })
      .or(page.getByText("4× speed"))
      .first()
      .click();
    await page.getByLabel("Service", { exact: true }).selectOption("payments");
    await page.getByLabel("Fault", { exact: true }).selectOption("outage");
    await page.getByRole("button", { name: "Inject fault" }).click();
    await expect(services.getByRole("row", { name: /Payments/ })).toContainText("Down", {
      timeout: 3000,
    });
    const incidents = page.getByRole("region", { name: "Incidents" });
    await expect(incidents.getByText(/INC-\d{3} · Payments · down/)).toBeVisible({ timeout: 5000 });
    await expect(
      page.getByRole("status").filter({ hasText: "opened for Payments" }),
    ).toBeAttached();

    await page.getByRole("button", { name: "Recover all" }).click();
    await expect(services.getByRole("row", { name: /Payments/ })).toContainText("Healthy", {
      timeout: 3000,
    });
    await expect(incidents.getByText("Resolved").first()).toBeVisible({ timeout: 6000 });
    await expect(page.getByRole("region", { name: "Event log" })).toContainText(
      "resolved for Payments",
    );
  });

  test("pauses, keeps real measurements separate, and resets", async ({ page }) => {
    await page.goto("/lab/pulse");
    const actual = page.getByRole("region", { name: "Actual measurements" });
    await expect(actual).toContainText(/\d+\.\d ms/, { timeout: 5000 }); // real ping round trip
    await expect(page.getByText("Simulated telemetry")).toBeVisible();

    await page.getByRole("button", { name: "Pause" }).click();
    const time = page.getByText(/Simulated time \d\d:\d\d:\d\d/);
    const frozen = await time.textContent();
    await page.waitForTimeout(1500);
    await expect(time).toHaveText(frozen ?? "");
    await expect(time).toContainText("paused");

    await page.getByRole("button", { name: "Reset" }).click();
    await expect(time).toContainText("00:01:00");
    await expectNoAxeViolations(page, "Pulse");
  });
});

test.describe("API Explorer", () => {
  test("sends real requests and shows status, timing, headers and body", async ({ page }) => {
    await page.goto("/lab/api-explorer");
    await page.getByRole("button", { name: "Send request" }).click();
    const response = page.getByRole("region", { name: "Response" });
    await expect(response.getByText("200 OK")).toBeVisible();
    await expect(response.getByText(/^\d+\.\d ms$/).first()).toBeVisible();
    await expect(response).toContainText("cache-control:");
    await expect(response.getByLabel("Response body")).toContainText('"category": "lighting"');
    await expectNoAxeViolations(page, "API Explorer with a response");
  });

  test("shows validation errors, 404s and client-side timeouts", async ({ page }) => {
    await page.goto("/lab/api-explorer");
    const response = page.getByRole("region", { name: "Response" });

    await page.getByRole("button", { name: "400 · limit too high" }).click();
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(response.getByText("400 Bad Request")).toBeVisible();
    await expect(response.getByLabel("Response body")).toContainText("limit can be at most 20.");

    await page.getByRole("radio", { name: /Get a product/ }).check({ force: true });
    await page.getByRole("button", { name: "404 · not found" }).click();
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(response.getByText("404 Not Found")).toBeVisible();

    await page.getByRole("radio", { name: /Create an order/ }).check({ force: true });
    await page.getByRole("button", { name: "400 · broken JSON" }).click();
    await expect(page.getByText("The body is not valid JSON.")).toBeVisible();
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(response.getByLabel("Response body")).toContainText("invalid_json");

    await page.getByRole("radio", { name: /Slow response/ }).check({ force: true });
    await page.getByRole("button", { name: "Timeout · 1,800 ms" }).click();
    await page.getByLabel("Client timeout").selectOption("500");
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(response.getByText("Timed out after 500 ms")).toBeVisible();
    await expect(response).toContainText("AbortController");

    await expect(response.getByRole("list").getByRole("listitem")).toHaveCount(4);
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(response).toContainText("Send a request to see");
  });
});

test.describe("Event Stream", () => {
  test("streams, pauses, resumes and resets", async ({ page }) => {
    await page.goto("/lab/event-stream");
    const inWindow = page.getByText("In window", { exact: true }).locator("..").locator("dd");
    await expect(inWindow).not.toHaveText("—", { timeout: 5000 });
    await page.getByLabel("Arrival rate").selectOption("1000");

    await page.getByRole("button", { name: "Pause" }).click();
    await expect(page.getByText("Paused", { exact: true })).toBeVisible();
    const frozen = await inWindow.textContent();
    await page.waitForTimeout(800);
    await expect(inWindow).toHaveText(frozen ?? "");

    await page.getByRole("button", { name: "Resume" }).click();
    await expect(inWindow).not.toHaveText(frozen ?? "", { timeout: 3000 });
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByRole("img", { name: /Events per second/ })).toBeVisible();
    await expect(page.getByRole("region", { name: "Actual measurements" })).toContainText(/ms/);
    await expectNoAxeViolations(page, "Event Stream");
  });
});

test.describe("Procedural Geometry", () => {
  test("regenerates on parameter changes, rotates by keyboard and resets", async ({ page }) => {
    await page.goto("/lab/procedural-geometry");
    const summary = page.getByText(/^Torus knot: [\d,]+ vertices/);
    await expect(summary).toContainText("960 vertices");

    await page.getByLabel("Segments").fill("64");
    await expect(summary).toContainText("512 vertices");

    const canvas = page.getByRole("img", { name: /Torus knot/ });
    await canvas.focus();
    const before = await summary.textContent();
    await page.keyboard.press("Shift+ArrowRight");
    await expect(summary).not.toHaveText(before ?? "");

    await page.getByText("Superformula", { exact: true }).click();
    await expect(page.getByText(/^Superformula: /)).toBeVisible();
    await expect(page.getByRole("button", { name: "Spin" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    await page.getByRole("button", { name: "Reset" }).click();
    await page.getByText("Torus knot", { exact: true }).click();
    await expect(page.getByText(/^Torus knot: /)).toContainText("960 vertices");
    await expect(page.getByText("Last frame: project, sort and draw").locator("..")).toContainText(
      /ms for [\d,]+ edges/,
    );
    await expectNoAxeViolations(page, "Procedural Geometry");
  });

  test("disables spinning under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/lab/procedural-geometry");
    await expect(page.getByRole("button", { name: "Spin" })).toBeDisabled();
    await expect(page.getByText(/reduced motion/)).toBeVisible();
  });
});

test("Lab pages cause no horizontal page overflow", async ({ page }) => {
  for (const path of [
    "/lab",
    "/lab/pulse",
    "/lab/api-explorer",
    "/lab/event-stream",
    "/lab/procedural-geometry",
  ]) {
    await page.goto(path);
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(false);
  }
});
