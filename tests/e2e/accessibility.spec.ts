import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Phase 17: site-wide accessibility, keyboard, responsive and motion checks
 * against the production build. Per-feature states (forms, dialogs, demos)
 * are covered in their own specs; this file covers what every page shares.
 */

const ROUTES = [
  "/",
  "/work",
  "/work/category/ai",
  "/work/cortex",
  "/work/flowpilot",
  "/work/maison",
  "/work/orbit",
  "/work/finora",
  "/work/pulse",
  "/expertise",
  "/approach",
  "/about",
  "/contact",
  "/lab",
  "/lab/cortex",
  "/lab/flowpilot",
  "/lab/maison",
  "/lab/orbit",
  "/lab/finora",
  "/lab/pulse",
  "/lab/api-explorer",
  "/lab/event-stream",
  "/lab/procedural-geometry",
];

async function axeViolations(page: Page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
  );
}

test.describe("every route", () => {
  test.use({ reducedMotion: "reduce" });

  for (const route of ROUTES) {
    test(`${route}: axe-clean, one h1, no skipped heading levels, no overflow`, async ({
      page,
    }) => {
      await page.goto(route);
      // Scan the settled page: some demos measure on load (Pulse pings the
      // server), and a control changing state mid-scan produced a transient
      // contrast reading under load (reproduced 3/80 runs; QA Phase 19).
      await page.waitForLoadState("networkidle");
      expect(await axeViolations(page)).toEqual([]);

      const levels = await page
        .locator("main")
        .locator("h1, h2, h3, h4, h5, h6")
        .evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
      expect(levels.filter((l) => l === 1)).toHaveLength(1);
      expect(levels[0]).toBe(1);
      for (let i = 1; i < levels.length; i++) {
        expect(levels[i]! - levels[i - 1]!, `heading jump at #${i}`).toBeLessThanOrEqual(1);
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("smallest supported width (320px)", () => {
  test.use({ viewport: { width: 320, height: 640 }, reducedMotion: "reduce" });

  for (const route of ["/", "/work/cortex", "/contact", "/lab/orbit", "/lab/flowpilot"]) {
    test(`${route} fits without horizontal scrolling`, async ({ page }) => {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      // The wordmark is visually hidden here, but the home link keeps its name.
      await expect(
        page.getByRole("banner").getByRole("link", { name: "From Vision to Value" }),
      ).toBeVisible();
    });
  }
});

test.describe("keyboard", () => {
  test.use({ reducedMotion: "reduce" });

  test("the skip link is the first stop and moves focus into the main content", async ({
    page,
  }) => {
    await page.goto("/about");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    const inMain = await page.evaluate(
      () => !!document.activeElement?.closest("main") && document.activeElement !== document.body,
    );
    expect(inMain).toBe(true);
  });

  test("the tucked header slides back when keyboard focus enters it", async ({ page }) => {
    await page.goto("/expertise");
    await page.mouse.wheel(0, 2400);
    const header = page.getByRole("banner");
    await expect(header).toHaveAttribute("data-hidden", "true");
    await header.getByRole("link").first().focus();
    await expect(header.getByRole("link").first()).toBeInViewport();
  });

  test("every focus stop shows a visible indicator", async ({ page }) => {
    await page.goto("/contact");
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      const visible = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return true;
        const has = (node: Element | null) => {
          if (!node) return false;
          const cs = getComputedStyle(node);
          return cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
        };
        // Visually hidden radios draw the ring on their row (:has(:focus-visible)).
        return has(el) || has(el.parentElement) || has(el.closest("label"));
      });
      expect(visible, `focus stop ${i + 1}`).toBe(true);
    }
  });
});

test.describe("mobile menu", () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });

  test("opens as a modal, starts on Close, closes with Escape and returns focus", async ({
    page,
  }) => {
    await page.goto("/work");
    const trigger = page.getByRole("button", { name: "Menu" });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(dialog.getByRole("button", { name: /Close/ })).toBeFocused();
    expect(await axeViolations(page)).toEqual([]);

    // Focus stays inside the modal while tabbing.
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(
        () =>
          !!document.activeElement?.closest("dialog[open]") ||
          document.activeElement === document.body,
      );
      expect(inside).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("motion", () => {
  test("reduced motion: nothing animates and all content is visible", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const running = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.playState === "running")
        .map((a) => {
          const t = a.effect?.getTiming();
          return Number(t?.duration ?? 0);
        })
        .filter((d) => d > 1),
    );
    expect(running).toEqual([]);
    // No canvas under reduced motion: the static artwork is shown.
    await expect(page.locator("canvas")).toHaveCount(0);
  });

  test("client navigation settles in quickly and never leaves content hidden", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    // An in-page link (the header's Work link is hidden on phones).
    await page.getByRole("main").getByRole("link", { name: "Explore my work" }).click();
    await expect(page).toHaveURL(/\/work$/);
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    // The page-enter animation lasts 320ms; afterwards content is fully opaque.
    await page.waitForTimeout(600);
    const opacity = await page.evaluate(() => {
      let el: Element | null = document.querySelector("main h1");
      let min = 1;
      while (el) {
        min = Math.min(min, Number(getComputedStyle(el).opacity));
        el = el.parentElement;
      }
      return min;
    });
    expect(opacity).toBe(1);
  });

  test("print shows every section heading at full opacity", async ({ page }) => {
    await page.emulateMedia({ media: "print", reducedMotion: "no-preference" });
    await page.goto("/");
    const hidden = await page
      .locator(".reveal")
      .evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) < 1).length);
    expect(hidden).toBe(0);
  });
});
