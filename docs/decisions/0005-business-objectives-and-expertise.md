# 0005 — Capabilities as business objectives

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 3 (requested as "Phase 06: business capabilities and expertise")
- **Supersedes:** the three capability clusters (Products · Intelligence · Foundations) in `SITE_ARCHITECTURE.md §2.5` and `src/content/capabilities.ts`.

## Context

Phase 0 grouped capabilities by *technology area*. The owner asked for them to be organized around **business objectives**: what a client wants to achieve. A secondary technical layer should cover eight disciplines.

## Decision

1. **Six objectives** (owner-provided, first person, client's point of view):

   | # | Objective | Owner scope |
   |---|---|---|
   | 01 | Build my product | SaaS platforms, MVPs, web and mobile applications |
   | 02 | Make it intelligent | AI agents, RAG, conversational AI, intelligent systems |
   | 03 | Automate my business | Business workflows, API integrations, data processing |
   | 04 | Grow my store | Shopify, e-commerce, custom commerce experiences |
   | 05 | Improve my software | Modernization, performance, reliability, maintenance |
   | 06 | Scale my systems | Backend architecture, databases, cloud, DevOps |

   Each objective has a promise, problems addressed, offers, approaches (title + one-line detail), deliverables, related projects and Lab experiments (by slug), and a contact CTA label.

2. **Eight technical disciplines:** Frontend, Backend, AI, Automation, E-commerce, Data, Infrastructure and Quality Engineering. Each has a focus line, scope areas, the objectives it supports and a list of technologies.

3. **Single typed source:** `src/content/expertise.ts`, with types in `src/types/content.ts` (`BusinessObjective`, `TechGroup`, `ObjectiveId`). UI components never contain capability copy. Numbering is derived from list position.

4. **Integrity:**
   - **Technologies are draft fields.** The owner's verified stack is not yet known, so suggested lists render only in development (with a "Draft · verify" marker) and never in production. Flip each group to `verified([...])` once confirmed.
   - No skill levels, percentages, years, client names or metrics.
   - "Related work" shows only **verified** projects and **published** Lab experiments. Until those exist, it states honestly that case studies are being prepared and links to `/work`.

5. **Actionable:** every objective ends with a contact CTA, `/contact?intent=<objective-id>` (the Phase 6 enquiry form will preselect the intent), plus related-work links when available. Homepage rows link to `/expertise#<objective-id>`, and tech rows link to the objectives they support.

6. **Layout:** no repeated cards. Objective sections rotate through three editorial compositions (statement → split → ledger); ledger sections use the Paper surface. The homepage uses an editorial index beside a sticky statement.

7. **`/expertise` is `live`** (owner-provided content, complete). `projects.ts` now uses `objectives: ObjectiveId[]` in place of free-text capability ids.

## Consequences

- `src/content/capabilities.ts` is removed. The hero metadata strip now reads "Outcomes: Product · AI · Automation · Commerce · Modernization · Scale".
- `DraftMarker` gained a `block` variant, so it can wrap lists with valid HTML.
- **Owner action:** confirm or edit the technology lists in `src/content/expertise.ts`.
