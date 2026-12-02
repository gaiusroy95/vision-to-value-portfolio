import "server-only";

import { z } from "zod";

/**
 * Server-only environment. Importing this from a Client Component fails the
 * build (`server-only`), so secrets can never reach the browser bundle.
 */
const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);

const serverSchema = z.object({
  CONTACT_EMAIL: z.preprocess(emptyToUndefined, z.email().optional()),
  ANTHROPIC_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  RESEND_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
});

const parsed = serverSchema.safeParse({
  CONTACT_EMAIL: process.env.CONTACT_EMAIL,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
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
} as const;

/** Feature availability derived from configuration — safe to pass to the client. */
export const serverFeatures = {
  labAi: Boolean(parsed.data.ANTHROPIC_API_KEY),
  contactDelivery: Boolean(parsed.data.RESEND_API_KEY && parsed.data.CONTACT_EMAIL),
} as const;
