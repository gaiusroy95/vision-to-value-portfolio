/**
 * In-memory abuse and cost protection for the live endpoint.
 *
 * - Sliding window per client key (default 8 requests / 10 minutes).
 * - Global daily budget across all clients (default 200 requests / UTC day).
 *
 * Limitation (documented): state lives in one server instance's memory. On
 * a multi-instance or serverless deployment, swap this for a shared store
 * (e.g. Redis) behind the same interface. The daily cap still bounds cost
 * per instance; the provider spending limit remains the hard ceiling.
 */
export interface LimiterOptions {
  windowMs: number;
  maxPerWindow: number;
  maxPerDay: number;
  now?: () => number;
}

export type LimitDecision =
  | { allowed: true }
  | { allowed: false; reason: "rate_limited" | "daily_limit"; retryAfterSeconds: number };

export function createLimiter({
  windowMs,
  maxPerWindow,
  maxPerDay,
  now = Date.now,
}: LimiterOptions) {
  const hits = new Map<string, number[]>();
  let day = "";
  let dayCount = 0;

  return {
    check(key: string): LimitDecision {
      const t = now();
      const today = new Date(t).toISOString().slice(0, 10);
      if (today !== day) {
        day = today;
        dayCount = 0;
      }
      if (dayCount >= maxPerDay) {
        const midnight = Date.parse(`${today}T00:00:00Z`) + 86_400_000;
        return {
          allowed: false,
          reason: "daily_limit",
          retryAfterSeconds: Math.ceil((midnight - t) / 1000),
        };
      }

      const recent = (hits.get(key) ?? []).filter((at) => t - at < windowMs);
      if (recent.length >= maxPerWindow) {
        hits.set(key, recent);
        const oldest = recent[0] ?? t;
        return {
          allowed: false,
          reason: "rate_limited",
          retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - t) / 1000)),
        };
      }

      recent.push(t);
      hits.set(key, recent);
      dayCount += 1;
      // Bound memory: forget idle keys occasionally.
      if (hits.size > 5000) {
        for (const [k, list] of hits) if (!list.some((at) => t - at < windowMs)) hits.delete(k);
      }
      return { allowed: true };
    },
  };
}

/** First address in X-Forwarded-For, else a shared bucket. */
export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || "anonymous";
}
