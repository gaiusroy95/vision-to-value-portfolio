import { z } from "zod";

/**
 * Public environment — safe to import from any module (server or client).
 *
 * `NEXT_PUBLIC_*` values are inlined at BUILD time, so each one must be read
 * with a static `process.env.NAME` expression (no dynamic lookups).
 * Server-only secrets live in `env.server.ts`.
 */
const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);

const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.preprocess(
    emptyToUndefined,
    z
      .url({ protocol: /^https?$/ })
      .default("http://localhost:3000")
      .transform((url) => url.replace(/\/+$/, "")),
  ),
  NEXT_PUBLIC_ALLOW_INDEXING: z.preprocess(
    emptyToUndefined,
    z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
  ),
});

const parsed = publicSchema.safeParse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_ALLOW_INDEXING: process.env.NEXT_PUBLIC_ALLOW_INDEXING,
});

if (!parsed.success) {
  throw new Error(
    `Invalid public environment variables — see .env.example.\n${z.prettifyError(parsed.error)}`,
  );
}

export const env = {
  siteUrl: parsed.data.NEXT_PUBLIC_SITE_URL,
  allowIndexing: parsed.data.NEXT_PUBLIC_ALLOW_INDEXING,
  isProduction: process.env.NODE_ENV === "production",
} as const;
