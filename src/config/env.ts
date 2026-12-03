import { z } from "zod";

/**
 * Public environment. Read by server code only (see resolvePublicEnv).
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

type Source = Partial<
  Record<
    | "NEXT_PUBLIC_SITE_URL"
    | "NEXT_PUBLIC_ALLOW_INDEXING"
    | "VERCEL_ENV"
    | "VERCEL_URL"
    | "VERCEL_PROJECT_PRODUCTION_URL",
    string
  >
>;

/**
 * Resolves the public configuration (pure, unit-tested).
 *
 * On Vercel (Phase 22), when NEXT_PUBLIC_SITE_URL isn't set, the site URL
 * falls back to the project's production domain on production deployments
 * and to the deployment's own URL on previews (Vercel system variables,
 * hostnames without a scheme), so canonical and share-card URLs are never
 * "localhost". An explicit NEXT_PUBLIC_SITE_URL always wins.
 *
 * Indexing requires NEXT_PUBLIC_ALLOW_INDEXING=true AND, on Vercel, the
 * production environment: a variable scoped to "all environments" by
 * mistake can't make preview deployments indexable.
 *
 * The Vercel variables are server-side only; this module is used only by
 * server code (metadata, sitemap, robots, structured data). Keep it that way.
 */
export function resolvePublicEnv(source: Source) {
  const vercelEnv = source.VERCEL_ENV || undefined;
  const vercelHost =
    vercelEnv === "production"
      ? source.VERCEL_PROJECT_PRODUCTION_URL || source.VERCEL_URL
      : source.VERCEL_URL;
  const parsed = publicSchema.safeParse({
    NEXT_PUBLIC_SITE_URL:
      source.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : undefined),
    NEXT_PUBLIC_ALLOW_INDEXING: source.NEXT_PUBLIC_ALLOW_INDEXING,
  });
  if (!parsed.success) {
    throw new Error(
      `Invalid public environment variables — see .env.example.\n${z.prettifyError(parsed.error)}`,
    );
  }
  return {
    siteUrl: parsed.data.NEXT_PUBLIC_SITE_URL,
    allowIndexing:
      parsed.data.NEXT_PUBLIC_ALLOW_INDEXING && (!vercelEnv || vercelEnv === "production"),
    vercelEnv,
  };
}

const resolved = resolvePublicEnv({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_ALLOW_INDEXING: process.env.NEXT_PUBLIC_ALLOW_INDEXING,
  VERCEL_ENV: process.env.VERCEL_ENV,
  VERCEL_URL: process.env.VERCEL_URL,
  VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
});

export const env = {
  siteUrl: resolved.siteUrl,
  allowIndexing: resolved.allowIndexing,
  isProduction: process.env.NODE_ENV === "production",
} as const;
