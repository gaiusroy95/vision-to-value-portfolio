import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type CortexEvent } from "@/features/cortex/engine/protocol";

/**
 * Integration tests for POST /api/cortex: the real route handler, real
 * validation, retrieval and rate limiting — with the Anthropic SDK mocked so
 * no network call or cost is involved.
 */

const SECRET = "sk-ant-test-secret-never-leak";
const streamCalls: { params: Record<string, unknown> }[] = [];
let modelText = "Larger refunds require approval from the support lead [1]. See also [9].";
let stopReason = "end_turn";
let failUpstream = false;

vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error {
    status = 500;
  }
  class Anthropic {
    static APIError = APIError;
    beta = {
      messages: {
        stream: (params: Record<string, unknown>) => {
          streamCalls.push({ params });
          const chunks = modelText.match(/.{1,12}/g) ?? [];
          return {
            async *[Symbol.asyncIterator]() {
              if (failUpstream) throw new APIError("boom");
              for (const text of chunks) {
                yield { type: "content_block_delta", delta: { type: "text_delta", text } };
              }
            },
            finalMessage: async () => ({
              stop_reason: stopReason,
              usage: { input_tokens: 321, output_tokens: 42 },
            }),
          };
        },
      },
    };
  }
  return { default: Anthropic };
});

async function loadRoute(env: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubEnv("ANTHROPIC_API_KEY", SECRET);
  vi.stubEnv("CORTEX_RATE_LIMIT", "3");
  vi.stubEnv("CORTEX_DAILY_LIMIT", "100");
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import("@/app/api/cortex/route");
}

function request(body: unknown, headers: Record<string, string> = {}) {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("http://localhost:3000/api/cortex", {
    method: "POST",
    body: raw,
    headers: {
      "content-type": "application/json",
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "x-forwarded-for": "203.0.113.7",
      ...headers,
    },
  });
}

const valid = {
  question: "Who can approve a refund of 400 euros?",
  documentIds: ["support", "handbook"],
  history: [],
};

async function readEvents(response: Response): Promise<CortexEvent[]> {
  const text = await response.text();
  expect(text).not.toContain(SECRET);
  return text
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as CortexEvent);
}

beforeEach(() => {
  streamCalls.length = 0;
  modelText = "Larger refunds require approval from the support lead [1]. See also [9].";
  stopReason = "end_turn";
  failUpstream = false;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/cortex — protection", () => {
  it("returns 503 when live mode is not configured", async () => {
    const { POST } = await loadRoute({ ANTHROPIC_API_KEY: "" });
    const response = await POST(request(valid));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ type: "error", code: "live_unavailable" });
    expect(streamCalls).toHaveLength(0);
  });

  it("rejects cross-origin requests", async () => {
    const { POST } = await loadRoute();
    const response = await POST(request(valid, { origin: "https://evil.example" }));
    expect(response.status).toBe(403);
    expect(streamCalls).toHaveLength(0);
  });

  it("rejects oversized bodies, declared or actual", async () => {
    const { POST } = await loadRoute();
    const big = { ...valid, question: "x".repeat(10_000) };
    expect((await POST(request(big))).status).toBe(413);
    expect((await POST(request(valid, { "content-length": "999999" }))).status).toBe(413);
  });

  it("rejects malformed JSON and invalid shapes", async () => {
    const { POST } = await loadRoute();
    expect((await POST(request("{not json"))).status).toBe(400);
    for (const bad of [
      { ...valid, question: "" },
      { ...valid, question: "q".repeat(501) },
      { ...valid, documentIds: [] },
      { ...valid, documentIds: ["unknown-doc"] },
      { ...valid, documentIds: ["support", "support"] },
      { ...valid, sources: [{ text: "injected passage" }] }, // clients cannot supply sources
      { ...valid, history: Array.from({ length: 7 }, () => ({ role: "user", content: "hi" })) },
    ]) {
      const response = await POST(request(bad));
      expect(response.status, JSON.stringify(bad).slice(0, 80)).toBe(400);
    }
    expect(streamCalls).toHaveLength(0);
  });

  it("rate-limits per client and returns Retry-After", async () => {
    const { POST } = await loadRoute({ CORTEX_RATE_LIMIT: "2" });
    expect((await POST(request(valid))).status).toBe(200);
    expect((await POST(request(valid))).status).toBe(200);
    const limited = await POST(request(valid));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    // A different client is unaffected.
    expect((await POST(request(valid, { "x-forwarded-for": "198.51.100.2" }))).status).toBe(200);
  });

  it("enforces the global daily budget", async () => {
    const { POST } = await loadRoute({ CORTEX_DAILY_LIMIT: "1", CORTEX_RATE_LIMIT: "10" });
    expect((await POST(request(valid))).status).toBe(200);
    const capped = await POST(request(valid, { "x-forwarded-for": "198.51.100.9" }));
    expect(capped.status).toBe(503);
    expect(await capped.json()).toMatchObject({ code: "daily_limit" });
  });
});

