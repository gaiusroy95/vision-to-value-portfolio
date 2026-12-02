import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

import { serverEnv, serverFeatures } from "@/config/env.server";
import { answerLocally } from "@/features/assistant/engine/answer";
import {
  LIMITS,
  normalizeInput,
  stripUrls,
  unsupportedNumbers,
} from "@/features/assistant/engine/guard";
import { unpublishedFacts } from "@/features/assistant/engine/knowledge";
import { buildMessages, contextBlock, systemPrompt } from "@/features/assistant/engine/prompt";
import { type AssistantErrorCode, type AssistantEvent } from "@/features/assistant/engine/protocol";
import { clientKey, createLimiter } from "@/features/cortex/server/rate-limit";

/**
 * POST /api/assistant: portfolio assistant (ADR 0011).
 *
 * Order (cheapest first): same origin → body size → JSON → schema → rate
 * limit → deterministic answer (always computed) → model call only when AI
 * mode is configured AND requested AND the question isn't rule-guarded AND
 * retrieval found something. Recommendations and source links always come
 * from server-side retrieval, never from model output.
 */

const requestSchema = z
  .object({
    question: z.string().min(1).max(LIMITS.maxQuestionChars),
    mode: z.enum(["local", "ai"]).default("local"),
    history: z
      .array(
        z
          .object({
            role: z.enum(["user", "assistant"]),
            content: z.string().max(LIMITS.maxHistoryChars),
          })
          .strict(),
      )
      .max(LIMITS.maxHistoryTurns)
      .default([]),
  })
  .strict();

/** Local search is cheap: a generous per-client limit, mainly against floods. */
const localLimiter = createLimiter({ windowMs: 60_000, maxPerWindow: 30, maxPerDay: 50_000 });
/** AI answers cost money: per-client window plus a global daily cap. */
const aiLimiter = createLimiter({
  windowMs: 10 * 60_000,
  maxPerWindow: serverEnv.assistant.ratePerTenMinutes,
  maxPerDay: serverEnv.assistant.dailyLimit,
});

/** Models that accept server-side refusal fallbacks (beta). Haiku 5.5 does not. */
const FALLBACK_MODELS = new Set([
  "claude-fable-5-2",
  "claude-fable-5-1",
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
]);

/** Intents answered by fixed rules in every mode: they never reach the model. */
const GUARDED = new Set([
  "injection",
  "greeting",
  "personal",
  "availability",
  "contact",
  "projects",
]);

let client: Anthropic | undefined;
const getClient = () =>
  (client ??= new Anthropic({ apiKey: serverEnv.anthropicApiKey, timeout: 20_000, maxRetries: 1 }));

const NO_STORE = { "cache-control": "no-store" };
const encoder = new TextEncoder();
const line = (event: AssistantEvent) => encoder.encode(`${JSON.stringify(event)}\n`);

