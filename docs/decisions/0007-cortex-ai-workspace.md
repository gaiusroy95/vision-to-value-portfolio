# 0007 — Cortex: AI knowledge workspace (Lab)

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 5, Lab (requested as "Phase 08: Cortex")

## Context

Demonstrate an intelligent, document-based question-answering application at `/lab/cortex`, with a case study at `/work/cortex`. It must work without paid credentials, never present simulated answers as AI, keep keys server-side, and protect against abuse and unexpected cost.

## Decision

### Architecture

```
Browser (demo mode)                         Server (live mode, POST /api/cortex)
───────────────────                         ────────────────────────────────────
corpus → BM25 index → top-4 passages        origin → size → JSON → Zod → rate/daily limit
        → extractive composer → [n] answer          → BM25 retrieval (bundled library only)
        → simulated streaming (labelled)            → Claude via @anthropic-ai/sdk (streaming)
                                                    → NDJSON: meta(sources) · delta* · done(citation audit)
```

- **Shared engine** (`src/features/cortex/engine/`): tokenizer with light stemming and a small explicit acronym/synonym expansion; Okapi BM25 over 21 passages (one per section, headings weighted ×2, deterministic ordering); extractive answer composer; citation parser and audit; request schema and limits; prompt builder.
- **Demo mode (SIMULATION):** runs entirely in the browser. Answers quote retrieved sentences verbatim with citation numbers, so the citations are correct by construction. Streaming is simulated, said so, and instant under reduced motion.
- **Live mode (LIVE AI):** enabled only when `ANTHROPIC_API_KEY` is set (otherwise the toggle is disabled and the endpoint returns 503).
  - The browser sends a question, document IDs and at most 6 short history turns, never document text. The server retrieves passages itself.
  - When nothing is retrieved, the server answers without calling the model.
  - The model answer streams as NDJSON. After it completes, every `[n]` is audited against the retrieved sources, and invalid ones are shown struck through.
  - Refusals and upstream errors are reported without provider details.
- **Model and parameters:** `CORTEX_MODEL` (default `claude-opus-5-5`), `output_config.effort` from `CORTEX_EFFORT` (default `low`), `max_tokens` from `CORTEX_MAX_TOKENS` (default 2048, capped at 4096). Supported models get server-side refusal fallbacks (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`). Client timeout 30 s, one retry, and the request is aborted when the browser disconnects.

### Protection and cost control

| Control | Default |
|---|---|
| Body size | 8 KB (checked against both `Content-Length` and the actual body) |
| Question | 1–500 characters |
| History | ≤ 6 turns × 1,500 characters |
| Document IDs | enum of bundled documents, unique |
| Origin | must match the host (cross-site POSTs rejected) |
| Per-client rate | 8 requests / 10 minutes (`CORTEX_RATE_LIMIT`) |
| Global daily budget | 200 live requests / UTC day (`CORTEX_DAILY_LIMIT`) |
| Output | `max_tokens` cap, 120-word instruction, `low` effort |
| Secrets | `env.server.ts` behind `server-only`; never in responses (tested) |

Rate-limit state is in memory (per instance). On multi-instance hosting, use a shared store; the provider's spending limit remains the hard ceiling.

### UI

- **Layout:** mode bar (radio group with a plain-language disclosure for the selected mode); a library of checkbox rows with "All" and "None" controls; a conversation panel (`role="log"`, polite completion announcements, citation buttons, per-answer mode badge, passage count, retrieval time and token usage); a sources panel showing exact passages with matched terms underlined.
- **States:** empty (with suggested questions), retrieving, streaming, error (with retry), and no documents selected.
- **Session history:** kept in `sessionStorage`, rendered only after hydration.

### Testing (first project-wide test tooling)

- **Vitest:** `npm test` runs 37 tests:
  - engine, citations and the rate limiter;
  - project visibility in production;
  - route-handler integration with a mocked SDK, covering 503, 403, 413, 400 shapes, 429 and the daily cap, the stream protocol, citation audit, key non-leakage, history ordering, no-retrieval short-circuit, refusal and hidden upstream errors.
- **Playwright:** `npm run test:e2e` runs 6 scenarios × desktop and mobile Chrome against a production build with no key.
- **Retrieval evaluation (reported in the case study):**
  - Development set: 20 questions, used during tuning, so in-sample. Results: hit@1 20/20 and MRR 1.000, with 3 out-of-scope questions correctly retrieving nothing.
  - Held-out set: 10 questions written after tuning and never used to adjust the engine. Result: hit@1 10/10.
  - The corpus is small (21 passages), so these numbers show the pipeline works, not general retrieval quality.

## Consequences

- `/work/cortex` is the first **verified, completed** project. It appears in the production gallery and in the homepage's Selected Work section, and as related work under "Make it intelligent".
- `Project` gained `links.lab` (an internal demo path, validated) and `limitations`.
- `npm run verify` now includes the unit and integration tests. The end-to-end suite runs separately.
- Live mode was **not** exercised against the real API in this phase (no key configured). Its behavior is covered by the mocked integration tests only.
