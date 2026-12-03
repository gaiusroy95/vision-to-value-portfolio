import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type Route, test } from "@playwright/test";

/**
 * Contact (Phase 15, ADR 0014) against a production build.
 * - Port 3210 runs with (fake) delivery credentials → deliver mode. Every test
 *   mocks /api/contact, so nothing reaches the email provider.
 * - Port 3211 runs without credentials → mailto mode.
 * Success is only ever shown when the API answers { ok: true }.
 */
test.use({ reducedMotion: "reduce" });

const MAILTO_BASE = "http://localhost:3211";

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

async function fillValid(page: Page) {
  const form = page.getByRole("form", { name: "Contact form" });
  await form.getByText("Freelance projects", { exact: true }).click();
  await form.getByLabel("Your name").fill("Alex Example");
  await form.getByLabel("Email").fill("alex@company.io");
  await form.getByLabel("Company (optional)").fill("Company");
  await form
    .getByLabel("Tell me about the project or role")
    .fill("We need an integration between our shop and our warehouse system.");
  await form.getByLabel("Timeline (optional)").selectOption("quarter");
  return form;
}

async function openContact(page: Page, path = "/contact") {
  await page.goto(path);
  await expect(page.getByRole("form", { name: "Contact form" })).toBeVisible();
  // The form must be hydrated before interacting with it.
  await page.waitForFunction(() => {
    const el = document.querySelector("form[aria-label='Contact form']");
    return !!el && Object.keys(el).some((k) => k.startsWith("__react"));
  });
}

test("shows the primary message, the opportunity types and no fake status", async ({ page }) => {
  await openContact(page);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(
    "Have a vision? Let's turn it into value.",
  );
  for (const label of [
    "Full-time remote opportunities",
    "Long-term technical collaboration",
    "Freelance projects",
    "Startup product development",
    "AI and business automation",
  ]) {
    await expect(main.getByRole("radio", { name: new RegExp(label) })).toBeAttached();
  }
  await expect(main.locator("[data-contact-mode]")).toHaveAttribute("data-contact-mode", "deliver");
  await expect(main.getByText("Message sent.")).toHaveCount(0);
  // The footer doesn't repeat the closing call to action on this page.
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "Start a project" }),
  ).toHaveCount(0);
  await expectNoAxeViolations(page, "contact idle");
});

test("validates on the client, lists errors and never calls the API", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/contact", (route) => {
    calls += 1;
    return route.fulfill({ json: { ok: true } });
  });
  await openContact(page);
  const form = page.getByRole("form", { name: "Contact form" });
  await form.getByLabel("Email").fill("not-an-email");
  await form.getByRole("button", { name: "Send message" }).click();

  const summary = form.getByRole("alert").filter({ hasText: "Please check" });
  await expect(summary).toBeVisible();
  await expect(summary).toBeFocused();
  await expect(form.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expect(form.getByLabel("Your name")).toHaveAttribute("aria-invalid", "true");
  await expectNoAxeViolations(page, "contact errors");

  // Following an error link moves focus to the field.
  await summary.getByRole("link").first().click();
  await expect(form.getByLabel("Your name")).toBeFocused();
  expect(calls).toBe(0);
  await expect(page.getByText("Message sent.")).toHaveCount(0);
});

test("preselects the opportunity type from the URL", async ({ page }) => {
  await openContact(page, "/contact?type=ai-automation");
  await expect(page.getByRole("radio", { name: /AI and business automation/ })).toBeChecked();
  await openContact(page, "/contact?intent=build-my-product");
  await expect(page.getByRole("radio", { name: /Startup product development/ })).toBeChecked();
});