function errorResponse(
  status: number,
  code: AssistantErrorCode,
  message: string,
  headers: Record<string, string> = {},
) {
  const body: AssistantEvent = { type: "error", code, message };
  return Response.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

const streamHeaders = {
  "content-type": "application/x-ndjson; charset=utf-8",
  "x-content-type-options": "nosniff",
  ...NO_STORE,
};

export async function POST(request: Request): Promise<Response> {
  // Same origin only.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      /* malformed → rejected */
    }
    if (originHost !== host)
      return errorResponse(403, "forbidden_origin", "Requests must come from this site.");
  }

  // Bounded body.
  if (Number(request.headers.get("content-length") ?? "0") > LIMITS.maxBodyBytes) {
    return errorResponse(413, "payload_too_large", "The question is too long.");
  }
  const raw = await request.text();
  if (encoder.encode(raw).byteLength > LIMITS.maxBodyBytes) {
    return errorResponse(413, "payload_too_large", "The question is too long.");
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return errorResponse(400, "invalid_request", "Request body must be JSON.");
  }
  const parsed = requestSchema.safeParse(json);
  if (!parsed.success)
    return errorResponse(400, "invalid_request", "Request did not match the expected format.");
  const question = normalizeInput(parsed.data.question);
  if (!question) return errorResponse(400, "invalid_request", "Ask a question first.");
  const history = parsed.data.history.map((t) => ({ ...t, content: normalizeInput(t.content) }));

  const wantsAi = parsed.data.mode === "ai";
  if (wantsAi && !serverFeatures.assistantAi) {
    return errorResponse(
      503,
      "ai_unavailable",
      "AI answers aren't configured on this site. Portfolio search still works.",
    );
  }

  const key = clientKey(request.headers);
  const local = localLimiter.check(`assistant:${key}`);
  if (!local.allowed) {
    return errorResponse(
      429,
      "rate_limited",
      "Too many questions in a short time. Please wait a moment.",
      {
        "retry-after": String(local.retryAfterSeconds),
      },
    );
  }

  // The deterministic answer: always available, and the source of recommendations.
  const answer = answerLocally(question);
  const useModel = wantsAi && !GUARDED.has(answer.intent) && answer.passages.length > 0;

  if (!useModel) {
    const events: AssistantEvent[] = [
      {
        type: "meta",
        mode: "local",
        guarded: wantsAi,
        recommendations: answer.recommendations,
        sources: answer.sources,
      },
      { type: "delta", text: answer.text },
      { type: "done" },
    ];
    return new Response(events.map((e) => `${JSON.stringify(e)}\n`).join(""), {
      headers: streamHeaders,
    });
  }

  const ai = aiLimiter.check(`assistant-ai:${key}`);
  if (!ai.allowed) {
    return ai.reason === "daily_limit"
      ? errorResponse(
          503,
          "daily_limit",
          "AI answers have reached today's limit. Portfolio search still works.",
          {
            "retry-after": String(ai.retryAfterSeconds),
          },
        )
      : errorResponse(
          429,
          "rate_limited",
          "Too many AI answers in a short time. Portfolio search still works.",
          {
            "retry-after": String(ai.retryAfterSeconds),
          },
        );
  }

  const { model, effort, maxTokens } = serverEnv.assistant;
  const passages = answer.passages.slice(0, 6);
  const context = contextBlock(passages);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(
        line({
          type: "meta",
          mode: "ai",
          guarded: false,
          model,
          recommendations: answer.recommendations,
          sources: answer.sources,
        }),
      );
      let text = "";
      try {
        const messageStream = getClient().beta.messages.stream(
          {
            model,
            max_tokens: maxTokens,
            system: systemPrompt(unpublishedFacts()),
            messages: buildMessages(question, passages, history),
            output_config: { effort },
            ...(FALLBACK_MODELS.has(model)
              ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
              : {}),
          },
          { signal: request.signal },
        );
        // Forward whole words only, so a URL split across chunks is still
        // recognised and removed before it reaches the browser.
        let pending = "";
        const emit = (chunk: string) => {
          if (!chunk) return;
          const safe = stripUrls(chunk);
          text += safe;
          controller.enqueue(line({ type: "delta", text: safe }));
        };
        for await (const event of messageStream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            pending += event.delta.text;
            const cut = Math.max(pending.lastIndexOf(" "), pending.lastIndexOf("\n"));
            if (cut >= 0) {
              emit(pending.slice(0, cut + 1));
              pending = pending.slice(cut + 1);
            }
          }
        }
        emit(pending);
        const final = await messageStream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(
            line({
              type: "error",
              code: "refused",
              message: "The model declined to answer. Portfolio search still works.",
            }),
          );
        } else {
          controller.enqueue(
            line({
              type: "done",
              // Post-check: figures that appear nowhere in the sources or the question.
              unsupportedNumbers: unsupportedNumbers(text, context, question),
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
        const status = error instanceof Anthropic.APIError ? error.status : undefined;
        console.error("assistant upstream error", status ?? (error as Error)?.name);
        controller.enqueue(
          line({
            type: "error",
            code: "upstream_error",
            message: "The AI service didn't respond. Portfolio search still works.",
          }),
        );
      }
      controller.close();
    },
  });

  return new Response(stream, { headers: streamHeaders });
}
