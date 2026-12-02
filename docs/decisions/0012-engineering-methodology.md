# 0012 — The Vision-to-Value engineering methodology

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Requested as "Phase 13: the Vision-to-Value engineering methodology"

## Context

The methodology should be presented as five engineering stages (Vision, Blueprint, Build, Launch, Value) through:

- a distinctive homepage section;
- a detailed page if the architecture justifies one;
- an original interactive visualization of the transition;
- deliverables and decisions per stage, with practical examples from the portfolio;
- a business-challenge explorer.

There must be no invented ROI and no guaranteed outcomes.

Existing constraints:
- The brand's **Fidelity Scale** has four levels: F0 Vision ○, F1 Structure ⊕, F2 Build □, F3 Value ■ (BRAND_STRATEGY §4.1). Case studies are organised by them.
- `SITE_ARCHITECTURE.md` already plans a **`/approach`** page ("How I work: the Fidelity Scale as an engagement model") and a homepage "Fidelity Scale" section linking to it.
- `/approach` is a `planned` route in `src/config/navigation.ts`.

## Decision

### 1. One page, at the planned route

- The detailed page is **`/approach`**, as the architecture specifies.
- **`/process` redirects permanently** to it (`next.config.ts`), so both addresses work.
- `/approach` becomes a `live` route: it appears in the footer index and the sitemap. The primary navigation is unchanged (ADR 0003).

### 2. Five stages on the four-level Fidelity Scale

The five stages are the methodology. The Fidelity Scale remains the brand's visual grammar, and no new glyphs are introduced.

| Stage | Fidelity | Glyph | Why |
|---|---|---|---|
| 01 Vision | F0 | ○ | The problem is still loose. |
| 02 Blueprint | F1 | ⊕ | Structure: the brand's F1, named for what is produced. |
| 03 Build | F2 | □ | Implementation and testing. |
| 04 Launch | F2 → F3 | □ | Verification before value: still the F2 glyph, because nothing is valuable until it's running and checked. |
| 05 Value | F3 | ■ | The Value Node: the only lime element in the section. |

- Case studies keep their four sections (Context, Approach, Build, Value).
- On `/approach`, each stage says which case-study section shows it.
- The hero's "Method" line changes to the five stage names.

### 3. Interactive visualization: "Resolution"

- **Form.** One fixed set of 16 marks (an SVG) changes arrangement per stage:
  - scattered hollow points (Vision);
  - a grid with hairline signal connections (Blueprint);
  - outlined modules in rows (Build);
  - filled modules aligned on a checked baseline (Launch);
  - a compact, resolved form ending in the single Value Node (Value).
- **Data.** Layouts come from a pure function (`process/engine/layout.ts`), so they are tested.
- **Motion.** It moves only when the visitor selects a stage. It's a state transition (`transition-state`, under 400 ms), not choreography, and nothing loops or auto-plays. Under reduced motion it changes instantly.
- **Exception scope.** The hero remains the only choreographed animation.
- **Accessibility.** The stage selector is an ARIA tablist (arrow keys, Home and End). The graphic is `role="img"` with a description of the current stage. All content lives in the tab panels, never only in the graphic.

### 4. Content rules

- **Stage content** lives in `src/content/process.ts`: activities, deliverables, decisions, and quality gates (what must be true to move on).
- **Examples are real.** Each points to a published, verified project, and its text restates facts from that project's record or ADR, with a link to the case-study section that shows it. A unit test checks every example's project is verified and every link resolves.
- **No outcomes promised.** There are no ROI figures, no outcome promises and no durations. The engagement terms the architecture mentions (durations, engagement types) are owner information that isn't verified, so they are left out rather than drafted.
- **Business challenge explorer.** It reuses the owner-written expertise content: each objective's business problems, approaches and deliverables. Examples are filtered to verified projects and published Lab exhibits. It says plainly that the examples are demonstrations and that fit depends on context.
- **Working principles** on `/approach` are the same verifiable method passages the portfolio assistant uses (`src/content/assistant.ts`), so the two can't drift apart. The assistant's process passage now describes five stages and links to `/approach`.

## Consequences

- New: `src/content/process.ts`, `src/features/process/` (layout engine, visualization, stage explorer, challenge explorer), homepage section 02 "How I work", `/approach`, and the `/process` redirect.
- `SITE_ARCHITECTURE.md §2.6` and `BRAND_STRATEGY.md §4.1` note the five-stage mapping.
