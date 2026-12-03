import { expect, type Page, test } from "@playwright/test";

/**
 * Phase 19: site-level user journeys against the production build.
 * Homepage, navigation (desktop and mobile), gallery filtering, case-study
 * navigation and invalid routes. Feature demos have their own specs.
 */
test.use({ reducedMotion: "reduce" });

const consoleErrors = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
};

test.describe("homepage", () => {
  test("loads with its sections, calls to action and no errors", async ({ page }) => {
    const errors = consoleErrors(page);
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/From Vision to Value/);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toContainText("From vision.");
    await expect(main.getByRole("link", { name: "Explore my work" })).toHaveAttribute(
      "href",
      "/work",
    );
    for (const section of ["Ideas, resolved.", "Have a vision? Let's turn it into value."]) {
      await expect(main.getByRole("heading", { name: section })).toBeAttached();
    }
    // Selected work shows real screenshots, each linking to a case study.
    const cards = main.getByRole("link", { name: /Cortex|FlowPilot|Maison/ });
    expect(await cards.count()).toBeGreaterThanOrEqual(3);
    expect(errors).toEqual([]);
  });
});

test.describe("desktop navigation", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("moves between every primary page and marks the current one", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("banner").getByRole("navigation", { name: "Primary" });
    for (const [label, path, h1] of [
      ["Work", "/work", "Ideas, resolved."],
      ["Expertise", "/expertise", "What I build."],
      ["Lab", "/lab", "Working exhibits."],
      ["About", "/about", "Software, AI & Digital Product Engineer"],
      ["Contact", "/contact", "Have a vision? Let's turn it into value."],
    ] as const) {
      await nav.getByRole("link", { name: new RegExp(label) }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
      await expect(nav.getByRole("link", { name: new RegExp(label) })).toHaveAttribute(
        "aria-current",
        "page",
      );
    }
    // The brand link returns home.
    await page.getByRole("banner").getByRole("link", { name: "From Vision to Value" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("mobile navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens the menu, navigates, and closes it on arrival", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    const menu = page.getByRole("dialog", { name: "Site menu" });
    await menu.getByRole("link", { name: /Lab/ }).click();
    await expect(page).toHaveURL(/\/lab$/);
    await expect(menu).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Working exhibits.");
  });
});

test.describe("gallery filtering", () => {
  test("filters by category, marks the active filter and shows only matching work", async ({
    page,
  }) => {
    await page.goto("/work");
    const filter = page.getByRole("navigation", { name: "Filter by category" });
    await expect(filter.getByRole("link", { name: /^All/ })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await filter.getByRole("link", { name: /^E-commerce/ }).click();
    await expect(page).toHaveURL(/\/work\/category\/ecommerce$/);
    await expect(filter.getByRole("link", { name: /^E-commerce/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: /Maison/ }).first()).toBeVisible();
    await expect(main.getByRole("link", { name: /^Cortex/ })).toHaveCount(0);

    await filter.getByRole("link", { name: /^All/ }).click();
    await expect(page).toHaveURL(/\/work$/);
    await expect(main.getByRole("link", { name: /Cortex/ }).first()).toBeVisible();
  });

  test("an unknown category is a 404, not an empty gallery", async ({ page }) => {
    const response = await page.goto("/work/category/not-a-category");
    expect(response?.status()).toBe(404);
  });
});

test.describe("case study navigation", () => {
  test("opens a case study from the gallery and steps to the next and previous project", async ({
    page,
  }) => {
    await page.goto("/work");
    await page
      .getByRole("main")
      .getByRole("link", { name: /Cortex/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/work\/cortex$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cortex");

    const projectNav = page.getByRole("navigation", { name: "Project navigation" });
    await projectNav.getByRole("link", { name: /Next project/ }).click();
    await expect(page).toHaveURL(/\/work\/flowpilot$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("FlowPilot");

    await projectNav.getByRole("link", { name: /Previous project/ }).click();
    await expect(page).toHaveURL(/\/work\/cortex$/);

    // Back to the index, and on to the running demo.
    await page
      .getByRole("link", { name: /All work/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/work$/);
  });

  test("links each case study to its live demo", async ({ page }) => {
    await page.goto("/work/orbit");
    await page
      .getByRole("link", { name: /Open the interactive demo/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/lab\/orbit$/);
  });
});

test.describe("invalid routes", () => {
  for (const path of [
    "/does-not-exist",
    "/work/not-a-project",
    "/work/colophon", // in progress: not published
    "/lab/not-an-exhibit",
    "/dev/design-system", // development only
  ]) {
    test(`${path} returns a real 404 page with a way home`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Still in low resolution.");
      // Next adds its own "noindex" to 404s next to the page's; every robots
      // directive present must forbid indexing.
      const robots = await page
        .locator('meta[name="robots"]')
        .evaluateAll((metas) => metas.map((m) => m.getAttribute("content") ?? ""));
      expect(robots.length).toBeGreaterThan(0);
      for (const content of robots) expect(content).toMatch(/noindex/);
      await page.getByRole("link", { name: "Return to the homepage" }).click();
      await expect(page).toHaveURL(/\/$/);
    });
  }

  test("the old /process URL redirects permanently to /approach", async ({ request }) => {
    const response = await request.get("/process", { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe("/approach");
  });
});
