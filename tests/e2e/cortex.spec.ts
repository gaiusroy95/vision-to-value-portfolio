import { expect, test } from "@playwright/test";

/**
 * Cortex demo mode, end to end, in a real browser against a production build.
 * Reduced motion makes simulated streaming complete instantly.
 */
test.use({ reducedMotion: "reduce" });

test.beforeEach(async ({ page }) => {
  await page.goto("/lab/cortex");
  await page.locator("[data-ready]").waitFor(); // hydrated: clicks are handled
});

test("labels demo mode as a simulation and disables unconfigured live mode", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1, name: "Cortex" })).toBeVisible();
  await expect(page.getByText("Answers are assembled by deterministic code")).toBeVisible();
  const live = page.getByRole("radio", { name: "Live AI" });
  await expect(live).toBeDisabled();
  await expect(page.getByText("Live AI is not configured on this deployment.")).toBeVisible();
});

test("answers a suggested question with a citation that opens the exact passage", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Who can approve a refund of 400 euros?" }).click();

  const answer = page.getByRole("article", { name: /Answer to: Who can approve a refund/ });
  await expect(answer.getByText("Simulation")).toBeVisible();
  await expect(answer).toContainText("Larger refunds require approval from the support lead.");

  const citation = answer.getByRole("button", {
    name: /Source 1: Customer Support Playbook, Refunds/,
  });
  // Two quoted sentences can come from the same passage, so [1] may appear twice.
  await citation.first().click();

  const source = page.getByRole("article", {
    name: "Source 1: Customer Support Playbook, Refunds",
  });
  await expect(source).toBeFocused();
  await expect(source).toContainText("Support agents may approve refunds up to 250 euros");
  await expect(page.getByRole("status")).toHaveText(/Answer ready, citing \d source/);
});

test("keeps the conversation during the session and clears it on request", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Your question" });
  await input.fill("How long must passwords be?");
  await input.press("Enter");
  await expect(
    page.getByRole("article", { name: /Answer to: How long must passwords be/ }),
  ).toContainText("at least 14 characters");

  await page.reload();
  await expect(
    page.getByRole("article", { name: /Answer to: How long must passwords be/ }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByText("Ask the library a question.")).toBeVisible();
});

test("respects document selection and says when nothing is found", async ({ page }) => {
  await page.getByRole("button", { name: "None" }).click();
  await expect(page.getByRole("textbox", { name: "Your question" })).toBeDisabled();
  await expect(page.getByText("Select at least one document to start.")).toBeVisible();

  await page.getByText("Employee Handbook: Work & Leave").click();
  const input = page.getByRole("textbox", { name: "Your question" });
  await input.fill("Who can approve a refund of 400 euros?");
  await input.press("Enter");
  // The refund policy is not in the selected document, so it must not be cited.
  const answer = page.getByRole("article", { name: /Answer to: Who can approve a refund/ });
  await expect(answer).not.toContainText("support lead");
});

test("live endpoint refuses requests when no key is configured", async ({ request }) => {
  const response = await request.post("/api/cortex", {
    data: { question: "test", documentIds: ["support"], history: [] },
  });
  expect(response.status()).toBe(503);
  expect(await response.json()).toMatchObject({ code: "live_unavailable" });
});

test("has no horizontal overflow", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
