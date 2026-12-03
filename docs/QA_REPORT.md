# QA & Security Report — Phase 19 (2026-12-03)

Every result below comes from a recorded run on the date above. No test was disabled, skipped or weakened to make the suite pass. Failures were investigated: three were product bugs and were fixed; two were wrong assumptions in my own new tests and were corrected; one was a timing race in a test and was fixed and verified under stress (§4).

## 1. Toolchain and commands

| Tool | Version |
|---|---|
| Vitest | 5.1.2 (Node environment, `vitest.config.mts`) |
| Playwright | 1.65.2 with local Google Chrome; profiles **desktop** (1440×900) and **mobile** (Pixel 7) |
| axe-core | `@axe-core/playwright` 4.14.1 |
| Node | v24.18.0 · Next.js 16.4.6 · React 19.3.0 |

| Command | What it runs |
|---|---|
| `npm run lint` | ESLint (`eslint-config-next` + Prettier compatibility) |
| `npm run typecheck` | `next typegen && tsc --noEmit` (strict) |
| `npm test` | Vitest: `tests/unit` and `tests/integration` |
| `npm run test:e2e` | Playwright against a production build (`npm run build:e2e` first; it ignores real keys in a local `.env`). Two servers: port 3210 with fake delivery credentials, port 3211 without |
| `npm run build` | Production build |
| `npm run verify` | Format check, lint, token guard, typecheck, unit/integration tests, build |

**Reproduce the full suite:**

```bash
npm ci
npm run verify          # format, lint, tokens, typecheck, Vitest, build
npm run test:e2e        # Playwright on the build just produced
```

## 2. Results

| Suite | Result |
|---|---|
| `npm run verify` | **Passed**: format, lint (0 problems), token guard, typecheck, build |
| Vitest | **286 / 286 passed**, 24 files |
| Playwright, run 1 | **261 passed, 1 skipped, 0 failed** (2.3 min) |
| Playwright, run 2 | **261 passed, 1 skipped, 0 failed** (2.3 min) |
| `npm audit` | **0 vulnerabilities** (0 low, moderate, high or critical) in the full dependency tree |

The one skip is FlowPilot's pointer-drag connection on the mobile profile (`test.skip(isMobile, …)`). Touch layouts connect steps through the inspector, which is tested on both profiles. It predates this phase.

### Unit tests (Vitest)

| Area requested | File(s) | Tests |
|---|---|---|
| Project filtering | `projects.test.ts`, `about.test.ts` | 4 + 7 |
| Content configuration | `content-config.test.ts` **(new)**: draft/verified gating (including a real production-mode import), draft report, link validation, mailto, availability, navigation status and sitemap rules | 13 |
| Workflow execution engine | `flowpilot/execute.test.ts`, `editor-state.test.ts` | 34 + 10 |
| Workflow validation | `flowpilot/validate.test.ts` | 11 |
| Shopping cart calculations | `maison/shop.test.ts` | 18 |
| Budget calculations | `finora/finance.test.ts` | 11 |
| Assistant retrieval | `assistant/assistant.test.ts`, `cortex/engine.test.ts` (including a retrieval evaluation) | 38 + 16 |
| Contact form validation | `contact.test.ts` | 9 |
| Shared utilities | `utils.test.ts` **(new)**: `cn`, seeded RNG, tokenizer/stemmer, BM25, internal-link guard. `jsonld.test.ts` **(new)**: script-safe escaping, no personal claims | 12 + 4 |
| Other engines | Orbit analytics 13, Pulse simulation 10, process 10, charts 4, API Explorer 7, stream/geometry 9, Cortex rate limiter 5 | 58 |
| Route handlers (integration) | Assistant 10, contact 9, Cortex 12, Lab demo API 10. Real handlers; only external SDKs and `fetch` to providers are mocked | 41 |

### End-to-end tests (Playwright, per profile)

