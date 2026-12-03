import { describe, expect, it } from "vitest";

import {
  buildMailto,
  clean,
  type ContactData,
  htmlFor,
  LIMITS,
  MAILTO_MAX,
  plainTextFor,
  subjectFor,
  validateContact,
} from "@/features/contact/engine/contact";

const valid = {
  name: "Alex Example",
  email: "Alex@Company.io",
  company: "Company",
  type: "freelance",
  message: "We need an integration between our shop and our warehouse system.",
  timeline: "quarter",
};

describe("validateContact", () => {
  it("accepts a complete enquiry and normalises it", () => {
    const result = validateContact({ ...valid, name: "  Alex   Example ", company: "" });
    expect(result).toEqual({
      ok: true,
      data: {
        name: "Alex Example",
        email: "alex@company.io",
        company: null,
        type: "freelance",
        message: valid.message,
        timeline: "quarter",
      },
    });
  });

  it("makes company and timeline optional", () => {
    const result = validateContact({ ...valid, company: undefined, timeline: undefined });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toMatchObject({ company: null, timeline: null });
  });

  it("reports every invalid field with a helpful message", () => {
    const result = validateContact({
      name: "A",
      email: "not-an-email",
      type: "crypto",
      message: "hi",
      timeline: "tomorrow",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual([
        "email",
        "message",
        "name",
        "timeline",
        "type",
      ]);
      expect(result.errors.email).toMatch(/name@company\.com/);
    }
  });

  it("enforces lengths and a link limit", () => {
    const tooLong = validateContact({ ...valid, message: "x".repeat(LIMITS.message.max + 1) });
    expect(!tooLong.ok && tooLong.errors.message).toMatch(/under 4,000/);
    const links = validateContact({
      ...valid,
      message:
        "See https://a.example https://b.example https://c.example and www.d.example for details.",
    });
    expect(!links.ok && links.errors.message).toMatch(/at most 3 links/);
    const urlName = validateContact({ ...valid, name: "https://spam.example" });
    expect(!urlName.ok && urlName.errors.name).toBeDefined();
    const longCompany = validateContact({ ...valid, company: "c".repeat(121) });
    expect(!longCompany.ok && longCompany.errors.company).toBeDefined();
  });

  it("strips control characters and line breaks from single-line fields", () => {
    const result = validateContact({
      ...valid,
      name: "Alex\r\nBcc: victim@example.com",
      company: "Co\u0000mpany",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.name).not.toMatch(/[\r\n]/);
      expect(result.data.company).toBe("Co mpany");
    }
    expect(clean("line one\r\n\r\n\r\n\r\nline two", true)).toBe("line one\n\nline two");
    expect(clean(42)).toBe("");
  });

  it("is safe with unexpected input types", () => {
    const result = validateContact({
      name: 1 as unknown as string,
      email: {} as unknown as string,
    });
    expect(result.ok).toBe(false);
  });
});

describe("email content", () => {
  const data: ContactData = {
    name: "Alex <script>",
    email: "alex@company.io",
    company: "A & B",
    type: "startup",
    message: "Line one\n<b>bold</b>",
    timeline: null,
  };

  it("keeps the subject on one line and bounded", () => {
    expect(subjectFor({ ...data, name: "x\r\ny" })).not.toMatch(/[\r\n]/);
    expect(subjectFor({ ...data, name: "n".repeat(300) }).length).toBeLessThanOrEqual(150);
  });

  it("escapes every value in the HTML version and labels the opportunity", () => {
    const html = htmlFor(data);
    expect(html).toContain("Alex &lt;script&gt;");
    expect(html).toContain("A &amp; B");
    expect(html).toContain("&lt;b&gt;bold&lt;/b&gt;");
    expect(html).not.toContain("<script>");
    expect(plainTextFor(data)).toContain("Opportunity: Startup product development");
    expect(plainTextFor(data)).not.toContain("Timeline:");
  });

  it("builds a prefilled mailto link and shortens long messages", () => {
    const short = buildMailto("hello@portfolio.test", data);
    expect(short.truncated).toBe(false);
    expect(short.href).toMatch(/^mailto:hello@portfolio\.test\?subject=Portfolio%20enquiry/);
    expect(decodeURIComponent(short.href)).toContain("Line one");

    const long = buildMailto("hello@portfolio.test", { ...data, message: "word ".repeat(1500) });
    expect(long.truncated).toBe(true);
    expect(long.href.length).toBeLessThanOrEqual(MAILTO_MAX + 200);
    expect(decodeURIComponent(long.href)).toContain(
      "[Shortened: please paste the full message here.]",
    );
  });
});
