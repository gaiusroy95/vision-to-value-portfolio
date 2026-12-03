# Site Architecture

> Defines information architecture, page hierarchy, content model, and technical architecture. The stack is **confirmed** in `docs/decisions/0001-stack.md` (Tailwind CSS v4, npm, `src/content/`), which supersedes the original recommendations where they differ.

---

## 1. Sitemap

```
/                         Home
/work                     Work index (case studies)
/work/[slug]              Case study
/lab                      Lab index (working experiments)
/lab/[slug]               Lab experiment
/expertise                What I build (capability clusters)
/approach                 How I work (Fidelity Scale process)
/about                    About + CV download (draft-gated)
/contact                  Contact / project enquiry
/colophon                 How this site is built (engineering proof)
/notes                    Writing (Phase 9, optional)
/notes/[slug]             Article
/privacy                  Privacy notice
/404                      Not found
```

Primary nav (ADR 0003): **Home · Work · Expertise · Lab · About · Contact**, each with a mono index (`00`–`05`); the current page shows the Value Node. Route status (`live` / `preview` / `planned`) in `src/config/navigation.ts` controls linking, the sitemap and indexing.
Footer: closing statement + CTA, Index (all linkable routes, incl. Approach, Colophon, Privacy once they exist), Elsewhere (valid professional links only), availability and email when configured.

---

## 2. Page Hierarchy & Section Specs

### 2.1 Home `/`
Goal: in 10 seconds, communicate *who, what, for whom, and where the proof is.*

| # | Section | Layout | Content |
|---|---|---|---|
| 1 | Hero | `offset-hero` + `full-bleed` Vector | Display-xl transformation headline; identity line ("Software, AI & Digital Product Engineer"); primary CTA "Start a project", secondary "See the work". The Vector resolves across the fold. |
| 2 | Proof index | `rail-content` | 3 selected case studies as `WorkIndexRow`s (or the Colophon case study + Lab items until real projects are verified). |
| 3 | How I work (ADR 0012) | five-stage tablist + "Resolution" visualisation | One sentence and the deliverables per stage, linking to `/approach`. |
| 4 | Expertise | `split-uneven` | Three clusters (Products · Intelligence · Foundations), plain-language, each linking to proof. |
| 5 | From the Lab | `rail-content` | One featured experiment, embedded and usable in place (lazy-loaded). |
| 6 | Closing contact (ADR 0014) | index + statement + opportunity rows | "Have a vision? Let's turn it into value." + five opportunity links (`/contact?type=…`) + "Start a conversation" + availability (verified only). The footer statement is hidden on this page. |

### 2.2 Work index `/work`
- Page title + one-line framing. Filter by capability (URL query param, `?capability=ai`), progressive enhancement (works without JS as links).
- List of `WorkIndexRow`s, sorted by `order` then date.
- Empty state (honest): "Case studies are being prepared. In the meantime, explore the Lab and this site's Colophon."

### 2.3 Case study `/work/[slug]`
Fixed narrative structure mapped to the Fidelity Scale:

| Section | Stage | Required content |
|---|---|---|
| Header | — | Title, one-sentence outcome, metadata rail: role, team size, timeline, platform, stack, links (live/repo where permitted) |
| Context | F0 Vision | Business, problem, constraints, who it was for |
| Approach | F1 Structure | Scope decisions, architecture diagram, data model, trade-offs |
| Execution | F2 Build | Key engineering work, integrations, testing, deployment; `EngineeringNote`s for depth |
| Outcome | F3 Value | `OutcomeStatement`s with sources; what's running now; what I'd do next |
| Footer | — | Next case study, contact CTA |

A vertical `Vector` rail tracks reading progress through the four stages (sticky on `lg`, inline labels on mobile).

### 2.4 Lab index `/lab` and experiment `/lab/[slug]`
*Updated by ADR 0010.* `/lab` is a live exhibition page: one numbered sequence of "wall labels" in two rooms, **Products** (01–06) and **Experiments** (07–09), generated from `src/content/lab.ts` (index, group, summary, medium, status, case study, notes). Each exhibit page starts with `LabIntro`; experiments render inside `ExperimentShell` (error boundary, restart, pause when hidden) and end with `ExperimentNotes` (*What it demonstrates · How it works · Concepts · Limitations*). Published exhibits are in the sitemap.

