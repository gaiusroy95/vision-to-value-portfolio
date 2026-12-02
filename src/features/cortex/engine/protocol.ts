import { z } from "zod";

import { documentIds, type DocumentId } from "@/features/cortex/corpus";
import { type Source } from "@/features/cortex/engine/answer";

/**
 * Request limits — deliberately small. They bound cost per request and the
 * size of anything an abuser can send.
 */
export const LIMITS = {
  /** Raw request body, bytes. */
  maxBodyBytes: 8 * 1024,
  maxQuestionChars: 500,
  maxHistoryTurns: 6,
  maxHistoryChars: 1500,
  /** Passages sent to the model per request. */
  maxSources: 4,
} as const;

/**
 * The browser sends only a question, document ids and recent turns — never
 * document text. Passages are retrieved on the server from the bundled
 * library, so a client cannot inject its own "sources".
 */
export const cortexRequestSchema = z
  .object({
    question: z.string().trim().min(1).max(LIMITS.maxQuestionChars),
    documentIds: z
      .array(z.enum(documentIds as [DocumentId, ...DocumentId[]]))
      .min(1)
      .max(documentIds.length)
      .refine((ids) => new Set(ids).size === ids.length, "duplicate document ids"),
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

export type CortexRequest = z.infer<typeof cortexRequestSchema>;

/** Newline-delimited JSON events streamed from /api/cortex. */
export type CortexEvent =
  | { type: "meta"; mode: "live"; model: string; sources: Source[]; retrievalMs: number }
  | { type: "delta"; text: string }
  | {
      type: "done";
      stopReason: string | null;
      citations: { valid: number[]; invalid: number[] };
      usage?: { inputTokens: number; outputTokens: number };
    }
  | { type: "error"; code: CortexErrorCode; message: string };

export type CortexErrorCode =
  | "invalid_request"
  | "payload_too_large"
  | "forbidden_origin"
  | "rate_limited"
  | "daily_limit"
  | "live_unavailable"
  | "upstream_error"
  | "refused";
