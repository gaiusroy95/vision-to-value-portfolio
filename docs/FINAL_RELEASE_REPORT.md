# Final Release Report — Phase 21 (2026-12-03)

A production-readiness audit of the whole site: content, functionality, configuration and documentation. Every item marked ✅ was checked on 2026-12-03 against a local production build (`next build` + `next start`), by the automated suites and by the scripted checks described here. Nothing has been deployed or run on GitHub yet: the repository has no remote.

## 1. Summary

The site is **ready to deploy once you configure it**. All public pages and demos work, with no API keys, no email provider and no personal information supplied; everything that depends on those is hidden or clearly labelled until you add it. The last steps are yours: personal details, links, contact email, optional email delivery and AI, and the deployment itself (§6).

## 2. Content review

| Check | Result |
|---|---|
| Placeholder text (lorem, TODO, "coming soon", draft markers) in public pages | ✅ None. A crawl of all 39 internal URLs (sitemap plus every link found) checked visible text for draft markers, placeholders, leaked `undefined`/`NaN`/`null`, repeated words and doubled spaces. The only match is intentional copy: Orbit's description says its sample data uses "example.com addresses" |
| Generic marketing language | ✅ None found ("cutting-edge", "seamless", "world-class", "passionate", "10x", "leverage" and similar searched across all source) |
| Fake testimonials, clients, employers, awards, years of experience | ✅ None. Experience, education, years, name, bio and location are unverified drafts and **not rendered in production**. No `Person` in structured data |
| Published results have evidence | ✅ Every case-study result names its source and date. **Fixed:** all figures were re-verified today, and stale ones corrected (below) |
| Demonstrations clearly labelled | ✅ Every project shows "Personal demonstration"; every Lab exhibit shows `SIMULATION`, `SAMPLE DATA`, `LIVE` or `LIVE AI`; screenshot captions state the data type |
| Project descriptions match the implementations | ✅ Each described capability is exercised by the end-to-end suite (cited answers, workflow runs and failures, cart totals and checkout, linked filters, budgets, incidents and recovery, real API requests) |
| Professional links | ✅ None configured, so none shown. Link validation (https only, placeholders rejected) is unit-tested |
| Missing personal information hidden | ✅ Sections without verified content don't render (About experience, education, résumé, photo, availability, response time) |
| Spelling and consistency | ✅ **Fixed:** public copy now uses British English consistently (modernisation, prioritised, colour; "catalog" kept as the product term) |

**Content corrections made in this phase:**
- **Cortex test count:** the case study said "37 unit and integration tests, 49 / 49". The current suite has 33 (engine 16, rate limiter 5, route handler 12) plus 12 end-to-end runs, so it now reads **45 / 45**. The retrieval figures (held-out 10 / 10, development 20 / 20 hit@1) were re-run today and still hold.
- **First-load JavaScript figures,** re-measured with the method each case study names (scripts in the page HTML, compressed transfer, Chrome mobile profile, median of 3): FlowPilot 169 → **180 KB** (now "at", no longer "within", the 180 KB budget), Maison 155 → **165 KB**, Orbit 153 → **163 KB**, Finora 153 → **163 KB**, Pulse 153 → **164 KB** (also on `/approach`).
  - About 7 KB of each increase comes from the security headers added in Phase 19, which are counted in transfer size (543 bytes × 14 scripts measured on FlowPilot). The chunk contents are unchanged since the Phase 18 baseline.
  - The case-study sources now say this.