Launch experiments (see Roadmap for order):

| Slug | Name | Proves | Status label |
|---|---|---|---|
| `cortex` | **Cortex** (built, ADR 0007) | AI apps, retrieval with citations, streaming, abuse protection | `SIMULATION` by default; `LIVE AI` when configured |
| `flowpilot` | **FlowPilot** (built, ADR 0008) | Workflow automation, execution engines, state management, complex interactive UI | `SIMULATION` |
| `maison` | **Maison** (built, ADR 0009) | E-commerce: catalog, variants, cart and pricing, checkout flow | `SIMULATION` |
| `orbit` | **Orbit** (built, ADR 0009) | Business dashboards: data modelling, filtering, analytics, charts | `SAMPLE DATA` |
| `finora` | **Finora** (built, ADR 0009) | Mobile-first product design: budgets, transactions, financial charts | `SAMPLE DATA` |
| `pulse` | **Pulse** (built, ADR 0010) | Infrastructure monitoring, observability, incident response | `SIMULATION` (+ labelled real measurements) |
| `api-explorer` | **API Explorer** (built, ADR 0010) | API design, validation, error handling, latency; real local endpoints under `/api/lab/demo/*` | `LIVE` |
| `event-stream` | **Event Stream** (built, ADR 0010) | Real-time processing and visualisation; lazy-loaded canvas | `SIMULATION` |
| `procedural-geometry` | **Procedural Geometry** (built, ADR 0010) | Graphics programming, linear algebra; lazy-loaded canvas | `LIVE` |
| `brief-to-blueprint` | **Brief → Blueprint** | AI apps, agents, product scoping | `LIVE AI` |
| `schema-studio` | **Schema Studio** | Database architecture | `LIVE` (deterministic) + optional AI assist |
| `integration-pipeline` | **Pipeline Under Pressure** | APIs, webhooks, retries, idempotency, observability | `SIMULATION` |
| `site-telemetry` | **This Page, Measured** | Performance engineering, DevOps | `LIVE` (real Web Vitals + build metadata) |

- **Brief → Blueprint:** visitor describes an idea in plain language; an agent returns a structured MVP blueprint (problem statement, users, core features, data entities, integrations, risks, phased plan) validated against a JSON schema and rendered progressively through the four stages. Rate-limited, abuse-filtered, no storage of inputs by default. Includes a pre-generated **sample** for visitors who don't want to type.
- **Schema Studio:** define entities and relations in a small form or DSL; renders an ER diagram and PostgreSQL DDL with indexes and constraints; explains normalization choices.
- **Pipeline Under Pressure:** visualizes webhook → queue → worker → destination; visitor injects failures (timeouts, duplicates, rate limits) and watches retries with backoff, dead-letter handling and idempotency keys. Clearly labelled simulation; table view alternative.
- **This Page, Measured:** reads real LCP/CLS/INP from the visitor's own session (web-vitals), shows bundle sizes, commit hash and build time from CI.

### 2.5 Expertise `/expertise` (formerly "Capabilities") — *superseded by ADR 0005: six business objectives (Build my product · Make it intelligent · Automate my business · Grow my store · Improve my software · Scale my systems) plus eight technical disciplines; content in `src/content/expertise.ts`. The original cluster description below is kept for history.*
Three clusters, each: plain-language promise → typical problems solved → capabilities → typical deliverables → linked proof (case study/lab).

| Cluster | Capabilities |
|---|---|
| **Products** | Software engineering · Web applications · Mobile applications · SaaS & MVP development · E-commerce |
| **Intelligence** | AI-powered applications · Intelligent agents · Workflow automation |
| **Foundations** | API integrations · Database architecture · DevOps, CI/CD & cloud infrastructure |

No skill bars, ratings, or logo walls. Technologies appear only as plain text lists under "Typical stack" (draft-gated until verified).

