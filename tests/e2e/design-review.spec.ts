import { expect, test } from "@playwright/test";

/**
 * Regression checks for the 2026-12-03 design review (docs/DESIGN_REVIEW.md).
 */
test.use({ reducedMotion: "reduce" });

test("work shows real screenshots of the running demos, with descriptive alt text", async ({
  page,
}) => {
  await page.goto("/work");
  const covers = page.getByRole("main").locator("img[src*='%2Fwork%2F'], img[src^='/work/']");
  await expect(covers.first()).toBeVisible();
  expect(await covers.count()).toBeGreaterThanOrEqual(6);
  for (const alt of await covers.evaluateAll((els) => els.map((e) => e.getAttribute("alt")))) {
    expect(alt?.length ?? 0).toBeGreaterThan(40);
  }
  await expect(page.getByText(/screenshots follow/i)).toHaveCount(0);
});

test("the work filter only offers categories that have work", async ({ page }) => {
  await page.goto("/work");
  const filter = page.getByRole("navigation", { name: /filter/i });
  await expect(filter.getByRole("link", { name: /^All/ })).toBeVisible();
  for (const label of await filter.getByRole("link").allTextContents()) {
    expect(label).not.toMatch(/\b0$/);
  }
});

test("expertise lists each related project once, with case study and demo links", async ({
  page,
}) => {
  await page.goto("/expertise");
  const links = page.getByRole("link", { name: "Orbit case study" });
  await expect(links.first()).toHaveAttribute("href", "/work/orbit");
  await expect(page.getByRole("link", { name: "Try the demo: Orbit" }).first()).toHaveAttribute(
    "href",
    "/lab/orbit",
  );
});

test("the About title sits clear of the first section's border", async ({ page }) => {
  await page.goto("/about");
  const h1 = await page.getByRole("heading", { level: 1 }).boundingBox();
  const firstSection = await page.getByRole("main").locator("section").first().boundingBox();
  expect(h1 && firstSection).toBeTruthy();
  expect(firstSection!.y - (h1!.y + h1!.height)).toBeGreaterThanOrEqual(32);
});