| Area requested | Spec | Tests per profile |
|---|---|---|
| Homepage loading | `site.spec.ts` **(new)**: 200 status, sections, CTA targets, real cards, no console errors | 1 |
| Desktop navigation | `site.spec.ts`: every primary page by header link, `aria-current`, brand link home | 1 |
| Mobile navigation | `site.spec.ts`: menu → page → menu closed; `accessibility.spec.ts`: modal, focus, Escape, focus return | 1 + 1 |
| Gallery filtering | `site.spec.ts`: filter, active state, matching work only, back to All; unknown category → 404 | 2 |
| Case study navigation | `site.spec.ts`: gallery → case study → next → previous → index; case study → live demo | 2 |
| Cortex | `cortex.spec.ts`: demo labelling, cited answer opens the passage, history, empty result, live endpoint refuses without key | 6 |
| FlowPilot execution | `flowpilot.spec.ts`: runs, failure + stop, step mode and retry, three workflows, keyboard validation, editing | 9 |
| Maison cart | `products.spec.ts`: filter/sort, variants, totals with shipping and promo, checkout validation | 5 |
| Orbit | `products.spec.ts`: linked filters, sorting, local edits recalculate, chart tables | 4 |
| Finora | `products.spec.ts`: months and overspend, budget validation, transaction filter, keyboard chart | 4 |
| Pulse | `lab.spec.ts`: inject outage → incidents → recover → resolve; pause; real measurements kept separate | 2 |
| Assistant fallback mode | `assistant.spec.ts`: local search answers, unpublished info, injection rules, AI mode refused without key | 5 |
| Contact form | `contact.spec.ts`: validation, success only on a confirmed send, failure, field errors, mailto mode, preselection | 9 |
| Invalid routes | `site.spec.ts`: five unknown or unpublished paths → **HTTP 404**, noindex, link home; `/process` → 308 `/approach` | 6 |
| Keyboard accessibility | `accessibility.spec.ts`: skip link, header on focus, visible focus, menu; axe + headings + overflow on 23 routes | 35 |
| Security | `security.spec.ts` **(new)**: see §3 | 18 |
| Design regressions | `design-review.spec.ts`, `about.spec.ts`, `process.spec.ts`, Lab index, API Explorer, Event Stream, Geometry | remaining |

## 3. Security review

Reviewed in code, then tested against the **real production server** (`security.spec.ts`; nothing mocked).

| Area | Finding | Evidence |
|---|---|---|
| Environment variable exposure | ✅ No server variable reaches the browser | Build with marker secrets (`ANTHROPIC_API_KEY`, `RESEND_API_KEY`, sender) → 0 matches in `.next/static` and in prerendered HTML/RSC. e2e fetches every script (including the lazy assistant chunk) and checks for the key, the sender and variable names |
| API key protection | ✅ Keys are read only in `env.server.ts` (`server-only`); responses never echo them | Integration tests assert the key and inbox never appear in any response body |
| Input validation | ✅ Every route checks size, JSON shape and fields. The Lab demo API uses strict schemas (unknown fields rejected), id patterns and a bounded delay | e2e: oversized → 413, malformed → 400, `p-1<script>` → 400, delay 999999999 / −1 → 400, extra field `admin` → 400 |
| XSS | ✅ React escapes all text. Only two raw-HTML sinks: a constant one-line script and JSON-LD, now escaped correctly (Phase 18 fix) | Unit test: a `</script>` value can't close the element |
| Link injection (fixed) | ⚠️ → ✅ The assistant restored stored conversations with their links unchecked; a tampered `sessionStorage` entry could render an off-site link styled as a site recommendation. `javascript:` was already blocked by React 19 | New `isInternalPath` guard on stored and streamed links. Unit-tested (protocol-relative, backslash, control characters, `javascript:`); e2e with tampered storage shows only `/…` links |
| Unsafe redirects | ✅ None. The only redirect is the static `/process` → `/approach`; no redirect or router call takes user input | Code search; e2e asserts 308 to a fixed location |
| Security headers (added) | ⚠️ → ✅ No security headers were sent, and `X-Powered-By: Next.js` advertised the framework | Added: Content-Security-Policy (production), `nosniff`, `X-Frame-Options: DENY` + `frame-ancestors 'none'`, Referrer-Policy, Permissions-Policy, HSTS; `poweredByHeader: false`. e2e checks headers on pages and APIs, and records **0 CSP violations** across six pages including three demos |
| Dependency vulnerabilities | ✅ `npm audit`: 0 | Nine runtime dependencies, all in use |
| API abuse | ✅ Same-origin checks (assistant, Cortex, contact), body limits, per-client windows and global daily caps; the Lab API is rate-limited | Integration tests cover limits and 429/503; e2e: cross-origin → 403, oversized → 413, malformed → 400, GET on contact → 405 |
| Contact spam | ✅ Honeypot, minimum fill time, maximum 3 links, size limits, rate and daily limits; success only after the provider accepts | `contact-route.test.ts` (9), `contact.spec.ts` (9) |
| Prompt injection | ✅ Injection is detected by rule (including spaced-out and tag forms) and never reaches a model; links come only from retrieval; numbers are audited | `assistant.test.ts`; e2e: three attacks plus a key/system-prompt extraction attempt → rule answer, nothing leaked |
| Sensitive information disclosure | ✅ Error bodies are generic codes and messages, with no stack traces or paths. Logs carry status codes only. The owner's private details live only in env/config | e2e asserts no stack, `node_modules` or key in error bodies |

