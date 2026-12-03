import type { NextConfig } from "next";

/**
 * Security headers (Phase 19, docs/QA_REPORT.md). The CSP allows only this
 * origin for every resource type. `script-src` needs 'unsafe-inline' because
 * statically prerendered pages (cacheComponents) can't carry per-request
 * nonces for Next's inline bootstrap scripts; everything external is still
 * blocked. Development needs 'unsafe-eval' (React refresh), so the CSP is
 * production-only.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }]
    : []),
];

const nextConfig: NextConfig = {
  // Don't advertise the framework and version.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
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
