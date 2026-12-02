import { type Recommendation, type SourceLink } from "./answer";

/**
 * Wire protocol for /api/assistant: NDJSON events, the same for both modes.
 * Recommendations and sources always come from server-side retrieval, never
 * from model output, so a model can't introduce links.
 */
export type AssistantMode = "local" | "ai";

export type AssistantEvent =
  | {
      type: "meta";
      /** The mode that actually produced this answer. */
      mode: AssistantMode;
      /** True when a rule answered directly (personal facts, injection…), even in AI mode. */
      guarded: boolean;
      model?: string;
      recommendations: Recommendation[];
      sources: SourceLink[];
    }
  | { type: "delta"; text: string }
  | {
      type: "done";
      unsupportedNumbers?: string[];
      usage?: { inputTokens: number; outputTokens: number };
    }
  | { type: "error"; code: AssistantErrorCode; message: string };

export type AssistantErrorCode =
  | "invalid_request"
  | "payload_too_large"
  | "forbidden_origin"
  | "rate_limited"
  | "daily_limit"
  | "ai_unavailable"
  | "refused"
  | "upstream_error";
