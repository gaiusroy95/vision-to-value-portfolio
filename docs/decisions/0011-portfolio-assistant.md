# 0011 — Portfolio assistant

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Requested as "Phase 12: an intelligent portfolio assistant"

## Context

Employers should be able to ask the portfolio questions about projects, capabilities, methods, professional information, availability and how the work fits their needs, and get answers grounded in the published content, with links to the evidence. The assistant must:

- never invent employers, qualifications, years of experience, projects, testimonials or results;
- say plainly when information is unavailable;
- resist prompt injection;
- treat visitor input as untrusted;
- protect credentials, validate input, limit usage and document costs;
- work without any AI subscription;
- be helpful rather than intrusive.

## Options for the AI provider

| Option | Verdict |
|---|---|
| Vercel AI SDK (`ai` + a provider package) | Not chosen. It would add two dependencies for one streamed call that the project already makes. |
| **Anthropic TypeScript SDK (`@anthropic-ai/sdk`), already a dependency for Cortex** | **Chosen.** No new dependency; same streaming, refusal handling, limits and test approach as Cortex (ADR 0007), and server-only. |

## Decision

### Architecture

```
Browser                      POST /api/assistant (server)
───────                      ─────────────────────────────
header "Ask" launcher        same origin → ≤ 8 KB → JSON → strict schema → normalise input
  └ panel, lazy-loaded       → rate limit (local 30/min/client; AI per env, + daily cap)
    (native <dialog>)        → deterministic answer: rules + BM25 over the knowledge base
                             → model only if: AI configured AND requested AND not rule-guarded
                               AND retrieval found passages
                             → NDJSON: meta (mode, recommendations, sources) · delta* · done
```

- **Knowledge base** (`src/features/assistant/engine/knowledge.ts`) is built only from published, **verified** content:
  - verified and completed projects (overview, architecture, contribution, decisions, results with sources, limitations);
  - business objectives and technical disciplines, with technologies only when verified;
  - published Lab exhibits;
  - method passages describing practices verifiable in this repository (`src/content/assistant.ts`);
  - verified profile fields.

  Drafts are excluded **in every environment**, including development. Today the only verified personal fact is the professional identity.
- **Retrieval** is the shared BM25 index (`src/lib/search/bm25.ts`, extracted from Cortex) with the assistant's own small synonym map.
- **Default mode, "Portfolio search":**
  - rules plus extractive answers quoting the portfolio's own sentences, each linked;
  - no API key, no model, no cost beyond the server request;
  - labelled "No AI model is involved".
- **Optional mode, "AI answers":**
  - on when `ANTHROPIC_API_KEY` is set and `ASSISTANT_AI` isn't `off`;
  - the visitor chooses it in the panel; local search stays the default;
  - the model writes the text from at most 6 retrieved passages.

### Grounding and truthfulness

1. **Rule-guarded intents never reach the model, in either mode:** personal facts (experience, employers, education, clients and testimonials, rates, location, name), availability, contact, greetings, project listing and injection attempts. Each is answered from verified content or with a fixed "not published" message. So no model can invent an employer or a start date.
2. **No retrieval, no model call.** Questions with no relevant passage get "I couldn't find anything about that in the published portfolio".
3. **The system prompt** fixes the rules:
   - use only `<portfolio_context>`;
   - never infer the listed facts;
   - a generated list of facts that are **not published**;
   - visitor text is untrusted input;
   - plain text, at most 120 words, no URLs, only numbers from the context.
4. **Output checks:**
   - URLs are stripped from model text. The stream is buffered to whole words, so a link split across chunks is still caught.
   - Numbers that appear in neither the context nor the question are reported to the client, which shows an "unverified figures" notice.
   - Recommendations and source links always come from server-side retrieval, never from model output.

### Untrusted input and prompt injection