test("reports success only when the server confirms delivery", async ({ page }) => {
  let payload: Record<string, unknown> = {};
  await page.route("**/api/contact", async (route: Route) => {
    payload = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await openContact(page);
  const form = await fillValid(page);
  await form.getByRole("button", { name: "Send message" }).click();

  const result = page.getByRole("status").filter({ hasText: "Message sent." });
  await expect(result).toBeVisible();
  await expect(result).toContainText("alex@company.io");
  expect(payload).toMatchObject({
    name: "Alex Example",
    email: "alex@company.io",
    type: "freelance",
    timeline: "quarter",
    website: "",
  });
  expect(typeof payload.startedAt).toBe("number");
  await expectNoAxeViolations(page, "contact sent");
});

test("shows a failure (never success) when delivery fails, and keeps the message", async ({
  page,
}) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({
      status: 502,
      json: { ok: false, code: "delivery_failed", message: "The email service didn't accept it." },
    }),
  );
  await openContact(page);
  const form = await fillValid(page);
  await form.getByRole("button", { name: "Send message" }).click();

  const alert = page.getByRole("alert").filter({ hasText: "Your message wasn't sent." });
  await expect(alert).toBeVisible();
  await expect(alert).toContainText("The email service didn't accept it.");
  await expect(
    alert.getByRole("link", { name: /Email hello@portfolio\.test instead/ }),
  ).toHaveAttribute("href", /^mailto:hello@portfolio\.test\?subject=/);
  await expect(page.getByText("Message sent.")).toHaveCount(0);
  await expect(form.getByLabel("Your name")).toHaveValue("Alex Example");
  await expectNoAxeViolations(page, "contact failed");
});

test("shows server field errors and network failures honestly", async ({ page }) => {
  let mode: "fields" | "abort" = "fields";
  await page.route("**/api/contact", (route) =>
    mode === "abort"
      ? route.abort("failed")
      : route.fulfill({
          status: 400,
          json: {
            ok: false,
            code: "validation_failed",
            fields: { email: "Please enter an email address like name@company.com." },
          },
        }),
  );
  await openContact(page);
  const form = await fillValid(page);
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(form.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");

  mode = "abort";
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "wasn't sent" })).toBeVisible();
  await expect(page.getByText("Message sent.")).toHaveCount(0);
});

test.describe("without delivery credentials", () => {
  test.use({ baseURL: MAILTO_BASE });

  test("prepares an email for the visitor's own app and says nothing was sent", async ({
    page,
  }) => {
    let calls = 0;
    await page.route("**/api/contact", (route) => {
      calls += 1;
      return route.abort();
    });
    await openContact(page);
    await expect(page.locator("[data-contact-mode]")).toHaveAttribute(
      "data-contact-mode",
      "mailto",
    );
    const form = await fillValid(page);
    await form.getByRole("button", { name: "Prepare email" }).click();

    const result = page.getByRole("status").filter({ hasText: "Your message is ready to send." });
    await expect(result).toBeVisible();
    await expect(result).toContainText("nothing has been sent yet");
    await expect(result.getByRole("link", { name: "Open in your email app" })).toHaveAttribute(
      "href",
      /^mailto:hello@portfolio\.test\?subject=Portfolio%20enquiry/,
    );
    await expect(page.getByText("Message sent.")).toHaveCount(0);
    expect(calls).toBe(0);
    await expectNoAxeViolations(page, "contact mailto");

    await result.getByRole("button", { name: "Edit message" }).click();
    await expect(form.getByLabel("Your name")).toHaveValue("Alex Example");
  });
});

test("homepage ends with the contact section and links each opportunity", async ({ page }) => {
  await page.goto("/");
  const section = page.getByRole("region", { name: "Have a vision? Let's turn it into value." });
  await expect(section).toBeVisible();
  await expect(section.getByRole("link", { name: /Freelance projects/ })).toHaveAttribute(
    "href",
    "/contact?type=freelance",
  );
  await expect(section.getByRole("link", { name: "Start a conversation" })).toHaveAttribute(
    "href",
    "/contact",
  );
  // One closing call to action: the footer statement is hidden on the homepage.
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "Start a project" }),
  ).toHaveCount(0);

  await section.getByRole("link", { name: /Startup product development/ }).click();
  await expect(page).toHaveURL(/\/contact\?type=startup$/);
  await expect(page.getByRole("radio", { name: /Startup product development/ })).toBeChecked();
});

test("footer keeps its closing statement on other pages", async ({ page }) => {
  await page.goto("/about");
  await expect(
    page.getByRole("contentinfo").getByRole("link", { name: "Start a project" }),
  ).toBeVisible();
});
