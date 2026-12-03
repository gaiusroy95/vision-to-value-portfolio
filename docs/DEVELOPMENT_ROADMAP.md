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
- [x] Self-hosted fonts via `next/font` (superseded in Phase 2 by ADR 0002).
- [x] Zod-validated env (`src/config/env.ts`, `env.server.ts`), `.env.example`.
- [x] Centralized config/content: `src/config/{site,navigation}.ts`, `src/content/{profile,capabilities,projects,lab}.ts` with draft/verified fields.
- [x] Root metadata, robots (noindex until `NEXT_PUBLIC_ALLOW_INDEXING=true`), sitemap, icon, `error`, `global-error`, `not-found`.
- [x] Temporary homepage (dev-only draft report).
- **Carried into Phase 2:** contrast test suite (Vitest), Husky + lint-staged, Conventional Commit linting, GitHub Actions CI, Vercel previews, `/dev/tokens` page, Lighthouse baseline.

## Phase 2 — Design System & Components 🟡 *(design system delivered as "Phase 03")*
- [x] Palette & typography revision (ADR 0002): Space Grotesk / Inter / JetBrains Mono, self-hosted via `@fontsource-variable`.
- [x] Semantic tokens, fluid type, spacing, containers, grid, borders/radius, focus, Paper surface (`tokens.css`).
- [x] Motion system: duration/easing tokens, transition presets, signature keyframes, CSS scroll reveal, reduced-motion handling, `useReducedMotion`.
- [x] Interaction-state variants (`is-hover`, `is-active`, `is-disabled`, `data-force`).
- [x] Components: Button/ButtonLink, TextLink, Heading/Text/Label/Idea/Outcome, SectionHeading, Tag/TagList, Divider, StatusIndicator/LabStatus, StageGlyph/StageLabel, ValueNode, Vector, Reveal, Container, Grid/Col, Section.
- [x] Dev-only preview at `/dev/design-system` (404 in production).
- [x] Responsive check at 360/390/768/1280/1440 (Playwright + local Chrome): no overflow, no console errors; skip link first Tab stop.
- [x] Vitest and Playwright set up (Phase 08).
- [ ] **Remaining:** Testing Library + axe tests for every component, contrast assertions in CI, Playwright e2e suite in `tests/`, Husky + lint-staged, commit linting, GitHub Actions CI, Vercel previews, Lighthouse baseline.
- [ ] Navigation chrome (SiteHeader, MobileNav, SiteFooter) moves to Phase 3 with the real pages.
- **Exit:** every component has unit + axe tests; keyboard-tested; renders correctly at 320/768/1024/1440px.

## Phase 3 — Global Layout, Core Pages & Content Layer 🟡
- [x] **Global layout & navigation** *(delivered as "Phase 04", ADR 0003)*: V/V. brand mark, wordmark and favicon; sticky editorial header with indexed nav and Value Node active state; accessible mobile menu (native `<dialog>`); skip link; page-enter transition; closing-statement footer; configurable availability, email and professional links (invalid destinations hidden); route status `live`/`preview`/`planned`; honest preview pages for all primary routes; token guard (`npm run lint:tokens`).
- [ ] Typed content layer (MDX + Zod schemas), draft gating, build-time validation.
- [x] **Homepage hero** *(delivered as "Phase 05", ADR 0004)*: transformation headline, Canvas 2D Resolution artwork with static SVG fallback, pointer tilt, stage caption, metadata strip. Desktop Lighthouse 100; mobile 92–94 (site-wide framework baseline, see ADR 0004).
- [x] **Business capabilities & expertise** *(delivered as "Phase 06", ADR 0005)*: six business objectives + eight technical disciplines in typed content; homepage expertise index; live `/expertise` page with rotating editorial layouts and per-objective CTAs.
- [ ] Remaining home sections (proof index, Fidelity Scale, Lab feature).
- [ ] Owner: verify technology lists in `src/content/expertise.ts`.
- [ ] Pages: Approach, About, Contact (UI only), Colophon, Privacy. Flip each route to `live` when complete. (Expertise is live.)
- SEO foundation: metadata, OG image generation, sitemap, robots, JSON-LD (verified fields only).
- **Exit:** all pages complete with draft-marked copy; no layout invented outside the design system; Lighthouse ≥ 95.