### 2.6 Approach `/approach`
*Updated by ADR 0012.* Live. `/process` redirects here. Five stages (Vision, Blueprint, Build, Launch, Value) mapped onto the Fidelity Scale, each with activities, deliverables, decisions, a gate and real examples from published case studies (`src/content/process.ts`); the "Resolution" visualisation; a business challenge explorer built from `src/content/expertise.ts`; working principles from `src/content/assistant.ts`. Engagement terms and durations stay out until the owner verifies them.

*Original specification:* The Fidelity Scale as an engagement model: for each stage, *what happens, what you receive, how decisions are made, typical duration (draft)*. Plus working principles (communication cadence, documentation, handover, maintenance) and engagement types (project, MVP sprint, ongoing partnership, employment). All engagement terms draft-gated.

### 2.7 About `/about`
*Updated by ADR 0013.* Live. Sections render only with genuine content (computed numbering): philosophy, evidenced technical strengths, approach, experience timeline and education (verified entries only), working principles, collaboration, career direction, availability; résumé and portrait only when verified and the file exists. Homepage section 01 introduces it.

*Original specification:* Short narrative (draft), working principles, location/timezone & languages (draft), education/experience **only from verified fields**, CV download (draft-gated file), profile links. No portrait required. If added, treated as a neutral, ungimmicky photo.

