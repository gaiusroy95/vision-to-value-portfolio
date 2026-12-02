import Anthropic from "@anthropic-ai/sdk";

import { serverEnv } from "@/config/env.server";
import { NO_ANSWER, toSources } from "@/features/cortex/engine/answer";
import { auditCitations } from "@/features/cortex/engine/citations";
import { buildMessages, SYSTEM_PROMPT } from "@/features/cortex/engine/prompt";
import {
  type CortexErrorCode,
  type CortexEvent,
  cortexRequestSchema,
  LIMITS,
} from "@/features/cortex/engine/protocol";
import { getIndex } from "@/features/cortex/engine/retrieve";
import { clientKey, createLimiter } from "@/features/cortex/server/rate-limit";

/**
 * POST /api/cortex — Cortex LIVE AI mode.
 *
 * Order of checks (cheapest first): configured → same origin → body size →
 * JSON → schema → rate limit → server-side retrieval → model call.
 * The API key is read on the server only and never appears in a response.
 */

const limiter = createLimiter({
  windowMs: 10 * 60 * 1000,
  maxPerWindow: serverEnv.cortex.ratePerTenMinutes,
  maxPerDay: serverEnv.cortex.dailyLimit,
});

/** Models that accept server-side refusal fallbacks (beta). */
const FALLBACK_MODELS = new Set([
  "claude-fable-5-2",
  "claude-fable-5-1",
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
]);

let client: Anthropic | undefined;
const getClient = () =>
  (client ??= new Anthropic({
    apiKey: serverEnv.anthropicApiKey,
    timeout: 30_000,
    maxRetries: 1,
  }));

const NO_STORE = { "cache-control": "no-store" };

function errorResponse(
  status: number,
  code: CortexErrorCode,
  message: string,
  headers: Record<string, string> = {},
) {
  const body: CortexEvent = { type: "error", code, message };
  return Response.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

const encoder = new TextEncoder();
const line = (event: CortexEvent) => encoder.encode(`${JSON.stringify(event)}\n`);

export async function POST(request: Request): Promise<Response> {
  // 1. Live mode must be configured.
  if (!serverEnv.anthropicApiKey) {
    return errorResponse(
      503,
      "live_unavailable",
      "Live AI mode is not configured on this deployment.",
    );
  }

  // 2. Same-origin only: browsers always send Origin on cross-site POSTs.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      /* malformed origin → rejected below */
    }
    if (originHost !== host) {
      return errorResponse(403, "forbidden_origin", "Requests must come from this site.");
    }
  }

  // 3. Bounded body size — checked before and after reading.
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > LIMITS.maxBodyBytes) {
    return errorResponse(413, "payload_too_large", "Request is too large.");
  }
  const raw = await request.text();
  if (encoder.encode(raw).byteLength > LIMITS.maxBodyBytes) {
    return errorResponse(413, "payload_too_large", "Request is too large.");
  }

  // 4–5. Parse and validate.
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return errorResponse(400, "invalid_request", "Request body must be JSON.");
  }
  const parsed = cortexRequestSchema.safeParse(json);
  if (!parsed.success) {
    return errorResponse(400, "invalid_request", "Request did not match the expected format.");
  }
  const body = parsed.data;

  // 6. Abuse and cost protection.
  const decision = limiter.check(clientKey(request.headers));
  if (!decision.allowed) {
    return decision.reason === "daily_limit"
      ? errorResponse(
          503,
          "daily_limit",
          "Live mode has reached today's usage limit. Demo mode is still available.",
          {
            "retry-after": String(decision.retryAfterSeconds),
          },
        )
      : errorResponse(
          429,
          "rate_limited",
          "Too many questions in a short time. Please wait a moment.",
          {
            "retry-after": String(decision.retryAfterSeconds),
          },
        );
  }

  // 7. Retrieval on the server, from the bundled library only.
  const started = performance.now();
  const sources = toSources(
    getIndex().search(body.question, { documentIds: body.documentIds, limit: LIMITS.maxSources }),
  );
  const retrievalMs = Math.round((performance.now() - started) * 100) / 100;
  const { model, effort, maxTokens } = serverEnv.cortex;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(line({ type: "meta", mode: "live", model, sources, retrievalMs }));

      // Nothing relevant retrieved: answer honestly without spending a model call.
      if (sources.length === 0) {
        controller.enqueue(line({ type: "delta", text: NO_ANSWER }));
        controller.enqueue(
          line({ type: "done", stopReason: "no_sources", citations: { valid: [], invalid: [] } }),
        );
        controller.close();
        return;
      }

      // The API requires the conversation to start with a user turn.
      const history = [...body.history];
      while (history[0]?.role === "assistant") history.shift();

      let text = "";
      try {
        const messageStream = getClient().beta.messages.stream(
          {
            model,
            max_tokens: maxTokens,
            system: SYSTEM_PROMPT,
            messages: buildMessages({ ...body, history }, sources),
            output_config: { effort },
            ...(FALLBACK_MODELS.has(model)
              ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
              : {}),
          },
          { signal: request.signal },
        );

        for await (const event of messageStream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            text += event.delta.text;
            controller.enqueue(line({ type: "delta", text: event.delta.text }));
          }
        }

        const final = await messageStream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(
            line({
              type: "error",
              code: "refused",
              message: "The model declined to answer this question.",
            }),
          );
        } else {
          controller.enqueue(
            line({
              type: "done",
              stopReason: final.stop_reason,
              // Post-validation: flag any [n] that points at no retrieved source.
              citations: auditCitations(text, sources.length),
              usage: {
                inputTokens: final.usage.input_tokens,
                outputTokens: final.usage.output_tokens,
              },
            }),
          );
        }
      } catch (error) {
        if (request.signal.aborted) {
          controller.close();
          return;
        }
        // Never forward provider error details (they can include request metadata).
        const status = error instanceof Anthropic.APIError ? error.status : undefined;
        console.error("cortex upstream error", status ?? (error as Error)?.name);
        controller.enqueue(
          line({
            type: "error",
            code: "upstream_error",
            message: "The AI service did not respond. Demo mode is still available.",
          }),
        );
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "x-content-type-options": "nosniff",
      ...NO_STORE,
    },
  });
}