## Phase 4 — Case Study Engine 🟡 *(architecture delivered as "Phase 07", ADR 0006)*
- [x] Typed project model, visibility rules, build-time integrity checks.
- [x] /work gallery with static category filtering, /work/[slug] case studies (Fidelity Scale structure), related + adjacent navigation, per-project metadata and JSON-LD.
- [x] Homepage Selected Work (hidden until verified, completed work exists).
- [x] Draft records: 6 planned demonstrations (Cortex, FlowPilot, Maison, Orbit, Finora, Pulse) + this site (in progress).
- [ ] Owner: confirm or rewrite each concept; build the demonstrations; add screenshots; verify the first case study and set /work to `live`.
- [ ] Optional: MDX long-form bodies, OG images per project.
- Work index with `WorkIndexRow`s and capability filtering (works without JS).
- Case study template with Fidelity-stage sections, scroll-linked `Vector` rail, `SpecTable`, `OutcomeStatement` (source enforced), `EngineeringNote`, `Figure`, `CodeBlock`.
- Colophon written up as case study #0.
- Image pipeline (AVIF/WebP, blur placeholders, explicit sizes).
- **Exit:** at least the Colophon case study published; template validated with one more real (verified) case study when the owner provides it.

## Phase 5 — Lab Experiments 🟡
- [x] **Cortex** *(delivered as "Phase 08", ADR 0007)*: AI knowledge workspace at /lab/cortex with a labelled simulation and optional live AI mode, case study at /work/cortex, Vitest + Playwright test suites.
- [x] **FlowPilot** *(delivered as "Phase 09", ADR 0008)*: visual workflow editor at /lab/flowpilot over a framework-free deterministic engine; three workflows with synthetic scenarios; case study at /work/flowpilot.
- [x] **Maison, Orbit, Finora** *(delivered as "Phase 10", ADR 0009)*: storefront, business dashboard and mobile-first finance demonstrations with scoped product identities, shared chart components, axe accessibility checks in Playwright, and case studies.
- [x] **Engineering laboratory** *(delivered as "Phase 11", ADR 0010)*: `/lab` exhibition page (live), Pulse (synthetic telemetry, failure injection, incidents, real measurements), API Explorer (real local demo endpoints), Event Stream and Procedural Geometry (lazy-loaded canvas), experiment shell and notes.
- [x] **Portfolio assistant** *(delivered as "Phase 12", ADR 0011)*: header launcher and dialog, local portfolio search by default, optional grounded AI answers, rule-guarded personal facts, injection defences, rate and cost limits.
- [x] **Methodology** *(delivered as "Phase 13", ADR 0012)*: homepage "How I work" section, `/approach` (live; `/process` redirects), five stages with the Resolution visualisation, real examples, business challenge explorer.
- [x] **About** *(delivered as "Phase 14", ADR 0013)*: `/about` (live) with evidenced strengths and content-gated personal sections, editorial career timeline, résumé/portrait gated on verified fields and real files, homepage introduction.
Build in this order (highest proof per effort first):
1. **This Page, Measured:** web-vitals + build metadata from CI.
2. **Brief → Blueprint:** Claude API server route, streaming, Zod-validated structured output, rate limiting (per-IP + global daily cap), input length limits, prompt-injection-aware system prompt, sample output fallback, no input persistence by default.
3. **Schema Studio:** deterministic DSL → ER diagram + PostgreSQL DDL; optional AI assist.
4. **Pipeline Under Pressure:** simulation engine (pure, unit-tested) + visualization + table alternative.
- Each experiment: `LabFrame`, honest status label, "How it works", engineering notes, tests, and a usable no-JS/sample state.
- **Exit:** each experiment passes a11y and performance budgets on its own route; AI route has cost alerts and abuse tests.

## Phase 6 — Contact & Integrations
- [x] **Contact** *(delivered as "Phase 15", ADR 0014)*: `/contact` (live) with deliver / mailto / none modes by configuration, shared validator, honeypot, time trap, rate and daily limits, Resend delivery that never reports a false success, homepage closing section, unit, integration and e2e tests (including axe).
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
