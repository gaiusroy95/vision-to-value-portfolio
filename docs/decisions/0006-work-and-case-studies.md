# 0006 — Work gallery and case-study architecture

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 4, case study engine (requested as "Phase 07: selected work and case study architecture")
- **Supersedes:** the case-study frontmatter in `SITE_ARCHITECTURE.md §3.2` (MDX bodies are deferred; typed records are enough for now).

## Decision

### Content model — `src/content/projects.ts`, types in `src/types/content.ts`

Each `Project` holds:
- **Identity:** name, tagline, kind, status, publication, categories, objectives, order, year and client.
- **Problem and solution:** problem, target users, contribution (role, team, responsibilities) and solution overview.
- **Engineering:** architecture (summary + components), key features, stack, decisions (decision · rationale · trade-off) and challenges (challenge · solution).
- **Evidence:** results (statement · metric · **source**), media (cover + gallery, image or video), links (repo / live / demo) and lessons learned.
- **Owner-only:** a `note` that is never rendered.

### Three independent axes, always shown together

| Axis | Values | Purpose |
|---|---|---|
| `kind` | `demonstration` · `commercial` · `open-source` | A personal demo never reads as client work. |
| `status` | `planned` · `in-progress` · `completed` | Unfinished work never reads as complete. |
| `publication` | `draft` · `verified` | Nothing unverified reaches production. |

### Visibility rules (`src/lib/content/projects.ts`)

| | Production | Development |
|---|---|---|
| Main gallery (/work, home) | verified **and completed** | + drafts, marked "Draft · not public" |
| "In development" list | verified, planned or in progress | same |
| `/work/[slug]` page | verified and not planned | + drafts (with a draft banner) |
| Sitemap | verified case studies, once `/work` is `live` | — |

### Integrity enforced at build time

The build fails on:
- a duplicate, reserved (`category`) or non-kebab-case slug;
- a result without a source;
- commercial work without a client record;
- completed work without features;
- a repo, live or demo link that isn't a real `https://` URL.

Empty sections are omitted; nothing is padded. A project with no measured results says so.

### Routes (all static)

- `/work`: heading, category filter, editorial gallery and the "In development" list.
- `/work/category/[category]`: one prerendered page per category. Filtering uses plain links, works without JavaScript, has shareable URLs and marks the current filter with `aria-current`. Empty categories are `noindex`.
- `/work/[slug]`: header, then the Fidelity Scale (Context F0 → Approach F1 → Build F2 → Value F3) with a sticky stage index. A footer adds related projects (scored by shared category ×2 + objective), previous/next navigation and a contact CTA with intent. Metadata includes a per-project title, description and canonical URL, `og:type=article`, keywords, and CreativeWork JSON-LD for verified work.
- **Cache Components specifics:**
  - `dynamicParams` isn't available, and `generateStaticParams` must return at least one param. It returns every slug, and the page calls `notFound()` for anything not routable.
  - `ensureStatic = "navigation"` makes unknown params wait for the full render, so they return a **real 404** instead of a 200 streamed shell. Verified: an unknown slug or category returns 404, and a draft slug in production returns 404.

### Visual system

- **Design plates:** typographic, procedural previews (ghosted project name, a per-slug grid, categories). They are labelled "Design plate · screenshots follow" and are never presented as screenshots. Completed work carries the lime Value Node. Real covers replace them automatically.
- **Gallery rhythm:** feature (panorama) → pair (7 + 4 columns, offset) → shifted single (9 columns) → reversed pair → …
- **Homepage Selected Work:** one feature plus an offset pair. Home section numbers are computed, so the section's absence leaves no gap.

### Records created

- **Six planned demonstrations:** Cortex (AI), FlowPilot (Automation), Maison (E-commerce), Orbit (SaaS), Finora (Mobile), Pulse (Infrastructure). Each is a `draft` + `planned` concept drafted from its name only, mapped to one business objective. Decisions, challenges, results and lessons are empty.
- **"From Vision to Value" (this site):** `draft` + `in-progress`, with real decisions from ADRs 0001–0004 and Lighthouse results with sources. Its contribution wording awaits owner confirmation.

## Consequences

- Production `/work` currently shows an honest empty state, and the homepage omits Selected Work. Both fill in automatically once a project is `verified` and `completed`.
- `/work` stays a `preview` route (noindex) until the first case study is published.
