# Development Roadmap

> Phased plan. Each phase ends with its **exit criteria** met and checked against `QUALITY_STANDARDS.md`. Every phase must follow the creative direction in `BRAND_STRATEGY.md` and `DESIGN_SYSTEM.md`. Deviations require a decision record (`docs/decisions/NNNN-title.md`).

---

## Phase 0 — Strategy & Foundations ✅ *(this phase)*
- Creative concept exploration and selection ("Resolution").
- Brand strategy, design system, site architecture, content strategy, roadmap, quality standards, `CLAUDE.md`.
- **No application code.**

## Phase 1 — Project Scaffold & Architecture ✅ *(delivered as "Phase 02")*
- [x] Stack confirmed in `docs/decisions/0001-stack.md`: Next.js 16 App Router, TS strict, **Tailwind CSS v4**, **npm**.
- [x] ESLint + Prettier (Tailwind class sorting), TypeScript strict, `.editorconfig`, scripts: `lint`, `format`, `typecheck`, `check`, `verify`.
- [x] `src/styles/tokens.css` implementing every token from `DESIGN_SYSTEM.md` as Tailwind `@theme` (defaults cleared).
- [x] Self-hosted fonts via `next/font` (Newsreader, Schibsted Grotesk, IBM Plex Mono).
- [x] Zod-validated env (`src/config/env.ts`, `env.server.ts`), `.env.example`.
- [x] Centralized config/content: `src/config/{site,navigation}.ts`, `src/content/{profile,capabilities,projects,lab}.ts` with draft/verified fields.
- [x] Root metadata, robots (noindex until `NEXT_PUBLIC_ALLOW_INDEXING=true`), sitemap, icon, `error`, `global-error`, `not-found`.
- [x] Temporary homepage (dev-only draft report).
- **Carried into Phase 2:** contrast test suite (Vitest), Husky + lint-staged, Conventional Commit linting, GitHub Actions CI, Vercel previews, `/dev/tokens` page, Lighthouse baseline.

## Phase 2 — Signature Elements & Component System
- First: the Phase 1 carry-overs above (test runner, CI, hooks, contrast tests).
- `StageGlyph`, `StageLabel`, `ValueNode`, `Vector` (hero, divider, rail) with reduced-motion handling.
- Typography primitives incl. `Display` transformation split.
- Layout primitives implementing the five named composition patterns.
- Navigation (header, mobile nav, skip link, footer), Button, Link, Tag, Form fields, StatusMessage, DraftMarker.
- Dev-only component gallery route (`/dev/components`) excluded from production.
- **Exit:** every component has unit + axe tests; keyboard-tested; renders correctly at 320/768/1024/1440px.

## Phase 3 — Core Pages & Content Layer
- Typed content layer (MDX + Zod schemas), draft gating, build-time validation.
- Pages: Home, Capabilities, Approach, About, Contact (UI only), Colophon, Privacy, 404.
- SEO foundation: metadata, OG image generation, sitemap, robots, JSON-LD (verified fields only).
- **Exit:** all pages complete with draft-marked copy; no layout invented outside the design system; Lighthouse ≥ 95.

## Phase 4 — Case Study Engine
- Work index with `WorkIndexRow`s and capability filtering (works without JS).
- Case study template with Fidelity-stage sections, scroll-linked `Vector` rail, `SpecTable`, `OutcomeStatement` (source enforced), `EngineeringNote`, `Figure`, `CodeBlock`.
- Colophon written up as case study #0.
- Image pipeline (AVIF/WebP, blur placeholders, explicit sizes).
- **Exit:** at least the Colophon case study published; template validated with one more real (verified) case study when the owner provides it.

## Phase 5 — Lab Experiments
Build in this order (highest proof per effort first):
1. **This Page, Measured:** web-vitals + build metadata from CI.
2. **Brief → Blueprint:** Claude API server route, streaming, Zod-validated structured output, rate limiting (per-IP + global daily cap), input length limits, prompt-injection-aware system prompt, sample output fallback, no input persistence by default.
3. **Schema Studio:** deterministic DSL → ER diagram + PostgreSQL DDL; optional AI assist.
4. **Pipeline Under Pressure:** simulation engine (pure, unit-tested) + visualization + table alternative.
- Each experiment: `LabFrame`, honest status label, "How it works", engineering notes, tests, and a usable no-JS/sample state.
- **Exit:** each experiment passes a11y and performance budgets on its own route; AI route has cost alerts and abuse tests.

## Phase 6 — Contact & Integrations
- Contact form server action: validation (Zod), honeypot, rate limit, transactional email, auto-acknowledgement (optional), error states.
- Privacy-friendly analytics; conversion events (CTA clicks, form submit) without personal data.
- **Exit:** end-to-end tested form; privacy notice reflects actual data handling.

## Phase 7 — Hardening
- Full accessibility audit (automated + manual screen reader: VoiceOver, NVDA; keyboard-only; 200% zoom; forced colors).
- Performance tuning to budgets; bundle analysis.
- Security headers (CSP, HSTS, Referrer-Policy, Permissions-Policy), dependency audit, secret scanning.
- Cross-browser/device testing (latest 2 versions of Chrome, Safari, Firefox, Edge; iOS Safari; Android Chrome).
- Content proofreading; draft report must be empty for public routes.
- **Exit:** all items in `QUALITY_STANDARDS.md §8 Launch Checklist` pass.

## Phase 8 — Launch
- Domain, DNS, HTTPS; production env vars; monitoring and uptime checks; error tracking.
- Search Console submission.
- **Exit:** production live, monitored, zero critical errors in first 72h.

## Phase 9 — Iteration (ongoing)
- Add verified case studies as they become available.
- Notes (articles) section.
- Optional Paper/light theme toggle, second locale.
- Quarterly review of performance, accessibility, and content freshness.

---

## Dependencies on the Owner

| Needed | Blocks |
|---|---|
| Verified personal fields (§6.2 Content Strategy) | About, Contact details, JSON-LD, footer links |
| Verified case study material + publishing permission | Phase 4 beyond Colophon |
| Domain name | Phase 8 |
| Anthropic API key + spending limit | Brief → Blueprint (Phase 5) |
| Email provider account | Phase 6 |
| Decision: public or private repository | Colophon "source" link |
