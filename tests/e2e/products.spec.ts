import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Phase 10 product demonstrations: key interactions and automated
 * accessibility checks (axe, WCAG 2.0–2.2 A/AA rules) in their main states.
 */
test.use({ reducedMotion: "reduce" });

async function expectNoAxeViolations(page: Page, label: string) {
  // Scan from the top: otherwise axe's target-size rule reports controls the
  // sticky site header happens to cover at the current scroll position.
  // Every element is still checked; only that scroll-dependent overlap is removed.
  await page.evaluate(() => window.scrollTo(0, 0));
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = results.violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.nodes.map((n) => `${n.target.join(" ")} — ${n.failureSummary ?? ""}`).join(" | ")}`,
  );
  expect(summary, `axe violations: ${label}`).toEqual([]);
}

const frame = (page: Page, name: string) => page.locator(`[data-product="${name}"]`).first();

/* ── Maison ──────────────────────────────────────────────────────────── */

test.describe("Maison", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab/maison");
  });

  test("filters and sorts the catalog", async ({ page }) => {
    const store = frame(page, "maison");
    await expect(store.getByText("9 products")).toBeVisible();
    await store.getByRole("button", { name: "Lighting" }).click();
    await expect(store.getByRole("heading", { level: 2, name: "Lighting" })).toBeVisible();
    await expect(store.getByText("2 products")).toBeVisible();

    await store.getByRole("button", { name: "All", exact: true }).click();
    // Filters live in a disclosure on small screens.
    const disclosure = store.locator("details");
    if (await disclosure.isVisible()) await disclosure.locator("summary").click();
    await store.getByLabel("In stock only").filter({ visible: true }).check();
    await expect(store.getByText("8 products")).toBeVisible();
    await expect(store.getByRole("button", { name: /Brook carafe/ })).toHaveCount(0);

    await store.getByLabel("Sort").selectOption("price-asc");
    await expect(store.getByRole("listitem").filter({ hasText: "€" }).first()).toContainText(
      "Still mug",
    );
  });

  test("chooses variants, updates price and stock, and adds to the cart", async ({ page }) => {
    const store = frame(page, "maison");
    await store.getByRole("button", { name: /Ora vase/ }).click();
    await expect(store.getByRole("heading", { level: 2, name: "Ora vase" })).toBeFocused();
    await store.getByRole("radio", { name: /^L/ }).check({ force: true });
    await expect(store.getByText("€102.00")).toBeVisible();
    await store.getByRole("radio", { name: "Clay" }).check({ force: true });
    await store.getByRole("radio", { name: /^L/ }).check({ force: true });
    await expect(store.getByText("Sold out in this finish and size.")).toBeVisible();
    await expect(store.getByRole("button", { name: "Sold out" })).toBeDisabled();

    await store.getByRole("radio", { name: "S", exact: true }).check({ force: true });
    await store.getByRole("button", { name: "Add to cart" }).click();
    await expect(store.getByRole("button", { name: "Cart, 1 item" })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Added" })).toHaveText(
      "Added 1 × Ora vase, Clay, S to your cart.",
    );
  });

  test("calculates totals with free shipping and a promotion code", async ({ page }) => {
    const store = frame(page, "maison");
    await store.getByRole("button", { name: /Luma table lamp/ }).click();
    await store.getByRole("button", { name: "Add to cart" }).click();
    await store.getByRole("button", { name: /^Cart/ }).click();
    const cart = page.getByRole("dialog", { name: "Your cart" });
    await expect(cart).toBeVisible();
    await expect(cart.getByText("Free")).toBeVisible();
    await cart.getByLabel(/Promotion code/).fill("welcome10");
    await cart.getByRole("button", { name: "Apply" }).click();
    await expect(cart.getByText("Welcome, 10% off applied.")).toBeVisible();
    await expect(cart.getByText("−€18.90")).toBeVisible();
    await expect(cart.getByText("€170.10")).toBeVisible();
    await expectNoAxeViolations(page, "Maison cart open");

    await page.keyboard.press("Escape");
    await expect(cart).toBeHidden();
    await expect(store.getByRole("button", { name: /^Cart/ })).toBeFocused();
  });

  test("validates and completes the simulated checkout without payment fields", async ({
    page,
  }) => {
    const store = frame(page, "maison");
    await store.getByRole("button", { name: /Terra serving bowl/ }).click();
    await store.getByRole("button", { name: "Add to cart" }).click();
    await store.getByRole("button", { name: /^Cart/ }).click();
    await page
      .getByRole("dialog", { name: "Your cart" })
      .getByRole("button", { name: "Checkout" })
      .click();

    await store.getByRole("button", { name: "Continue to review" }).click();
    const summary = store.getByRole("alert");
    await expect(summary).toBeFocused();
    await expect(summary).toContainText("Please check 5 fields");
    await expect(store.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
    await expectNoAxeViolations(page, "Maison checkout errors");

    // No payment fields exist anywhere in the flow.
    await expect(store.getByLabel(/card|cvc|iban/i)).toHaveCount(0);

    await store.getByRole("button", { name: "Fill with sample details" }).click();
    await store.getByRole("button", { name: "Continue to review" }).click();
    await expect(store.getByRole("heading", { level: 2, name: "Review your order" })).toBeFocused();
    await store.getByRole("button", { name: "Place order (simulated)" }).click();
    await expect(store.getByRole("heading", { level: 2 })).toContainText(
      /Order MSN-[0-9A-Z]{7} is confirmed/,
    );
    await expect(store).toContainText("no payment was taken");

    await store.getByRole("button", { name: "Continue shopping" }).click();
    await expect(store.getByRole("button", { name: "Cart, 0 items" })).toBeVisible();
  });

  test("has no automatic accessibility violations", async ({ page }) => {
    await expectNoAxeViolations(page, "Maison catalog");
    await frame(page, "maison")
      .getByRole("button", { name: /Ora vase/ })
      .click();
    await expectNoAxeViolations(page, "Maison product");
  });
});

/* ── Orbit ───────────────────────────────────────────────────────────── */

test.describe("Orbit", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab/orbit");
  });

  test("filters accounts and analytics together", async ({ page }) => {
    const app = frame(page, "orbit");
    await expect(app.getByText("24 of 24 accounts")).toBeVisible();
    const pipeline = app.locator("dd").first();
    const before = await pipeline.textContent();

    await app.getByLabel("Owner").selectOption("Mara Lind");
    await expect(app.getByText(/^\d+ of 24 accounts/)).not.toHaveText(/^24 of 24/);
    await expect(pipeline).not.toHaveText(before ?? "");

    await app.getByRole("button", { name: /^Won:/ }).click();
    await expect(app.getByLabel("Deal stage")).toHaveValue("won");
    await expect(app.getByRole("table").getByText("Lead")).toHaveCount(0);

    await app.getByRole("button", { name: "Clear filters" }).click();
    await expect(app.getByText("24 of 24 accounts")).toBeVisible();

    await app.getByLabel("Search").fill("kestrel");
    await expect(app.getByText("1 of 24 accounts")).toBeVisible();
  });

  test("sorts the table", async ({ page }) => {
    const app = frame(page, "orbit");
    await app.getByRole("button", { name: /^Account/ }).click();
    await expect(app.getByRole("columnheader", { name: /Account/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    await expect(app.getByRole("row").nth(1)).toContainText("Alder Retail");
  });

  test("updates a deal and notes locally, and the dashboard recalculates", async ({ page }) => {
    const app = frame(page, "orbit");
    const wonTile = app
      .locator("div")
      .filter({ hasText: /^Won, last 180 days/ })
      .locator("dd")
      .first();
    const wonBefore = await wonTile.textContent();

    await app.getByRole("button", { name: /^Tidewater Energy/ }).click();
    const drawer = page.getByRole("dialog", { name: "Tidewater Energy" });
    await expect(drawer).toBeVisible();
    const stage = drawer.getByRole("combobox", { name: /^Stage of/ }).first();
    await stage.selectOption("won");
    await expect(page.getByRole("status").filter({ hasText: "moved to Won" })).toBeVisible();

    await drawer.getByLabel("Add a note").fill("Signed after the security review.");
    await drawer.getByRole("button", { name: "Save note" }).click();
    await expect(drawer.getByText("Signed after the security review.")).toBeVisible();
    await expectNoAxeViolations(page, "Orbit account drawer");

    await drawer.getByRole("button", { name: "Close" }).click();
    await expect(wonTile).not.toHaveText(wonBefore ?? "");

    await app.getByRole("button", { name: "Reset sample data" }).click();
    await expect(wonTile).toHaveText(wonBefore ?? "");
  });

  test("offers chart data as tables and has no automatic accessibility violations", async ({
    page,
  }) => {
    const app = frame(page, "orbit");
    await expectNoAxeViolations(page, "Orbit dashboard");
    await app
      .getByRole("button", { name: /as a table$/ })
      .first()
      .click();
    await expect(app.getByRole("table", { name: "Deal value by stage" })).toBeVisible();
    await expectNoAxeViolations(page, "Orbit chart as table");
  });
});

/* ── Finora ──────────────────────────────────────────────────────────── */

test.describe("Finora", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab/finora");
  });

  test("switches months and shows an overspend", async ({ page }) => {
    const app = frame(page, "finora");
    await expect(app.getByText("November 2026", { exact: true })).toBeVisible();
    await expect(app.getByRole("button", { name: "Next month" })).toBeDisabled();
    await app.getByRole("button", { name: "Previous month" }).click();
    await expect(app.getByText("October 2026", { exact: true })).toBeVisible();
    await app.getByRole("button", { name: "Budgets" }).click();
    const dining = app.getByRole("listitem").filter({ hasText: "Dining out" });
    await expect(dining).toContainText("over");
    await expect(dining.getByRole("meter")).toHaveAttribute("aria-valuetext", /over budget/);
  });

  test("edits a budget with validation, and the overview recalculates", async ({ page }) => {
    const app = frame(page, "finora");
    await app.getByRole("button", { name: "Budgets" }).click();
    await app.getByRole("button", { name: "Edit Dining out budget" }).click();
    const input = app.getByLabel("Monthly budget for Dining out (€)");
    await expect(input).toBeFocused();
    await input.fill("-20");
    await app.getByRole("button", { name: "Save" }).click();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(app.getByText("Enter an amount in euros")).toBeVisible();
    await expectNoAxeViolations(page, "Finora budget error");

    await input.fill("400");
    await app.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Dining out budget saved." }),
    ).toBeVisible();
    await expect(app.getByRole("listitem").filter({ hasText: "Dining out" })).toContainText(
      "/ €400",
    );

    await app.getByRole("button", { name: "Overview" }).click();
    await expect(app.getByText(/left of €2,655/)).toBeVisible();
  });

  test("filters transactions", async ({ page }) => {
    const app = frame(page, "finora");
    await app.getByRole("button", { name: "Transactions" }).click();
    await app.getByRole("button", { name: "Previous month" }).click();
    await app.getByText("Money in", { exact: true }).click();
    await expect(app.getByText(/^1 transaction · in €3,240.00/)).toBeVisible();
    await app.getByText("All", { exact: true }).click();
    await app.getByLabel("Category").selectOption("groceries");
    await app.getByLabel("Search merchants").fill("verde");
    const items = app.getByRole("listitem");
    await expect(items.first()).toContainText("Verde Market");
    await app.getByLabel("Search merchants").fill("zzz");
    await expect(app.getByText("No transactions match.")).toBeVisible();
  });

  test("reads the pace chart by keyboard and has no automatic accessibility violations", async ({
    page,
  }) => {
    const app = frame(page, "finora");
    await expectNoAxeViolations(page, "Finora overview");
    const chart = app.getByRole("group", { name: /Cumulative spending/ });
    await chart.focus();
    await page.keyboard.press("Home");
    await expect(chart.getByRole("status")).toContainText("1 Nov");
    await page.keyboard.press("ArrowRight");
    await expect(chart.getByRole("status")).toContainText("2 Nov");
    await app
      .getByRole("button", { name: /as a table$/ })
      .first()
      .click();
    await expect(app.getByRole("table", { name: "Spending vs budget pace" })).toBeVisible();
  });
});

test("product frames cause no horizontal page overflow", async ({ page }) => {
  for (const path of ["/lab/maison", "/lab/orbit", "/lab/finora"]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(false);
  }
});