### 2.8 Contact `/contact`
*Updated by ADR 0014.* Live. h1 is the transformation headline "Have a vision? Let's turn it into value."
- Form: opportunity type (full-time remote · long-term collaboration · freelance · startup product · AI & automation; preselected from `?type=` or `?intent=`), name, email, company (optional), project or job description, timeline (optional).
- Mode by configuration at request time: **deliver** (Resend; success only when the provider accepts), **mailto** (visitor's email app; says nothing was sent), **none** (form hidden, honest message).
- Shared validator (client + server), honeypot, time trap, same-origin and size checks, per-visitor and daily limits; nothing stored.
- Aside: availability and response time (verified only), email (from `CONTACT_EMAIL`), valid professional links (GitHub, LinkedIn, OnlineJobs.ph…), what happens next.

*Original specification:* Structured enquiry form with enquiry type (Project · MVP · Partnership · Employment · Other), budget range, timeline and message; server-side validation, honeypot + rate limiting, transactional email; direct email fallback.

### 2.9 Colophon `/colophon`
The site as case study #0: stack, architecture diagram, design system summary, performance budgets and current measurements, accessibility statement, open-source credits (fonts, libraries), link to repository (if public; draft).

---

### 2.9 Portfolio assistant (global, ADR 0011)
Header launcher → lazy-loaded dialog → `POST /api/assistant`. Knowledge base built from verified content in `src/content/*` (projects, expertise, lab, profile, `assistant.ts` method passages). Local search mode by default; optional grounded AI mode.

## 3. Content Model

All content lives in-repo as typed data and MDX, validated at build time (schema validation fails the build).

```
src/config/
  site.ts                    # Brand name, identity, description, URL, locale
  navigation.ts              # Routes, primary/footer nav, `ready` flags, live routes
  env.ts / env.server.ts     # Zod-validated public / server-only environment
src/content/
  profile.ts                 # Personal facts, availability, professional links: Field<T> (draft | verified)
  copy.ts                    # Shared interface copy (nav, footer, availability, preview pages)
  capabilities.ts            # Clusters & capabilities
  projects.ts                # Case-study metadata registry
  lab.ts                     # Lab experiment registry
  work/<slug>/index.mdx      # Case study bodies (Phase 4)
  lab/<slug>/index.mdx       # Experiment write-ups (Phase 5)
  notes/<slug>.mdx           # Articles (later)
src/types/content.ts         # Field<T>, ProjectMeta, LabExperimentMeta, …
src/lib/content/fields.ts    # draft()/verified()/resolveField()/collectDrafts()
```

### 3.1 Draft/verified field type

```ts
type Status = 'draft' | 'verified';
type Field<T> = { value: T; status: Status; note?: string };
```

### 3.2 Case study frontmatter (schema) — *superseded by ADR 0006: typed `Project` records in `src/content/projects.ts` (kind · status · publication, full case-study fields, build-time integrity checks). Routes: `/work`, `/work/category/[category]`, `/work/[slug]`. The original schema below is kept for history.*

```yaml
title: string
slug: string
summary: string              # one-sentence outcome
status: draft | verified     # entire case study gated
order: number
year: number
role: string
team: string                 # e.g. "Solo" / "2 engineers + designer"
timeline: string
capabilities: [products|intelligence|foundations sub-ids]
stack: string[]
links: { live?: url, repo?: url }
confidential: boolean        # if true, client name anonymized
outcomes: [{ statement: string, metric?: string, source: string }]
cover: { src, alt }
```

---

## 4. Recommended Technical Architecture

| Concern | Choice | Rationale |
|---|---|---|
| Framework | **Next.js (App Router) + React + TypeScript (strict)** | Static generation for content, server routes for Lab AI and contact; widely recognized by target employers |
| Styling | **Tailwind CSS v4 with system-only `@theme` tokens** (defaults cleared) | Zero runtime; owner-requested; token enforcement at compile time (ADR 0001) |
| Content | MDX + a typed content layer (e.g. Velite) with Zod schemas | Build-time validation, type-safe content |
| Motion | Native CSS (incl. scroll-driven animations) + a small motion library only where CSS can't (e.g. Motion One) | Minimal JS |
| AI (Lab) | Anthropic Claude API via server route; streaming; structured output validated with Zod | Real, inspectable AI engineering |
| Rate limiting | Edge KV / Upstash-style token bucket per IP + global daily cap | Cost and abuse control |
| Email | Transactional provider (e.g. Resend) | Contact form delivery |
| Images | `next/image`, AVIF/WebP, explicit dimensions | CLS/LCP budgets |
| Syntax highlighting | Shiki at build time | No client JS |
| Analytics | Privacy-friendly, cookieless (e.g. Plausible or Vercel Web Analytics) | No consent banner required; respects audience |
| Testing | Vitest + Testing Library, Playwright, axe-core, Lighthouse CI | See Quality Standards |
| CI/CD | GitHub Actions → Vercel (preview per PR, production on `main`) | |
| Package manager | npm | Owner-requested (ADR 0001) |

### 4.1 Source layout

```
src/
  app/                  # Routes, metadata routes (robots, sitemap, icon), error/not-found
  components/
    ui/                 # Primitives: Button, Link, Tag, DraftMarker, form fields…
    layout/             # SiteHeader, Navigation (desktop + mobile dialog), SiteFooter, SkipLink, Grid/Container, ProfileMeta
    brand/              # BrandMark (V/V.), Wordmark, BrandLockup
    sections/           # Page-level compositions (Hero, Proof index, PreviewPageIntro…)
    motion/             # Signature motion components (Vector Resolve…)
  features/<name>/      # Self-contained features (lab/<slug>, contact): UI, server, engine, tests
  lib/                  # Utilities: content fields, metadata, server helpers, utils
  content/              # Typed content registries + MDX (see §3)
  config/               # Site, navigation, environment
  types/                # Shared types
  styles/               # tokens.css (Tailwind @theme), globals.css
public/                 # Static assets
tests/                  # E2E / cross-cutting tests (Playwright + axe)
docs/                   # Strategy & decisions
scripts/                # Build guards (check-tokens.mjs)
```

Import alias: `@/*` → `src/*` (e.g. `@/config/site`, `@/components/ui/DraftMarker`).

### 4.2 Rendering strategy

- All content pages: **static (SSG)**. Revalidated on deploy.
- Lab AI and contact: **server route handlers**, Node runtime, secrets server-only.
- Lab UIs: client components loaded as islands, lazy-loaded below the fold.
- Site works with JavaScript disabled for all reading paths; Lab shows its sample output and explanation.

### 4.3 SEO & sharing

- Per-page title/description, canonical URLs, Open Graph images generated at build in brand style (dark, Vector, title).
- JSON-LD: `Person` (draft-gated fields excluded until verified), `WebSite`, `CreativeWork` for case studies, `BreadcrumbList`.
- `sitemap.xml`, `robots.txt`, RSS for Notes.

### 4.4 Internationalization

English at launch. Architecture keeps strings in content files (no hard-coded copy in components) so a second locale can be added later via `/[locale]` routing without refactors.
