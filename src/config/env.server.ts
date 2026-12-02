import "server-only";

import { z } from "zod";

/**
 * Server-only environment. Importing this from a Client Component fails the
 * build (`server-only`), so secrets can never reach the browser bundle.
 */
const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);

const intInRange = (min: number, max: number, fallback: number) =>
  z.preprocess(emptyToUndefined, z.coerce.number().int().min(min).max(max).default(fallback));

const serverSchema = z.object({
  CONTACT_EMAIL: z.preprocess(emptyToUndefined, z.email().optional()),
  ANTHROPIC_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  RESEND_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),

  // Cortex live mode (Lab). Cost controls are bounded even if misconfigured.
  CORTEX_MODEL: z.preprocess(emptyToUndefined, z.string().min(1).default("claude-opus-5-5")),
  CORTEX_EFFORT: z.preprocess(emptyToUndefined, z.enum(["low", "medium", "high"]).default("low")),
  CORTEX_MAX_TOKENS: intInRange(256, 4096, 2048),
  CORTEX_RATE_LIMIT: intInRange(1, 60, 8),
  CORTEX_DAILY_LIMIT: intInRange(1, 5000, 200),
});

const parsed = serverSchema.safeParse({
  CONTACT_EMAIL: process.env.CONTACT_EMAIL,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  CORTEX_MODEL: process.env.CORTEX_MODEL,
  CORTEX_EFFORT: process.env.CORTEX_EFFORT,
  CORTEX_MAX_TOKENS: process.env.CORTEX_MAX_TOKENS,
  CORTEX_RATE_LIMIT: process.env.CORTEX_RATE_LIMIT,
  CORTEX_DAILY_LIMIT: process.env.CORTEX_DAILY_LIMIT,
});

if (!parsed.success) {
  throw new Error(
    `Invalid server environment variables — see .env.example.\n${z.prettifyError(parsed.error)}`,
  );
}

export const serverEnv = {
  contactEmail: parsed.data.CONTACT_EMAIL,
  anthropicApiKey: parsed.data.ANTHROPIC_API_KEY,
  resendApiKey: parsed.data.RESEND_API_KEY,
  cortex: {
    model: parsed.data.CORTEX_MODEL,
    effort: parsed.data.CORTEX_EFFORT,
    maxTokens: parsed.data.CORTEX_MAX_TOKENS,
    ratePerTenMinutes: parsed.data.CORTEX_RATE_LIMIT,
    dailyLimit: parsed.data.CORTEX_DAILY_LIMIT,
  },
} as const;

/** Feature availability derived from configuration — safe to pass to the client. */
export const serverFeatures = {
  labAi: Boolean(parsed.data.ANTHROPIC_API_KEY),
  contactDelivery: Boolean(parsed.data.RESEND_API_KEY && parsed.data.CONTACT_EMAIL),
} as const;
