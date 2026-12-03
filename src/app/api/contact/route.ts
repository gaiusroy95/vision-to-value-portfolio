import { serverEnv, serverFeatures } from "@/config/env.server";
import { LIMITS, validateContact } from "@/features/contact/engine/contact";
import { deliver } from "@/features/contact/server/deliver";
import { clientKey, createLimiter } from "@/features/cortex/server/rate-limit";

/**
 * POST /api/contact (ADR 0014).
 *
 * Order (cheapest first): delivery configured → same origin → body size →
 * JSON → honeypot → time trap → validation → rate limit → delivery.
 * The response says "sent" only when the email provider accepted the
 * message. Nothing is stored; no secret or address is ever returned.
 */

const limiter = createLimiter({
  windowMs: 10 * 60_000,
  maxPerWindow: serverEnv.contact.ratePerTenMinutes,
  maxPerDay: serverEnv.contact.dailyLimit,
});

type Code =
  | "delivery_unavailable"
  | "forbidden_origin"
  | "payload_too_large"
  | "invalid_request"
  | "validation_failed"
  | "rejected"
  | "rate_limited"
  | "daily_limit"
  | "delivery_failed";

const NO_STORE = { "cache-control": "no-store" };

const error = (
  status: number,
  code: Code,
  message: string,
  extra: { fields?: Record<string, string>; headers?: Record<string, string> } = {},
) =>
  Response.json(
    { ok: false, code, message, ...(extra.fields ? { fields: extra.fields } : {}) },
    { status, headers: { ...NO_STORE, ...extra.headers } },
  );

export async function POST(request: Request): Promise<Response> {
  if (!serverFeatures.contactDelivery) {
    return error(
      503,
      "delivery_unavailable",
      "This site can't send messages directly. Please use email instead.",
    );
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      /* rejected below */
    }
    if (originHost !== host)
      return error(403, "forbidden_origin", "Requests must come from this site.");
  }

  if (Number(request.headers.get("content-length") ?? "0") > LIMITS.maxBodyBytes) {
    return error(413, "payload_too_large", "The message is too long.");
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > LIMITS.maxBodyBytes) {
    return error(413, "payload_too_large", "The message is too long.");
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("shape");
    body = parsed as Record<string, unknown>;
  } catch {
    return error(400, "invalid_request", "The request wasn't in the expected format.");
  }

  // Spam signals. Generic message: no hint about which check failed.
  const spam = "The message couldn't be accepted. If you're a person, please email instead.";
  if (typeof body.website === "string" && body.website.trim() !== "")
    return error(400, "rejected", spam);
  const elapsed = Date.now() - Number(body.startedAt);
  if (!Number.isFinite(elapsed) || elapsed < LIMITS.minFillMs || elapsed > LIMITS.maxFillMs) {
    return error(
      400,
      "rejected",
      "Please take a moment to complete the form, or reload the page and try again.",
    );
  }

  const result = validateContact({
    name: body.name as string,
    email: body.email as string,
    company: body.company as string,
    type: body.type as string,
    message: body.message as string,
    timeline: body.timeline as string,
  });
  if (!result.ok) {
    return error(400, "validation_failed", "Please check the highlighted fields.", {
      fields: result.errors,
    });
  }

  const decision = limiter.check(`contact:${clientKey(request.headers)}`);
  if (!decision.allowed) {
    const headers = { "retry-after": String(decision.retryAfterSeconds) };
    return decision.reason === "daily_limit"
      ? error(
          503,
          "daily_limit",
          "The contact form has reached today's limit. Please email instead.",
          { headers },
        )
      : error(
          429,
          "rate_limited",
          "You've sent several messages recently. Please wait a few minutes, or email instead.",
          {
            headers,
          },
        );
  }

  const delivery = await deliver(result.data);
  if (!delivery.ok) {
    return error(
      502,
      "delivery_failed",
      "Your message wasn't sent: the email service didn't accept it. Please try again or email instead.",
    );
  }
  return Response.json({ ok: true }, { status: 200, headers: NO_STORE });
}
