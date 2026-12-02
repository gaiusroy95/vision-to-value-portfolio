import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * About (Phase 14) against a production build. With today's profile only the
 * identity and philosophy are confirmed, so every personal section must be
 * hidden; the page shows genuine content and links to evidence.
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

test("shows confirmed identity, philosophy and evidence, and hides unconfirmed sections", async ({
  page,
}) => {
  await page.goto("/about");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(
    "Software, AI & Digital Product Engineer",
  );
  await expect(main.getByText("Great ideas deserve great execution.")).toBeVisible();

  // Technical strengths link to working projects.
  const strengths = main.getByRole("region", { name: "Technical strengths" });
  await expect(strengths.getByRole("link", { name: "Cortex case study" })).toHaveAttribute(
    "href",
    "/work/cortex",
  );
  await expect(strengths.getByRole("link", { name: "Try it: Maison demo" })).toHaveAttribute(
    "href",
    "/lab/maison",
  );

  // Approach summary links to the full methodology.
  await expect(
    main
      .getByRole("region", { name: "How I approach problems" })
      .getByRole("link", { name: /full approach/ }),
  ).toHaveAttribute("href", "/approach");

  // Nothing unconfirmed: no timeline, education, facts, résumé, portrait or draft markers.
  for (const hidden of [
    "Experience",
    "Education",
    "Communication and collaboration",
    "What I'm looking for next",
    "Availability",
  ]) {
    await expect(main.getByRole("heading", { name: hidden, exact: true })).toHaveCount(0);
  }
  await expect(main.getByRole("link", { name: /résumé/i })).toHaveCount(0);
  await expect(main.getByRole("img")).toHaveCount(0);
  await expect(main.getByText(/draft/i)).toHaveCount(0);
  await expect(main.getByText(/years building software/)).toHaveCount(0);

  // Exactly the four sections with genuine content render.
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "Engineering philosophy",
    "Technical strengths",
    "How I approach problems",
    "Working principles",
  ]);
});

test("homepage introduction leads with the philosophy and links to About and the work", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const intro = page.getByRole("region", { name: "Great ideas deserve great execution." });
  await expect(intro).toContainText("I'm a Software, AI & Digital Product Engineer.");
  await expect(intro).toContainText(/\d+ working demonstrations/);
  await intro.getByRole("link", { name: /More about me/ }).click();
  await expect(page).toHaveURL(/\/about$/);
  // On phones the primary navigation lives in the menu dialog.
  if (!isMobile) {
    await expect(
      page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /About/ }),
    ).toHaveAttribute("aria-current", "page");
  }
});

test("About and the homepage have no automatic accessibility violations or overflow", async ({
  page,
}) => {
  for (const path of ["/about", "/"]) {
    await page.goto(path);
    await expectNoAxeViolations(page, path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(false);
  }
});
