import "server-only";

import { clientKey, createLimiter } from "@/features/cortex/server/rate-limit";

/**
 * Shared plumbing for the Lab demo API (ADR 0010): rate limiting, consistent
 * JSON errors, no caching, a request id and a Server-Timing header so the
 * client can separate server time from network time.
 */

export const MAX_BODY_BYTES = 8 * 1024;
export const RATE_PER_MINUTE = 120;

const limiter = createLimiter({
  windowMs: 60_000,
  maxPerWindow: RATE_PER_MINUTE,
  maxPerDay: 50_000,
});

export interface ErrorBody {
  error: { status: number; code: string; message: string; fields?: Record<string, string> };
}

export function respond(
  status: number,
  body: unknown,
  started: number,
  headers: Record<string, string> = {},
): Response {
  const duration = (performance.now() - started).toFixed(2);
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-request-id": crypto.randomUUID(),
      "server-timing": `app;dur=${duration};desc="Handler"`,
      ...headers,
    },
  });
}

export const fail = (
  status: number,
  code: string,
  message: string,
  started: number,
  extra: { fields?: Record<string, string>; headers?: Record<string, string> } = {},
) =>
  respond(
    status,
    {
      error: { status, code, message, ...(extra.fields ? { fields: extra.fields } : {}) },
    } satisfies ErrorBody,
    started,
    extra.headers,
  );

/** Returns a 429 Response when the client is over the limit, otherwise null. */
export function rateLimit(request: Request, started: number): Response | null {
  const decision = limiter.check(`lab-demo:${clientKey(request.headers)}`);
  if (decision.allowed) return null;
  return fail(
    429,
    "rate_limited",
    `Too many requests. Try again in ${decision.retryAfterSeconds} s.`,
    started,
    {
      headers: { "retry-after": String(decision.retryAfterSeconds) },
    },
  );
}

/** Zod issues → { field: message } for a 400 body. */
export function fieldErrors(issues: readonly { path: PropertyKey[]; message: string }[]) {
  const fields: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "body";
    fields[key] ??= issue.message;
  }
  return fields;
}
export const MAX_DELAY_MS = 2000;
