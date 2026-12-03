import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Build-time snapshot of CONTACT_EMAIL (server code only), used to warn when
  // the runtime value differs: prerendered header/footer would then disagree
  // with request-time pages and React would report a hydration mismatch.
  env: { CONTACT_EMAIL_AT_BUILD: process.env.CONTACT_EMAIL ?? "" },
  partialPrefetching: true,
  // The methodology lives at /approach (SITE_ARCHITECTURE §2.6); /process is an alias (ADR 0012).
  async redirects() {
    return [{ source: "/process", destination: "/approach", permanent: true }];
  },
  experimental: {
    // Phase 18: the single Tailwind stylesheet (~13 KB compressed) arrives with
    // the HTML instead of as a render-blocking request (Lighthouse estimated
    // ~300 ms on mobile). Most visitors arrive once from a shared link, so
    // losing a separately cached stylesheet costs little.
    inlineCss: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
