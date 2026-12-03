# CLAUDE.md — From Vision to Value

Personal portfolio for a **Software, AI & Digital Product Engineer**. Brand: **From Vision to Value**.
Creative concept: **"Resolution"**. Ideas arrive in low resolution and are engineered into precise, running products.

## Read before any work

These documents are binding. Read the ones relevant to the task **before** writing code or copy:

| Doc | Governs |
|---|---|
| [docs/BRAND_STRATEGY.md](docs/BRAND_STRATEGY.md) | Positioning, audience, the Resolution concept, Fidelity Scale, Vector, Value Node, voice, integrity policy |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Color, typography, spacing, grid, motion, components, responsive, accessibility |
| [docs/SITE_ARCHITECTURE.md](docs/SITE_ARCHITECTURE.md) | Sitemap, page specs, content model, tech stack, source layout |
| [docs/CONTENT_STRATEGY.md](docs/CONTENT_STRATEGY.md) | Voice, messaging, page copy, case study rules, **draft field config** |
| [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) | Phases, scope and exit criteria |
| [docs/QUALITY_STANDARDS.md](docs/QUALITY_STANDARDS.md) | Definition of done, a11y, performance budgets, security, launch checklist |
| [docs/FINAL_RELEASE_REPORT.md](docs/FINAL_RELEASE_REPORT.md) | Phase 21 readiness audit: verified features, remaining owner tasks |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) · [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Owner instructions (content, email, AI, screenshots) and deployment; keep them accurate when behaviour changes |
| [docs/QA_REPORT.md](docs/QA_REPORT.md) | Phase 19 test inventory, security review, fixed issues, limitations |
| [docs/PERFORMANCE_REPORT.md](docs/PERFORMANCE_REPORT.md) | Phase 18 Lighthouse baseline/final results, SEO crawl, limitations |
| [docs/ACCESSIBILITY_AUDIT.md](docs/ACCESSIBILITY_AUDIT.md) | Phase 17 motion/responsive/a11y audit: method, fixes, open limitations |
| [docs/DESIGN_REVIEW.md](docs/DESIGN_REVIEW.md) | Latest visual audit: findings, fixes made, open limitations |
| [docs/decisions/](docs/decisions/) | Accepted decision records. These supersede earlier doc text where they differ |

Current phase: **Phase 3 in progress: global layout & navigation (ADR 0003), homepage hero (ADR 0004) expertise (ADR 0005) the work/case-study architecture (ADR 0006) the Cortex (ADR 0007), FlowPilot (ADR 0008), Maison/Orbit/Finora (ADR 0009) Lab products and the engineering laboratory (`/lab` exhibition, Pulse, API Explorer, Event Stream, Procedural Geometry; ADR 0010) the portfolio assistant (ADR 0011) the five-stage methodology (homepage section + `/approach`, ADR 0012) the About page with homepage introduction (ADR 0013) the contact page with homepage closing section (ADR 0014), the design review the Phase 17 motion/responsive/accessibility pass, Phase 18 performance & SEO (social cards, structured data, sitemap) and Phase 19 QA & security review (security headers, 286 unit/integration + 262 e2e tests), Phase 20 CI and Phase 21 release audit delivered. Release-ready pending owner configuration (docs/FINAL_RELEASE_REPORT.md §6). Next: remaining home sections and the content layer. CI: `.github/workflows/ci.yml` (Phase 20; not yet run remotely, no remote configured). Open owner decision: JS budget (ADR 0004).** Update this line when a phase completes.

**Next.js 16 has breaking API changes.** Before using any framework API, read the relevant guide in `node_modules/next/dist/docs/` (see [AGENTS.md](AGENTS.md)).

## Non-negotiable rules

1. **Follow the established creative direction.** Do not introduce new visual concepts, fonts, colors, layouts or animation styles outside `DESIGN_SYSTEM.md`. If something genuinely needs to change, write a decision record in `docs/decisions/NNNN-short-title.md` (context, options, decision, consequences), update the affected doc, and only then implement.
2. **Tokens only.** No raw hex values, font sizes, spacing, radii or durations in components. Use the Tailwind token utilities generated from `src/styles/tokens.css` (`bg-bg`, `text-fg-muted`, `text-display-l`, `font-display`…). Never use arbitrary values (`text-[37px]`, `bg-[#abc]`); reference a token with `(--token)` syntax if needed. Tailwind's default palette/scales are intentionally removed. Don't re-add them.
3. **Accent scarcity.** Lime (`--accent-value`) means *value*: the Value Node, the primary CTA, active state. Blue (`--accent-signal`) means *signal/structure*: links, focus, interaction. Never decorative. Never lime on ivory.
4. **Strictly avoid:** purple/multi-stop gradients, glassmorphism, glows, bento/equal-tile card grids, skill percentage bars, generic developer illustrations, stock imagery, logo walls, fake testimonials, decorative/looping animation, scroll-jacking, cursor followers.
5. **Truthful content only.** Never invent employers, clients, projects, testimonials, metrics, years of experience, awards, or contact details. Verified facts are listed in `CONTENT_STRATEGY.md §6.1`; everything else is a **draft field** in `src/content/profile.ts` (`draft(...)`) or a `[[DRAFT: ...]]` marker in prose. Read fields through `resolveField()` / `verifiedValue()` from `@/lib/content/fields`. Drafts render with `DraftMarker` in development and must never render in production.
6. **Accessibility is a requirement, not a phase.** WCAG 2.2 AA, keyboard operability, visible focus, reduced-motion fallbacks, semantic HTML, in every change.
7. **Performance budgets** in `QUALITY_STANDARDS.md §3` are hard limits.
8. **Proof over claims.** New capability copy must link to evidence (case study, Lab experiment, or Colophon).
9. **Lab honesty.** Each experiment shows a status label: `LIVE AI`, `LIVE`, `SIMULATION`, or `SAMPLE DATA`.
10. **Privacy.** Never hard-code the owner's personal email or other personal details in source. Use configuration/environment variables.

## Working conventions

- Stack (ADR 0001): Next.js 16 App Router + TypeScript strict + Tailwind CSS v4 (system-only `@theme`) + Zod, **npm**. MDX content arrives in Phase 4.
- Source layout: see `SITE_ARCHITECTURE.md §4.1`. Import via `@/*` → `src/*`.
- Single sources of truth: brand → `src/config/site.ts`; routes & nav → `src/config/navigation.ts` (route status `planned` → `preview` → `live`; only `live` routes enter the sitemap; never hard-code nav links); shared UI copy → `src/content/copy.ts`; personal facts, links, availability → `src/content/profile.ts`; capabilities (business objectives + technical disciplines) → `src/content/expertise.ts`; projects → `src/content/projects.ts` (read them only through `src/lib/content/projects.ts`; never show unfinished or draft work as completed); Lab → `src/content/lab.ts`; env → `src/config/env.ts` / `env.server.ts` (add new vars to `.env.example` too).
- Copy lives in `src/content/`, not inside components.
- About (ADR 0013): read personal facts only via `buildAboutModel()`; sections render only with genuine content; résumé and portrait need a verified field AND a real file in `/public` (`publicFile()`). Never add experience, education or a photo that the owner hasn't supplied.
- Contact (ADR 0014): the mode (deliver / mailto / none) comes from configuration only; report success only on the provider's acceptance; validate with `validateContact()` on both sides; never store submissions or return the inbox or key; the footer statement is hidden on pages with their own contact close (`HideOnPaths`).
- Global layout (header, mobile menu, footer, skip link, page-enter) is complete. Don’t rebuild it per page. Pages render inside `<main>` and start with their own `<h1>`. Professional links and availability are configuration only (`src/content/profile.ts`); components must use `resolveProfessionalLinks()` / `resolveAvailability()`, never raw profile data.
- The brand mark (`BrandMark`, V/V.) is fixed: don’t recolor, redraw or animate it.
- The hero artwork (`src/features/hero/`) is the site's only choreographed animation. Don't add other canvas/WebGL effects, and keep the geometry module the single source for both renderers. Exception (ADR 0010): Lab experiments may draw on Canvas 2D when the drawing *is* the demonstration: user-controlled, lazy-loaded, paused when not visible, no auto-play, reduced-motion aware.
- Lab exhibits: register in `src/content/lab.ts` (index, group, status, notes); wrap experiments in `ExperimentShell`, give them Pause/Reset, and render `ExperimentNotes`. Label every number as simulated or measured.
- Build UI only from `@/components/ui` and `@/components/layout` primitives and the state variants in `globals.css` (`is-hover`, `is-active`, `is-disabled`). Every new or changed component must be added to the dev-only preview `/dev/design-system` with all its states.
- Motion: use `transition-feedback` / `transition-state`, the `animate-*` signature tokens, `<Reveal>`, and `useReducedMotion()` for any JS motion. Nothing may animate under reduced motion.
- SEO (Phase 18): every page sets metadata through `createPageMetadata()` (unique title + description, canonical path). Structured data only through `@/lib/seo/jsonld` (`JsonLd` escapes `<`); only verified facts: no `Person`, author, clients or ratings until the owner verifies them. Sharing cards come from `opengraph-image.tsx` / `twitter-image.tsx` via `renderOgCard()` (colors parsed from `tokens.css`, fonts in `src/assets/og-fonts`). Measure performance with Lighthouse against a production build; record numbers only from real runs (`docs/PERFORMANCE_REPORT.md`).
- Security (Phase 19): security headers and CSP live in `next.config.ts`; keep `connect-src`/`script-src` at `'self'` (no third-party scripts). Links that arrive from storage or the network must pass `isInternalPath()` (`@/lib/utils/safe-href`). New API routes: same-origin check, body-size limit, schema validation, rate limit, generic error bodies; add them to `tests/e2e/security.spec.ts`.
- Secrets only in `env.server.ts` (guarded by `server-only`); never read `process.env` directly in components.
- Conventional Commits (`feat:`, `fix:`, `content:`, `docs:`, `chore:`…). Small PRs.
- CI (Phase 20): `.github/workflows/ci.yml` runs lint, format, tokens, typecheck, Vitest, build and Playwright on pushes/PRs to `main`, with `contents: read` only and no secrets. Keep it secret-free: features that need keys must work in demo mode for CI. The build uses `npm run build:e2e` (keys empty, `CONTACT_EMAIL=hello@portfolio.test`) to match the e2e servers; use the same locally, since `npm run build` loads real keys from `.env`. Deployment: Vercel (docs/DEPLOYMENT.md), no `vercel.json`; Node pinned to 24.x via `engines`. Don't claim CI passed without a real remote run.
- Published results in `src/content/projects.ts` must be re-measured and re-dated when the code they describe changes (Phase 21 found stale test counts and bundle sizes). Re-capture covers with `npm run capture:covers`.
- Tests: `npm test` (Vitest: `tests/unit`, `tests/integration`) and `npm run test:e2e` (Playwright, local Chrome, production build). Pure logic gets unit tests; route handlers get integration tests with external SDKs mocked; user flows get e2e tests. Report only metrics produced by a recorded test run.
- Lab product frames: a demo may carry its own identity only inside a `data-product` frame (`tokens.css`, ADR 0009); the portfolio chrome around it is never themed. Charts come from `src/components/charts/` (single hue, tooltip, table view).
- Accessibility tests: e2e specs run axe (`@axe-core/playwright`) in each important UI state. New routes must be added to `ROUTES` in `tests/e2e/accessibility.spec.ts` (axe, one h1, no skipped levels, no overflow). Supported widths: 320–1920px.
- Client bundles: don't import `zod` (or other heavy libraries) into client components; Lab pages have a 180 KB budget (ADR 0008). Keep schemas server-side or in separate modules from shared constants.
- Portfolio assistant (ADR 0011): answers only from `buildKnowledge()` (verified content only, never drafts). Personal facts, availability, contact and injection attempts are answered by rule and never reach a model. New content becomes answerable automatically; add method claims only to `src/content/assistant.ts` and only if verifiable.
- AI features: never present simulated output as AI; keys only via `env.server.ts`; validate and size-limit every request; keep rate/cost limits (see `src/app/api/cortex/route.ts`).
- Before finishing a task, run `npm run verify` (format check, lint, typecheck, build), the Definition of Done checklist (`QUALITY_STANDARDS.md §1`) and the Design Fidelity Review (§6) for UI changes.

## Vocabulary

- **Fidelity Scale:** F0 Vision (○) → F1 Structure (⊕) → F2 Build (□) → F3 Value (■).
- **Methodology (ADR 0012):** five stages, Vision (F0) → Blueprint (F1) → Build (F2) → Launch (F2) → Value (F3); content in `src/content/process.ts`, examples only from verified projects.
- **Vector:** signature line, loose stroke resolving into an orthogonal path ending at the Value Node. One animated Vector per page, max.
- **Value Node:** the solid lime square. Scarce by design.
- **Transformation headline:** `<Idea>` (Space Grotesk Light, muted) + `<Outcome>` (Medium, full ivory). Max once per page.
- **Paper surface:** inverse ivory surface for long-form reading.
- **V/V.:** the monogram. Light vision V → solid value V → lime full stop.
- **Route status:** `live` (complete, indexed), `preview` (honest in-preparation page, noindex), `planned` (never linked).