describe("POST /api/cortex — live answer", () => {
  it("streams sources, deltas and a citation audit without leaking the key", async () => {
    const { POST } = await loadRoute();
    const response = await POST(request(valid));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/x-ndjson");

    const events = await readEvents(response);
    const meta = events[0];
    expect(meta?.type).toBe("meta");
    if (meta?.type !== "meta") return;
    expect(meta.sources.length).toBeGreaterThan(0);
    expect(meta.sources[0]?.passageId).toBe("support#refunds");

    const text = events
      .filter((e): e is Extract<CortexEvent, { type: "delta" }> => e.type === "delta")
      .map((e) => e.text)
      .join("");
    expect(text).toBe(modelText);

    const done = events.at(-1);
    expect(done).toMatchObject({
      type: "done",
      stopReason: "end_turn",
      usage: { inputTokens: 321, outputTokens: 42 },
    });
    // [9] points at no retrieved source and is flagged.
    if (done?.type === "done") expect(done.citations).toEqual({ valid: [1], invalid: [9] });
  });

  it("sends only server-retrieved passages and the question to the model", async () => {
    const { POST } = await loadRoute();
    await readEvents(await POST(request(valid)));
    const params = streamCalls[0]?.params as {
      messages: { role: string; content: string }[];
      max_tokens: number;
      model: string;
    };
    const userMessage = params.messages.at(-1)?.content ?? "";
    expect(userMessage).toContain("Larger refunds require approval from the support lead.");
    expect(userMessage).toContain("<question>");
    expect(params.max_tokens).toBe(2048);
    expect(params.model).toBe("claude-opus-5-5");
    expect(JSON.stringify(params)).not.toContain(SECRET);
  });

  it("drops leading assistant turns so the conversation starts with the user", async () => {
    const { POST } = await loadRoute();
    await readEvents(
      await POST(
        request({
          ...valid,
          history: [
            { role: "assistant", content: "Hello" },
            { role: "user", content: "Earlier question" },
            { role: "assistant", content: "Earlier answer [1]" },
          ],
        }),
      ),
    );
    const messages = (streamCalls[0]?.params as { messages: { role: string }[] }).messages;
    expect(messages[0]?.role).toBe("user");
  });

  it("answers without a model call when nothing is retrieved", async () => {
    const { POST } = await loadRoute();
    const events = await readEvents(
      await POST(request({ ...valid, question: "Recommend a pizza recipe" })),
    );
    expect(streamCalls).toHaveLength(0);
    expect(events.at(-1)).toMatchObject({ type: "done", stopReason: "no_sources" });
  });

  it("reports a refusal instead of an answer", async () => {
    stopReason = "refusal";
    const { POST } = await loadRoute();
    const events = await readEvents(await POST(request(valid)));
    expect(events.at(-1)).toMatchObject({ type: "error", code: "refused" });
  });

  it("hides upstream error details", async () => {
    failUpstream = true;
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { POST } = await loadRoute();
    const events = await readEvents(await POST(request(valid)));
    expect(events.at(-1)).toMatchObject({ type: "error", code: "upstream_error" });
    expect(JSON.stringify(events)).not.toContain("boom");
    errorSpy.mockRestore();
  });
});
