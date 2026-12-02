# 0002 — Palette and typography revision

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 2 (requested as "Phase 03: the portfolio design system")
- **Supersedes:** `DESIGN_SYSTEM.md` §2 palette and §3.1 typefaces as written in Phase 0 (including the ban on Inter and Space Grotesk).

## Context

The project owner supplied a new starting palette and typography direction:

| Role | Owner-supplied |
|---|---|
| Obsidian | `#101114` |
| Graphite | `#202329` |
| Ivory | `#F4F3ED` |
| Lime accent | `#B9F66E` |
| Blue accent | `#7698FF` |
| Headings | Space Grotesk |
| Body | Inter |
| Metadata | JetBrains Mono |

The Phase 0 system used Newsreader (serif) for display, which carried the "serif italic = idea, grotesk = outcome" transformation device.

## Decision

1. **Adopt the owner's five colors as anchors**, unchanged, and derive full ramps around them. Every text pairing was measured with the WCAG 2.x formula (see `DESIGN_SYSTEM.md §2.4`). No anchor needed adjusting for contrast: ivory is 17.0:1, lime 14.8:1 and blue 6.9:1 on obsidian. Derived shades were tuned where needed:
   - `graphite-500 #6F747E` was added so form/control borders meet WCAG 1.4.11 (≥ 3:1) on every dark surface.
   - On the Paper surface, the live status color was darkened to `#33680E` (5.4:1 on the darkest paper tone).
2. **Adopt Space Grotesk / Inter / JetBrains Mono.** They are self-hosted from version-pinned `@fontsource-variable/*` packages (OFL-1.1) through `next/font/local`, so builds never depend on a font CDN. This also fixed a build failure caused by a Google Fonts timeout.
3. **Re-express the transformation device in one family.** The idea fragment is set in Space Grotesk **Light** in muted ivory, and the outcome in Space Grotesk **Medium** in full ivory. The shift from light/muted to medium/bright performs the same "resolution" the serif/grotesk pairing did. This is implemented as `<Idea>` / `<Outcome>` in `Typography.tsx`. Max once per page.

## Consequences

- The Phase 0 ban on Inter and Space Grotesk is lifted. Roboto and Poppins remain disallowed, and no other families may be added without a new decision record.
- Because Inter and Space Grotesk are widely used, **originality must come from composition, the Fidelity Scale, the Vector, the Value Node and accent scarcity**, not from the typefaces. Reviews should check this explicitly (`QUALITY_STANDARDS.md §6`).
- Space Grotesk's distinctive glyphs (`y`, `g`, `a`) are emphasized at display sizes with tight tracking (−0.03 to −0.045em). Inter uses `cv11` and `ss01` for straight-sided, more technical forms.
- `BRAND_STRATEGY.md §4.4`, `DESIGN_SYSTEM.md`, `QUALITY_STANDARDS.md §6` and `CLAUDE.md` are updated accordingly.
