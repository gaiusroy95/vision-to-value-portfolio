import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Vision-to-Value methodology (ADR 0012): homepage section, /approach,
 * the /process redirect, keyboard operation and accessibility.
 */
test.use({ reducedMotion: "reduce" });

async function expectNoAxeViolations(page: Page, label: string) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
    `axe violations: ${label}`,
  ).toEqual([]);
}

test("homepage section: five stages operable by keyboard, graphic follows the stage", async ({
  page,
}) => {
  await page.goto("/");
  const section = page.getByRole("region", { name: "From vision to value, in five stages." });
  const tabs = section.getByRole("tab");
  await expect(tabs).toHaveCount(5);
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
  const graphic = section.getByRole("img", { name: /Visualisation of the vision stage/ });
  await expect(graphic).toBeVisible();
  await expect(section.getByRole("tabpanel")).toContainText("A written problem statement");

  await tabs.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(
    section.getByRole("img", { name: /blueprint stage: The points snap to a grid/ }),
  ).toBeVisible();

  await page.keyboard.press("End");
  await expect(tabs.nth(4)).toHaveAttribute("aria-selected", "true");
  await expect(section.getByRole("img", { name: /value stage/ })).toBeVisible();
  await expect(section.getByRole("tabpanel")).toContainText(
    "Measured results, each with its source",
  );
  await page.keyboard.press("ArrowRight"); // wraps around
  await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");

  await section.getByRole("link", { name: "See the full approach" }).click();
  await expect(page).toHaveURL(/\/approach$/);
});

test("/process redirects to /approach", async ({ page }) => {
  const response = await page.goto("/process");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(/\/approach$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("From vision. To value.");
});

test("/approach: stage details link to real case-study evidence", async ({ page }) => {
  await page.goto("/approach");
  const stages = page.getByRole("region", { name: "The five stages" });
  await stages.getByRole("tab", { name: /Blueprint/ }).click();
  const panel = stages.getByRole("tabpanel");
  await expect(panel).toContainText("Decisions made here");
  await expect(panel).toContainText("Build or reuse each component?");
  const example = panel.getByRole("link", { name: "FlowPilot: measure before choosing" });
  await expect(example).toHaveAttribute("href", "/work/flowpilot#approach");

  await stages.getByRole("tab", { name: /Launch/ }).click();
  await expect(panel).toContainText("Before moving on");
  await panel.getByRole("link", { name: /Maison: found by automated checks/ }).click();
  await expect(page).toHaveURL(/\/work\/maison#build$/);
});

test("/approach: the challenge explorer maps a problem to capability, approach and examples", async ({
  page,
}) => {
  await page.goto("/approach");
  const explorer = page.getByRole("region", { name: "Start from your challenge" });
  await explorer.getByText("The store looks and behaves like every other theme.").click();
  const result = explorer.getByRole("region", { name: /Approach for: The store looks/ });
  await expect(result).toContainText("Grow my store");
  await expect(result.getByRole("link", { name: /Maison/ })).toHaveAttribute(
    "href",
    "/work/maison",
  );
  await expect(result).toContainText("These are demonstration projects");
  await expect(result.getByRole("link", { name: "Discuss this challenge" })).toHaveAttribute(
    "href",
    "/contact?intent=grow-my-store",
  );

  // Keyboard: radios move with the arrow keys within a group.
  await explorer.getByRole("radio", { name: /Knowledge is spread across documents/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(
    explorer.getByRole("region", { name: /Approach for: Teams answer the same questions/ }),
  ).toContainText("Make it intelligent");
  await expect(page.getByText(/\bROI\b|guarantee/i)).toHaveCount(0);
});

test("methodology pages have no automatic accessibility violations and no overflow", async ({
  page,
}) => {
  for (const path of ["/", "/approach"]) {
    await page.goto(path);
    await expectNoAxeViolations(page, path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(false);
  }
});
