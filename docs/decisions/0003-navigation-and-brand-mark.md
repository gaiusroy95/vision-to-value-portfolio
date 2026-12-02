# 0003 — Navigation, route status and brand mark

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 3, global layout (requested as "Phase 04: global layout and navigation")
- **Supersedes:** primary navigation in `SITE_ARCHITECTURE.md §1` (Phase 0).

## Context

Phase 0 specified primary navigation as *Work · Lab · Capabilities · Approach · About* plus a Contact button. The owner requested: **Home · Work · Expertise · Lab · About · Contact**. The roadmap also forbids linking to unbuilt pages, but navigation can't be built and verified without destinations.

## Decisions

1. **Primary navigation:** Home · Work · Expertise · Lab · About · Contact, in that order.
   - "Capabilities" is renamed **Expertise** (`/expertise`).
   - **Approach** leaves primary navigation. It remains a planned secondary page, linked from the footer once it exists.
   - Each item carries a mono index (`00`–`05`). On the current page the index resolves into the **Value Node**. This is the active indicator.
   - Contact is the last item, separated by a hairline and marked with an arrow. The lime **primary** CTA lives in the footer statement, so the header stays quiet.

2. **Route status replaces the `ready` flag** (`src/config/navigation.ts`):

   | Status | Linked in nav/footer | Sitemap | Indexing |
   |---|---|---|---|
   | `live` | yes | yes | per env |
   | `preview` | yes | no | `noindex` |
   | `planned` | never | no | — |

   Preview pages use `PreviewPageIntro`: real headline copy plus an explicit **"In preparation"** status. They never contain invented content. Every primary route starts as `preview`; flip to `live` when the page meets `QUALITY_STANDARDS.md`.

3. **Brand mark: "V/V."** A light outline V (vision) whose right stroke merges into a heavy solid V (value) and forms the slash, followed by a lime Value Node set like a full stop. A first draft placed the node under the vertex, but at small sizes it read as an exclamation mark ("V!"), so it moved to the baseline. Verified legible at 16px on dark and Paper surfaces. The wordmark repeats the idea → outcome device: *From Vision* (light, muted) **to Value** (medium, ivory).

4. **Interaction model:**
   - The header is sticky. It is transparent at the top, gains a hairline once scrolled, and tucks away while reading downward (never while it contains focus).
   - The mobile menu is a native modal `<dialog>`, which provides the focus trap, Escape, inert background and focus return.
   - Pages settle in with a 320ms `page-enter` via the root `template.tsx`.
   - All motion is disabled under reduced motion.

## Consequences

- `SITE_ARCHITECTURE.md`, `CONTENT_STRATEGY.md`, `DESIGN_SYSTEM.md`, the roadmap, `CLAUDE.md` and the README are updated.
- Pathname-aware navigation is wrapped in `<Suspense>` with non-active fallbacks, because `usePathname` can suspend under `cacheComponents` on routes with unresolved dynamic params (e.g. future `/work/[slug]`).