## 4. Issues found and fixed

| # | Issue | How it was found | Reproduction (before fix) | Fix |
|---|---|---|---|---|
| 1 | **Stemmer mismatch:** "status" → "statu", but "statuses" → "status", so searches for "status", "focus" or "bonus" missed passages using the plural, in Cortex and the assistant | New tokenizer unit test | `stem("status") !== stem("statuses")` | `-us` words keep their final "s" (`src/lib/search/text.ts`); regression tests. All existing retrieval tests, including the Cortex evaluation, still pass |
| 2 | **BM25 returned passages with no matching term** at score 0 whenever a caller passed `minScore: 0` (Cortex forwards a caller-supplied threshold) | New BM25 unit test | `search("refunds", { minScore: 0 })` included an unrelated passage | Results require at least one matched term (`src/lib/search/bm25.ts`) |
| 3 | **Off-site links from tampered session storage** in the assistant | Code review | Put a turn with `href: "//evil.example"` in `assistant:conversation:v1`, reload, open the assistant | `isInternalPath` / `withInternalLinks` (`src/lib/utils/safe-href.ts`) applied on restore and on stream |
| 4 | **No security headers; framework advertised** | Code review | `curl -I /` showed `X-Powered-By: Next.js` and no CSP | Headers in `next.config.ts` |
| 5 | **Flaky axe scan on `/lab/pulse`** (1 failure in the first full run) | Full e2e run | Reproduced **3 of 80** runs with `--repeat-each=10 --workers=10`: Pulse pings the server on load and "Measure again" changed from disabled to enabled during the scan | The scan waits for the settled page (`networkidle`). The button isn't a contrast defect: disabled controls are exempt and the enabled state passes. Re-run under the same stress: **80 / 80** |

Test-side corrections: my first BM25 test assumed the default relevance threshold doesn't apply in a three-passage index, and the 404 test assumed a single robots tag. Both tests were corrected to assert the real behaviour; neither was relaxed.

Also delivered in Phase 18 and covered by this suite: the `/work` noindex fix, the font-swap CLS fix, the JSON-LD escape fix, and social cards.

## 5. Remaining limitations

1. **Content-Security-Policy allows inline scripts** (`script-src 'self' 'unsafe-inline'`).
   - Why: statically prerendered pages can't carry per-request nonces for Next's inline bootstrap, and nonces would force every page to render per request.
   - What still holds: all external scripts, frames, plugins, form targets and connections are blocked.
   - Path forward: a hash-based policy if Next adds support for static pages.
2. **Rate limits are in memory, per server instance.** They are adequate for one instance; a multi-instance or serverless deployment needs a shared store (for example Redis) to enforce them globally.
3. **The CSRF defence is the Origin check.** Requests without an `Origin` header (non-browser clients) are accepted and then go through validation and rate limits. There are no cookies or sessions, so there's no ambient authority to abuse.
4. **No live AI or email provider in tests.** Live-mode streaming and real email delivery are integration-tested with the provider SDK/`fetch` mocked; the e2e servers run without real keys by design (no cost, no outbound email). A manual smoke test with real keys is needed before launch.
5. **Chromium only.** Playwright runs desktop Chrome and a Pixel 7 profile; Firefox and WebKit/Safari aren't covered yet, and touch is emulated.
6. **Vitest under Git Bash on this Windows machine** fails before running any test ("Vitest failed to find the runner"; two module instances). Reproduced from Git Bash only; PowerShell, cmd and Linux run the identical command correctly. Normalising the drive-letter case in the config and in the working directory didn't resolve it, so I didn't ship a speculative change. Workaround: run `npm test` from PowerShell, cmd or CI.
7. **Two robots meta tags on 404 pages:** Next's automatic `noindex` plus the page's `noindex, nofollow`. Both forbid indexing, so the behaviour is correct but the markup is redundant.
8. **No penetration test or automated DAST.** This was a code review plus targeted automated checks; an external scan (for example OWASP ZAP) against a hosted deployment is still recommended.
9. **`npm audit` reflects advisories known on 2026-12-03.** Run it again in CI on each change.
