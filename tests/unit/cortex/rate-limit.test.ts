import { describe, expect, it } from "vitest";

import { clientKey, createLimiter } from "@/features/cortex/server/rate-limit";

describe("createLimiter", () => {
  it("allows up to the window limit, then blocks with a retry time", () => {
    let now = Date.parse("2026-12-02T12:00:00Z");
    const limiter = createLimiter({
      windowMs: 60_000,
      maxPerWindow: 2,
      maxPerDay: 100,
      now: () => now,
    });
    expect(limiter.check("a")).toEqual({ allowed: true });
    expect(limiter.check("a")).toEqual({ allowed: true });
    const blocked = limiter.check("a");
    expect(blocked).toMatchObject({ allowed: false, reason: "rate_limited" });
    if (!blocked.allowed) expect(blocked.retryAfterSeconds).toBe(60);

    now += 60_001; // window slides
    expect(limiter.check("a")).toEqual({ allowed: true });
  });

  it("tracks clients independently", () => {
    const limiter = createLimiter({ windowMs: 60_000, maxPerWindow: 1, maxPerDay: 100 });
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("b").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(false);
  });

  it("enforces a global daily cap that resets at UTC midnight", () => {
    let now = Date.parse("2026-12-02T23:59:00Z");
    const limiter = createLimiter({
      windowMs: 1000,
      maxPerWindow: 100,
      maxPerDay: 2,
      now: () => now,
    });
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("b").allowed).toBe(true);
    const capped = limiter.check("c");
    expect(capped).toMatchObject({ allowed: false, reason: "daily_limit" });
    if (!capped.allowed) expect(capped.retryAfterSeconds).toBe(60);
    now = Date.parse("2026-12-03T00:00:01Z");
    expect(limiter.check("c").allowed).toBe(true);
  });
});

describe("clientKey", () => {
  it("uses the first forwarded address", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "203.0.113.1, 10.0.0.1" }))).toBe(
      "203.0.113.1",
    );
  });
  it("falls back to a shared bucket", () => {
    expect(clientKey(new Headers())).toBe("anonymous");
  });
});
