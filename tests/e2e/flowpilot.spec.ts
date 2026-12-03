import { expect, type Page, test } from "@playwright/test";

/**
 * FlowPilot, end to end, in a real browser against a production build.
 * Reduced motion makes playback reveal the whole run at once (except where
 * a test opts back in to watch it play).
 */
test.use({ reducedMotion: "reduce" });

const log = (page: Page) => page.getByRole("region", { name: "Execution log" });
const step = (page: Page, name: string) =>
  page
    .getByRole("list", { name: "Workflow steps" })
    // Node names read "<kind> [Sim] <label> <status>", matching the visible text.
    .getByRole("button", { name: new RegExp(`(^|\\s)${name}(\\s|$)`) });

test.beforeEach(async ({ page }) => {
  await page.goto("/lab/flowpilot");
  await page.locator("[data-ready]").waitFor(); // hydrated: controls respond
});

test("labels the demo as a simulation and runs onboarding without sending anything", async ({
  page,
}) => {
  await expect(page.getByRole("heading", { level: 1, name: "FlowPilot" })).toBeVisible();
  await expect(page.getByText("SIMULATION").first()).toBeVisible();
  await expect(page.getByText("Valid workflow")).toBeVisible();

  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(log(page).getByText("Succeeded").first()).toBeVisible();
  await expect(log(page)).toContainText('Not sent. Would deliver "Welcome aboard, Elif Arslan"');
  await expect(log(page)).toContainText("Skipped: this step is on a branch that was not taken.");
  await expect(log(page)).toContainText("Engine time (measured)");
  await expect(step(page, "Send welcome email")).toHaveAccessibleName(/Done/);
  await expect(page.getByRole("status")).toHaveText(/Run succeeded: 6 steps executed, 2 skipped/);
});

test("shows a failure, stops later steps, and resets", async ({ page }) => {
  await page.getByLabel("Sample input (synthetic)").selectOption("invalid-email");
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(log(page).getByText("Failed").first()).toBeVisible();
  await expect(log(page)).toContainText("trigger.email is not a valid email address.");
  await expect(log(page)).toContainText("Not run: the run stopped at an earlier failure.");
  await expect(step(page, "Check signup details")).toHaveAccessibleName(/Failed/);

  await page.getByRole("button", { name: "Reset run" }).click();
  await expect(log(page)).toContainText("Run the workflow to see each step.");
});

test("runs step by step and retries a transient outage", async ({ page }) => {
  await page.getByLabel("Sample input (synthetic)").selectOption("crm-outage");
  const stepButton = page.getByRole("button", { name: "Step", exact: true });
  await stepButton.click();
  await stepButton.click();
  await expect(log(page)).toContainText("2/8 steps");
  await expect(log(page)).not.toContainText("Create CRM contact");
  await stepButton.click();
  await expect(log(page)).toContainText("3 attempts");
  await expect(log(page)).toContainText("503 Service Unavailable (simulated outage)");
});

test("plays a run back step by step when motion is allowed", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await page.locator("[data-ready]").waitFor();
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(log(page).getByText(/^Running .+…$/)).toBeVisible();
  await expect(log(page).getByText("Succeeded").first()).toBeVisible({ timeout: 10_000 });
  await expect(log(page)).toContainText("8/8 steps");
});

test("runs the invoice and ticket workflows, including partial failure", async ({ page }) => {
  await page.getByLabel("Workflow", { exact: true }).selectOption("invoices");
  await page.getByLabel("Sample input (synthetic)").selectOption("large-no-po");
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(log(page)).toContainText("Rejected: the invoice has no purchase order number.");

  await page.getByLabel("Sample input (synthetic)").selectOption("small");
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(log(page)).toContainText("No money moved. Would schedule 1,240.00 EUR");

  await page.getByLabel("Workflow", { exact: true }).selectOption("tickets");
  await page.getByLabel("Sample input (synthetic)").selectOption("empty");
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(log(page).getByText("Completed with errors")).toBeVisible();
  await expect(log(page)).toContainText("Continuing: this step is set to continue after an error.");
});

test("validates edits with the keyboard and blocks invalid runs until fixed", async ({ page }) => {
  const node = step(page, "Send welcome email");
  await node.focus();
  await page.keyboard.press("Enter");
  const inspector = page.getByRole("region", { name: "Inspector" });
  const subject = inspector.getByLabel("Subject");
  await subject.fill("Welcome {{trigger.name");
  await expect(inspector.getByText("Subject: Unbalanced {{ }} in template.")).toBeVisible();
  await expect(subject).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("1 error · cannot run")).toBeVisible();
  await expect(page.getByRole("button", { name: "Run workflow" })).toBeDisabled();

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Valid workflow")).toBeVisible();

  // Arrow keys move the focused step on the canvas.
  const before = await node.boundingBox();
  await node.focus();
  await page.keyboard.press("Shift+ArrowDown");
  const after = await node.boundingBox();
  expect(after!.y).toBeGreaterThan(before!.y);
});

test("adds a step and connects it from the inspector, and keeps edits for the session", async ({
  page,
}) => {
  await page.getByLabel("Step type to add").selectOption("ticket.tag");
  await page.getByRole("button", { name: "Add", exact: true }).first().click();
  const inspector = page.getByRole("region", { name: "Inspector" });
  await inspector.getByLabel("Tags").fill("vip");
  await expect(inspector).toContainText("is not connected to the trigger and will not run.");
  await page.getByRole("button", { name: "Workflow overview" }).click();
  await expect(inspector).toContainText("is not connected to the trigger and will not run.");

  await step(page, "Schedule check-in").click();
  await inspector.getByLabel("Connect next to").selectOption({ label: "Add tags" });
  await inspector.getByRole("button", { name: "Add", exact: true }).click();
  await expect(inspector).toContainText("→ Add tags");
  await expect(page.getByText("Valid workflow")).toBeVisible();

  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(log(page)).toContainText("Tagged: vip.");

  await page.reload();
  await page.locator("[data-ready]").waitFor();
  await expect(step(page, "Add tags")).toBeVisible();
  await page.getByRole("button", { name: "Restore template" }).click();
  await expect(step(page, "Add tags")).toHaveCount(0);
});

test("connects steps by dragging from a port with a pointer", async ({ page, isMobile }) => {
  test.skip(isMobile, "Touch layouts connect steps through the inspector (covered above).");
  await page.getByLabel("Step type to add").selectOption("ticket.tag");
  await page.getByRole("button", { name: "Add", exact: true }).first().click();
  await page.getByRole("region", { name: "Inspector" }).getByLabel("Tags").fill("vip");

  const source = step(page, "Notify sales");
  // page.mouse uses viewport coordinates: bring the canvas into view first.
  await page.getByRole("region", { name: /^Canvas/ }).scrollIntoViewIfNeeded();
  const port = source.locator("span[title^='Drag to connect']");
  const target = step(page, "Add tags");
  const from = (await port.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();

  await expect(page.getByText("Valid workflow")).toBeVisible();
  await page.getByLabel("Sample input (synthetic)").selectOption("enterprise");
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(log(page)).toContainText("Tagged: vip.");
});

test("has no horizontal page overflow", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
