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
  // Sender for contact emails, on a domain verified with the provider, e.g.
  // "Portfolio <hello@yourdomain.com>". Required for delivery (ADR 0014).
  CONTACT_FROM_EMAIL: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .regex(
        /^(?:[^<>\r\n]{1,80} <)?[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}>?$/i,
        "Use name@domain or Name <name@domain>",
      )
      .optional(),
  ),
  CONTACT_RATE_LIMIT: intInRange(1, 20, 3),
  CONTACT_DAILY_LIMIT: intInRange(1, 1000, 50),

  // Cortex live mode (Lab). Cost controls are bounded even if misconfigured.
  CORTEX_MODEL: z.preprocess(emptyToUndefined, z.string().min(1).default("claude-opus-5-5")),
  CORTEX_EFFORT: z.preprocess(emptyToUndefined, z.enum(["low", "medium", "high"]).default("low")),
  CORTEX_MAX_TOKENS: intInRange(256, 4096, 2048),
  CORTEX_RATE_LIMIT: intInRange(1, 60, 8),
  CORTEX_DAILY_LIMIT: intInRange(1, 5000, 200),

  // Portfolio assistant AI mode (ADR 0011). Off unless a key is set; can be
  // switched off independently. Defaults favour a low-cost, fast model.
  ASSISTANT_AI: z.preprocess(emptyToUndefined, z.enum(["on", "off"]).default("on")),
  ASSISTANT_MODEL: z.preprocess(emptyToUndefined, z.string().min(1).default("claude-haiku-5-5")),
  ASSISTANT_EFFORT: z.preprocess(
    emptyToUndefined,
    z.enum(["low", "medium", "high"]).default("low"),
  ),
  ASSISTANT_MAX_TOKENS: intInRange(256, 2048, 1024),
  ASSISTANT_RATE_LIMIT: intInRange(1, 60, 8),
  ASSISTANT_DAILY_LIMIT: intInRange(1, 5000, 300),
});

const parsed = serverSchema.safeParse({
  CONTACT_EMAIL: process.env.CONTACT_EMAIL,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  CONTACT_FROM_EMAIL: process.env.CONTACT_FROM_EMAIL,
  CONTACT_RATE_LIMIT: process.env.CONTACT_RATE_LIMIT,
  CONTACT_DAILY_LIMIT: process.env.CONTACT_DAILY_LIMIT,
  CORTEX_MODEL: process.env.CORTEX_MODEL,
  CORTEX_EFFORT: process.env.CORTEX_EFFORT,
  CORTEX_MAX_TOKENS: process.env.CORTEX_MAX_TOKENS,
  CORTEX_RATE_LIMIT: process.env.CORTEX_RATE_LIMIT,
  CORTEX_DAILY_LIMIT: process.env.CORTEX_DAILY_LIMIT,
  ASSISTANT_AI: process.env.ASSISTANT_AI,
  ASSISTANT_MODEL: process.env.ASSISTANT_MODEL,
  ASSISTANT_EFFORT: process.env.ASSISTANT_EFFORT,
  ASSISTANT_MAX_TOKENS: process.env.ASSISTANT_MAX_TOKENS,
  ASSISTANT_RATE_LIMIT: process.env.ASSISTANT_RATE_LIMIT,
  ASSISTANT_DAILY_LIMIT: process.env.ASSISTANT_DAILY_LIMIT,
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
  contact: {
    from: parsed.data.CONTACT_FROM_EMAIL,
    ratePerTenMinutes: parsed.data.CONTACT_RATE_LIMIT,
    dailyLimit: parsed.data.CONTACT_DAILY_LIMIT,
  },
  cortex: {
    model: parsed.data.CORTEX_MODEL,
    effort: parsed.data.CORTEX_EFFORT,
    maxTokens: parsed.data.CORTEX_MAX_TOKENS,
    ratePerTenMinutes: parsed.data.CORTEX_RATE_LIMIT,
    dailyLimit: parsed.data.CORTEX_DAILY_LIMIT,
  },
  assistant: {
    model: parsed.data.ASSISTANT_MODEL,
    effort: parsed.data.ASSISTANT_EFFORT,
    maxTokens: parsed.data.ASSISTANT_MAX_TOKENS,
    ratePerTenMinutes: parsed.data.ASSISTANT_RATE_LIMIT,
    dailyLimit: parsed.data.ASSISTANT_DAILY_LIMIT,
  },
} as const;

/**
 * CONTACT_EMAIL appears in prerendered chrome (header menu, footer) and in
 * request-time pages (/contact). Both must see the same value, so it has to be
 * identical at build and at runtime. Warn once if a deployment changed it
 * without rebuilding. CONTACT_EMAIL_AT_BUILD is inlined by next.config.ts and
 * absent outside Next (tests).
 */
const atBuild = process.env.CONTACT_EMAIL_AT_BUILD;
if (
  atBuild !== undefined &&
  process.env.NEXT_PHASE !== "phase-production-build" &&
  (atBuild || undefined) !== parsed.data.CONTACT_EMAIL
) {
  console.warn(
    "[env] CONTACT_EMAIL differs from the value used at build time. Rebuild so prerendered pages and request-time pages show the same address.",
  );
}

/** Feature availability derived from configuration — safe to pass to the client. */
export const serverFeatures = {
  labAi: Boolean(parsed.data.ANTHROPIC_API_KEY),
  assistantAi: Boolean(parsed.data.ANTHROPIC_API_KEY) && parsed.data.ASSISTANT_AI === "on",
  contactDelivery: Boolean(
    parsed.data.RESEND_API_KEY && parsed.data.CONTACT_EMAIL && parsed.data.CONTACT_FROM_EMAIL,
  ),
} as const;