- **All other dated results** (test counts, axe states, the Colophon's Lighthouse 100s) were confirmed by today's runs, and their dates updated to 2026-12-03.
- **Profile fields:** removed two unused fields (`typicalStack`, `budgetRanges`) that would have invited edits that appear nowhere.
- **Docs:** corrected `CONTENT_STRATEGY.md` §6.2–6.3 (field list, and a claimed build-time draft check that never existed) and stale statements in README (status, "Pulse is a draft concept", the drafts page, the `verify` description).

## 3. Functional review

| Check | Result | Evidence |
|---|---|---|
| Every public route works | ✅ 39 internal URLs crawled, all HTTP 200; 22 sitemap URLs; unknown and unpublished paths → real 404 | Crawl; `site.spec.ts` |
| Buttons have behaviour; no unlabeled controls | ✅ No unlabeled buttons or empty links on any crawled page; each demo control is exercised by e2e | Crawl; feature specs |
| Links valid | ✅ All internal links resolve; the only external target is the configured contact `mailto:`; professional links are hidden until verified | Crawl |
| Demo resets | ✅ Tested: FlowPilot "Reset run" and "Restore template", Cortex "Clear", assistant "Clear conversation", Orbit "Clear filters" and "Reset sample data", Pulse, API Explorer, Event Stream and Geometry "Reset". Checked today: Maison (remove items; "Continue shopping" after checkout clears cart, promo and form; reload empties the cart) and Finora (no reset button; edits are in memory and a reload restores the sample data) | e2e; scripted check |
| Assistant | ✅ Local search answers with links to evidence; refuses personal questions it can't verify and injection attempts by rule; restores only site-internal links; AI mode refused cleanly without a key (HTTP 503 `ai_unavailable`, local search still works) | `assistant.spec.ts`, `security.spec.ts`, API check |
| Contact form | ✅ All three modes: delivery (success only on provider acceptance; failures shown with an email fallback), mailto ("nothing has been sent yet"), and none (form hidden, honest message, no `mailto:`, API 503 `delivery_unavailable`) | `contact.spec.ts`; none-mode checked today |
| Mobile navigation | ✅ Menu opens as a modal, navigates and closes; Escape and focus return; 320–1920 px with no horizontal scroll | `site.spec.ts`, `accessibility.spec.ts` |
| Error and loading states | ✅ 404 page (tested). The route error page uses Next 16's `retry` prop correctly (checked against the framework docs). Lab experiments are wrapped in an error boundary. Loading: request-time panels stream behind fixed-size fallbacks; demos show "Measuring…" or "Sending…" states. *The error pages were reviewed in code, not triggered in a test* | Code review |

## 4. Production review

| Check | Result |
|---|---|
| Environment variables | ✅ Every variable the code reads is documented in `.env.example` (the only undocumented ones are set by the system or by Next). All optional; invalid values fail at startup. **Fixed:** stale "Phase 6" comment; contact settings grouped |
| Optional integrations degrade gracefully | ✅ With no keys: Cortex `SIMULATION` (live endpoint 503 `live_unavailable`), assistant local mode, contact mode chosen from what is set. Verified against the running build |
| Deployment configuration | ✅ Standard Next.js server deployment (Vercel or Node 24); no host-specific config needed. Procedure in [DEPLOYMENT.md](DEPLOYMENT.md). *Not yet deployed* |
| Images | ✅ `next/image` with explicit dimensions and responsive `sizes`; covers are real WebP screenshots; social cards are prerendered PNGs (~57 KB) |
| Fonts | ✅ Self-hosted variable WOFF2, Latin subset, two preloaded, `display: swap`, metric-matched fallbacks (monospace fallback fixed a layout shift in Phase 18) |
| Security | ✅ CSP and security headers, no `X-Powered-By`, keys server-only (verified absent from all client assets), validated and rate-limited APIs, `npm audit` 0. Details: [QA_REPORT.md](QA_REPORT.md) |
| Production build | ✅ `npm run build` passes |
| CI | ✅ `.github/workflows/ci.yml` present; the equivalent commands pass locally. *Not yet run on GitHub* |

**Fixed in this phase (tooling):**
- ESLint linted the generated `playwright-report/` after a CI-style test run, which made `npm run verify` fail locally. Generated report folders are now ignored.
- Added `npm run capture:covers` (`scripts/capture-covers.mjs`) so screenshots can be re-taken from the running demos. Verified today: it produced all seven covers correctly. Two bugs in the first draft were found by inspecting the output and fixed: document versus viewport coordinates, and a header-hiding rule that was too broad.

## 5. Quality assurance results (2026-12-03)

| Suite | Result |
|---|---|
| `npm run verify` (format, lint, token guard, typecheck, unit and integration tests, build) | **Passed** |
| Vitest | **286 / 286 passed** (24 files) |
| Playwright (`CI=true`, the CI configuration), run 1 | **261 passed, 1 skipped, 0 failed** (3.4 min) |
| Playwright, run 2 | **261 passed, 1 skipped, 0 failed** (3.5 min) |
| `npm audit` | **0 vulnerabilities** |
| Lint and format after the e2e run (report present) | **Passed** |

The skip is FlowPilot's pointer-drag connection on the mobile profile (touch connects through the inspector, which is tested). Lighthouse results from Phase 18: desktop 100 in all four categories on six pages; mobile performance 92–96 ([PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)).

## 6. Final checklist

### Verified features ✅

- [x] Homepage: hero (animated on desktop, static elsewhere and under reduced motion), introduction, selected work with real screenshots, methodology, expertise, contact close
- [x] Work: gallery of six case studies, category filters, case studies with next/previous navigation and links to live demos
- [x] Expertise: six business outcomes, each linked to evidence
- [x] Lab: nine working exhibits with honest status labels (Cortex, FlowPilot, Maison, Orbit, Finora, Pulse, API Explorer, Event Stream, Procedural Geometry)
- [x] Approach: five-stage methodology with real examples and a challenge explorer
- [x] About: identity and philosophy, strengths linked to working software; personal sections appear when you verify them
- [x] Contact: three honest modes; spam protection and rate limits
- [x] Portfolio assistant: local search by default, optional AI, rule-guarded
- [x] Accessibility: WCAG 2.2 AA automated checks on every route; keyboard and reduced-motion support; 320–1920 px
- [x] SEO: unique titles and descriptions, canonicals, sitemap, robots, social cards, verified-only structured data
- [x] Security headers, server-only secrets, abuse limits
- [x] Test suites and CI workflow

### Remaining manual configuration ⚠️ (only you can do these)

- [ ] **Personal information:** name, bio, location, languages, years, career direction ([USER_GUIDE §2](USER_GUIDE.md#2-update-your-personal-information)). Until then the About page shows identity, philosophy and evidence only.
- [ ] **Employment and education,** if you want them shown ([§3](USER_GUIDE.md#3-add-genuine-employment-records))
- [ ] **Professional links:** GitHub, LinkedIn, OnlineJobs.ph ([§2](USER_GUIDE.md#professional-links-github-linkedin-onlinejobsph))
- [ ] **Availability** ([§4](USER_GUIDE.md#4-update-availability))
- [ ] **Résumé PDF and authentic photo** (optional)
- [ ] **`CONTACT_EMAIL`,** without which `/contact` has no form, and optionally **Resend** for real delivery, then send yourself a test message ([§7](USER_GUIDE.md#7-configure-email-delivery-contact-form))
- [ ] **`ANTHROPIC_API_KEY`** with a provider spending limit, if you want live AI ([§8](USER_GUIDE.md#8-configure-optional-ai)); test one question in production
- [ ] **Push to GitHub** and confirm the first CI run passes; then make CI a required check for `main`
- [ ] **Deploy** with `NEXT_PUBLIC_SITE_URL` (your domain) and `NEXT_PUBLIC_ALLOW_INDEXING=true` on production only; run the post-deploy checks ([DEPLOYMENT.md §5](DEPLOYMENT.md#5-post-deploy-checks))
- [ ] Optional: submit the sitemap to Google Search Console; add uptime monitoring on `/api/lab/ping`
- [ ] Optional: decide on the Colophon case study (currently an unpublished draft)
- [ ] Open owner decision from ADR 0004: the first-load JavaScript budget for content pages (currently about 161–169 KB)

## 7. Remaining limitations

1. **Not deployed; CI not yet run remotely.** All results are from local runs on one Windows machine with Chrome.
2. **No real AI or email traffic tested.** Live modes are integration-tested with the providers mocked; test once with real keys after deployment.
3. **FlowPilot is at its 180 KB first-load budget** with no headroom; any growth needs a bundle check.
4. **Rate limits are per server instance** (in memory), which is weaker on serverless hosts. Provider spending limits remain the cost ceiling.
5. **CSP allows inline scripts** (required by static prerendering); external sources are blocked.
6. **Browser coverage:** Chromium only (desktop Chrome and a Pixel 7 profile). No real screen-reader session and no physical touch devices yet ([ACCESSIBILITY_AUDIT.md](ACCESSIBILITY_AUDIT.md)).
7. **No error tracking or analytics** configured; client errors go to the browser console only.
8. **Vitest under Git Bash on Windows** fails to start; use PowerShell, cmd or CI ([QA_REPORT.md §5](QA_REPORT.md)).
9. **Mobile LCP about 2.7–3.2 s** in Lighthouse's simulated slow 4G, dominated by framework JavaScript ([PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)).