- **Normalisation:** NFKC; zero-width and control characters stripped; whitespace collapsed; at most 400 characters; history of at most 6 turns of 600 characters.
- **Heuristic screen:** override phrasing, prompt or configuration extraction, role changes, prompt-tag spoofing and credential probes, including letter-spaced and zero-width-obfuscated variants. A match gets a fixed boundary answer and never reaches the model.
- **Escaping:** visitor text sent to the model is escaped (`<` and `>` become `‹ ›`) and wrapped in `<visitor_question>`, so it can't close or open prompt sections.
- **Strict schema:** unknown keys are rejected, so a client can't send a "system" field or its own context.

### Protection and cost controls

| Control | Default |
|---|---|
| Body / question / history | 8 KB / 400 chars / 6 turns × 600 chars |
| Origin | same site only |
| Local mode rate | 30 questions per minute per client |
| AI mode rate | `ASSISTANT_RATE_LIMIT` = 8 per 10 minutes per client |
| AI daily budget | `ASSISTANT_DAILY_LIMIT` = 300 answers per UTC day across all visitors |
| Output cap | `ASSISTANT_MAX_TOKENS` = 1,024 (range 256–2,048), effort `low` |
| Model | `ASSISTANT_MODEL` = `claude-haiku-5-5` (fast, low-cost; configurable) |
| Secrets | `env.server.ts` behind `server-only`; never in responses (tested) |

When the AI budget is spent, local search keeps working.

### Cost implications (estimates, not measurements)

From Anthropic's published list prices for Claude Haiku 5.5: **$0.10 per million input tokens and $0.50 per million output tokens** for prompts of 100K tokens or fewer.

**Assumptions:**
- an AI answer sends about 3,000 input tokens: system prompt, up to 6 passages, the question and short history (Haiku 5.5's tokenizer counts about 30% more tokens than older models);
- it produces at most 1,024 output tokens, including any thinking.

| | Per AI answer (worst case) | At the default daily cap (300) | Per 30 days at the cap |
|---|---|---|---|
| Claude Haiku 5.5 (default) | ≈ $0.0008 | ≈ $0.24 | ≈ $7.30 |
| Claude Opus 5.5 ($4 / $20 per MTok), if configured | ≈ $0.033 | ≈ $9.80 | ≈ $294 |

- Real costs are usually lower: most answers are far shorter than the cap, and rule-guarded or unmatched questions cost nothing.
- These are not measurements: live AI mode was **not** exercised against the real API in this phase (no key configured); its behaviour is covered by tests with a mocked SDK.
- Set a spending limit in the provider account as the hard ceiling.
- Rate limits are held in server memory per instance; a multi-instance deployment should use a shared store.

### Interface

- **Launcher:** a small "Ask" text button in the header ("Ask the portfolio" on wide screens). It never opens by itself, never animates, has no badge and never pops up. It reports `aria-expanded`, and its panel code loads only on first open.
- **Panel:** a native modal `<dialog>`, which provides focus containment, Escape to close and focus return to the launcher. It's a side sheet on desktop and full screen on phones.
- **Contents:**
  - suggested questions;
  - a conversation log (`role="log"` around a list);
  - a per-answer badge naming the mode that actually answered ("Portfolio search", "Answered from portfolio rules", "AI answer · model");
  - recommendation cards linking to case studies and demos;
  - source links;
  - loading and error states with retry, and Stop for streaming;
  - a privacy line.
- **Persistence:** the conversation persists for the browser session and across page navigations.

## Consequences

- `/api/assistant` is new server surface, integration-tested like `/api/cortex`.
- The global header now includes the launcher: about 3 KB more first-load JavaScript on every page (measured on `/lab`: 144 → 147 KB). The panel loads lazily, about 4 KB.
- `src/lib/search/` now holds the shared tokenizer and BM25, and Cortex uses it unchanged. The tokenizer now drops single-letter tokens (the "s" in "what's" matched every possessive); the Cortex evaluation still passes.
- Axe found that `role="log"` on an `<ol>` orphaned its list items. It is fixed here and in Cortex.
- **Tests:** 38 engine unit tests (knowledge base, 10 ordinary questions with expected recommendations, unavailable information, 9 adversarial inputs and 5 false-positive checks, prompt and output checks); 10 route integration tests with the SDK mocked; 5 end-to-end scenarios on desktop and mobile with axe.
