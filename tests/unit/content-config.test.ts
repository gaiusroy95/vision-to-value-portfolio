import { afterEach, describe, expect, it, vi } from "vitest";

import { linkable, liveRoutes, primaryNav, routes, secondaryNav } from "@/config/navigation";
import { profile } from "@/content/profile";
import { resolveAvailability } from "@/lib/content/availability";
import { collectDrafts, draft, resolveField, verified, verifiedValue } from "@/lib/content/fields";
import { isValidDestination, resolveProfessionalLinks, toMailto } from "@/lib/content/links";

/**
 * Content configuration: the rules that keep unverified information off the
 * public site (CLAUDE.md rule 5) and keep navigation consistent.
 */

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("draft and verified fields", () => {
  it("shows verified values and hides empty ones", () => {
    expect(resolveField(verified("Value"))).toEqual({
      visible: true,
      value: "Value",
      isDraft: false,
    });
    for (const empty of [null, undefined, "", "   ", []]) {
      expect(resolveField(verified(empty)).visible, JSON.stringify(empty)).toBe(false);
    }
  });

  it("shows drafts outside production (marked) but never in production", async () => {
    expect(resolveField(draft("Maybe"))).toMatchObject({ visible: true, isDraft: true });

    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    const prod = await import("@/lib/content/fields");
    expect(prod.resolveField(prod.draft("Maybe")).visible).toBe(false);
    expect(prod.resolveField(prod.verified("Yes")).visible).toBe(true);
  });

  it("verifiedValue never returns a draft, in any environment", () => {
    expect(verifiedValue(draft("Maybe"))).toBeUndefined();
    expect(verifiedValue(verified("Yes"))).toBe("Yes");
    expect(verifiedValue(verified(""))).toBeUndefined();
  });

  it("lists every draft in the profile so nothing unverified goes unnoticed", () => {
    const drafts = collectDrafts({ a: draft(1, "note"), b: { c: verified(2), d: draft(3) } });
    expect(drafts).toEqual(["a — note", "b.d"]);
    // The real profile still has drafts (owner input pending); the report finds them.
    expect(collectDrafts(profile).length).toBeGreaterThan(0);
  });
});

describe("professional links", () => {
  it("accepts only real https destinations", () => {
    expect(isValidDestination("https://github.com/someone")).toBe(true);
    for (const bad of [
      "http://github.com/someone",
      "https://example.com/profile",
      "https://www.example.org/x",
      "https://localhost/x",
      "https://github.com/your-username",
      "https://linkedin.com/in/<handle>",
      "javascript:alert(1)",
      "//github.com/x",
      "not a url",
      "https://intranet/x",
    ]) {
      expect(isValidDestination(bad), bad).toBe(false);
    }
  });

  it("drops invalid, unlabeled and duplicate links", () => {
    const links = resolveProfessionalLinks([
      verified({ platform: "github", label: "GitHub", href: "https://github.com/a" }),
      verified({ platform: "github", label: "GitHub again", href: "https://GitHub.com/a/" }),
      verified({ platform: "linkedin", label: " ", href: "https://linkedin.com/in/a" }),
      verified({ platform: "other", label: "Placeholder", href: "https://example.com" }),
    ]);
    expect(links.map((l) => l.href)).toEqual(["https://github.com/a"]);
  });

  it("builds mailto links only for plausible addresses", () => {
    expect(toMailto("hello@portfolio.test")).toBe("mailto:hello@portfolio.test");
    expect(toMailto(undefined)).toBeUndefined();
    expect(toMailto("not-an-email")).toBeUndefined();
    expect(toMailto("a@b")).toBeUndefined();
  });
});

describe("availability", () => {
  it("renders nothing when unset", () => {
    expect(resolveAvailability(verified(null))).toBeNull();
  });

  it("formats a verified status with its date", () => {
    const resolved = resolveAvailability(
      verified({ status: "open", asOf: "2026-12-01", note: "Remote" }),
    );
    expect(resolved).toMatchObject({
      status: "open",
      asOf: "Dec 2026",
      note: "Remote",
      isDraft: false,
    });
  });

  it("ignores an invalid date instead of printing it", () => {
    const resolved = resolveAvailability(verified({ status: "open", asOf: "someday" }));
    expect(resolved?.asOf).toBeUndefined();
  });
});

describe("navigation", () => {
  const all = [...primaryNav, ...secondaryNav];

  it("has unique routes and labels", () => {
    expect(new Set(all.map((i) => i.href)).size).toBe(all.length);
    expect(new Set(all.map((i) => i.label)).size).toBe(all.length);
  });

  it("never links planned routes and indexes only live ones", () => {
    const planned = all.filter((i) => i.status === "planned").map((i) => i.href);
    expect(linkable(all).some((i) => planned.includes(i.href))).toBe(false);
    for (const path of liveRoutes) {
      expect(all.find((i) => i.href === path)?.status).toBe("live");
    }
  });

  it("keeps the completed core pages live", () => {
    for (const path of [
      routes.home,
      routes.work,
      routes.expertise,
      routes.lab,
      routes.about,
      routes.contact,
    ]) {
      expect(liveRoutes, path).toContain(path);
    }
  });
});
