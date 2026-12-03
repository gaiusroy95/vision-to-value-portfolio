#!/usr/bin/env node
/**
 * Production build for the end-to-end tests (`npm run build:e2e`).
 *
 * Next.js loads `.env*` files into every build, and some feature flags (AI
 * availability, the contact address) are rendered into prerendered pages at
 * BUILD time. With real keys in a local `.env`, a plain `npm run build` would
 * produce pages that offer live AI while the e2e servers (which run with
 * empty keys) refuse it. This script builds with the same configuration the
 * e2e servers and CI use:
 *
 *  - provider keys explicitly EMPTY: Next never overrides a variable that is
 *    already set, even to "", so values in .env are ignored;
 *  - CONTACT_EMAIL = the public test address used by playwright.config.ts.
 *
 * It never reads or prints your .env. CI does the same through ci.yml.
 */
import { spawnSync } from "node:child_process";

const env = {
  ...process.env,
  ANTHROPIC_API_KEY: "",
  RESEND_API_KEY: "",
  CONTACT_FROM_EMAIL: "",
  CONTACT_EMAIL: "hello@portfolio.test",
  NEXT_PUBLIC_SITE_URL: "",
  NEXT_PUBLIC_ALLOW_INDEXING: "",
};

const result = spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "build"], {
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
