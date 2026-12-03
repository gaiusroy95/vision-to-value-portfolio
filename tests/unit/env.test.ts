import { describe, expect, it } from "vitest";

import { resolvePublicEnv } from "@/config/env";

/** Public configuration, including the Vercel fallbacks (Phase 22). */
describe("resolvePublicEnv", () => {
  it("defaults to a local, non-indexable site", () => {
    expect(resolvePublicEnv({})).toMatchObject({
      siteUrl: "http://localhost:3000",
      allowIndexing: false,
    });
  });

  it("uses an explicit site URL everywhere and strips trailing slashes", () => {
    const env = resolvePublicEnv({
      NEXT_PUBLIC_SITE_URL: "https://portfolio.test/",
      VERCEL_ENV: "preview",
      VERCEL_URL: "x-preview.vercel.app",
    });
    expect(env.siteUrl).toBe("https://portfolio.test");
  });

  it("falls back to the production domain on Vercel production", () => {
    const env = resolvePublicEnv({
      VERCEL_ENV: "production",
      VERCEL_URL: "portfolio-abc123.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "portfolio.test",
    });
    expect(env.siteUrl).toBe("https://portfolio.test");
  });

  it("falls back to the deployment URL on previews", () => {
    const env = resolvePublicEnv({
      VERCEL_ENV: "preview",
      VERCEL_URL: "portfolio-git-feature.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "portfolio.test",
    });
    expect(env.siteUrl).toBe("https://portfolio-git-feature.vercel.app");
  });

  it("indexes only production, even if the flag is set for every environment", () => {
    expect(resolvePublicEnv({ NEXT_PUBLIC_ALLOW_INDEXING: "true" }).allowIndexing).toBe(true);
    expect(
      resolvePublicEnv({ NEXT_PUBLIC_ALLOW_INDEXING: "true", VERCEL_ENV: "production" })
        .allowIndexing,
    ).toBe(true);
    for (const vercelEnv of ["preview", "development"]) {
      expect(
        resolvePublicEnv({ NEXT_PUBLIC_ALLOW_INDEXING: "true", VERCEL_ENV: vercelEnv })
          .allowIndexing,
        vercelEnv,
      ).toBe(false);
    }
    expect(
      resolvePublicEnv({ NEXT_PUBLIC_ALLOW_INDEXING: "false", VERCEL_ENV: "production" })
        .allowIndexing,
    ).toBe(false);
  });

  it("fails loudly on an invalid URL or flag", () => {
    expect(() => resolvePublicEnv({ NEXT_PUBLIC_SITE_URL: "portfolio.test" })).toThrow(
      /Invalid public environment variables/,
    );
    expect(() => resolvePublicEnv({ NEXT_PUBLIC_ALLOW_INDEXING: "yes" })).toThrow();
  });
});
