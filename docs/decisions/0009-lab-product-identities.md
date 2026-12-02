# 0009 — Lab product identities: Maison, Orbit, Finora

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 5, Lab (requested as "Phase 10: additional digital product demonstrations")

## Context

Three focused product demonstrations are requested: **Maison**, an e-commerce storefront; **Orbit**, a business dashboard; and **Finora**, mobile-first personal finance. Each needs a distinct, appropriate visual identity while portfolio navigation stays coherent.

That conflicts with CLAUDE.md rule 1 and DESIGN_SYSTEM.md, which allow no new colors, fonts or visual concepts without a decision record. A storefront in the portfolio's obsidian-and-lime would not read as a believable product, and Lime means *value* in the portfolio, not "add to cart" in someone else's shop.

## Options

| Option | Verdict |
|---|---|
| Use the portfolio theme for every product | Rejected: no distinct identity, and lime would lose its meaning |
| Free-form styles per product | Rejected: raw values in components, unchecked contrast |
| **Scoped product themes:** each product re-maps the existing *semantic* tokens inside a `data-product` frame | **Chosen** |

## Decision

1. **Frame.** Each demonstration renders inside one element with `data-product="maison" | "orbit" | "finora"` (`tokens.css`, "Product identities"). The scope re-maps the semantic tokens (`--bg`, `--fg`, `--accent-*`, `--status-*`, `--border*`) exactly the way the Paper surface does. Components keep using `bg-bg`, `text-fg` and the other semantic utilities, so the token guard and "tokens only" still hold, and no product color appears in a component.
2. **The portfolio chrome is never themed.** The header, footer, page heading (Lab number, status label, h1, a link to the case study) and focus behavior stay in the brand system. The product frame sits inside the page like a screenshot that happens to work.
3. **New tokens, all scoped or neutral by default:**
   - **Per-product palettes:** linen and terracotta (Maison), cool light grey with teal and blue (Orbit), night navy with mint and blue (Finora).
   - `--chart-1` and `--chart-2` (`fill-chart-1`, `stroke-chart-2`…), defaulting to blue and ivory outside a product.
   - `--product-font` (`font-product`): a system serif stack for Maison (no download, so no font budget), Inter for Orbit, Space Grotesk for Finora. The portfolio's own type is unchanged.
   - `--radius-3: 12px`, for product frames only (Finora's app cards).
4. **Contrast.** Every product pair was computed, not eyeballed: text ≥ 4.5:1 on bg, surface-1 and surface-2; controls and chart marks ≥ 3:1. Two Maison values were darkened to pass: control `#7f735f` and warning `#7d5100`.
5. **Charts** follow the dataviz method:
   - Single-hue forms (bars, one line plus a labelled reference line, budget meters), so no categorical palette is needed.
   - Chart hues were run through the palette validator: Orbit `#0b8f86` on white; Finora `#28b089` and `#6e9cf2` on `#132030`. Both pass all checks.
   - Every chart has a hover/focus tooltip and a table view.
   - Text never takes the series color.
6. **The portfolio's rules still apply inside the frames:**
   - no gradients, glassmorphism, glows, stock imagery or decorative animation;
   - reduced motion is respected;
   - WCAG 2.2 AA throughout.
7. **Product imagery.** Maison's products use flat geometric "plates" (an SVG silhouette on the variant's color), not photos, because stock imagery is forbidden.

### Scope of each demonstration

These are functional demonstrations, not commercial platforms. Features were chosen to show one capability each well:

- **Maison** (`SIMULATION`):
  - catalog with category, color and stock filters and sorting;
  - product detail with variants (finish and size), each with its own price adjustment and stock;
  - cart with stock limits;
  - pricing: subtotal, one promotion code, free-shipping threshold, VAT included;
  - simulated checkout: contact and delivery validation, **no payment fields at all**.
- **Orbit** (`SAMPLE DATA`):
  - 24 synthetic accounts with deals in six stages;
  - filters (search, owner, segment, stage);
  - analytics: open pipeline, weighted forecast, win rate, won revenue by month;
  - customer detail with deals and notes;
  - local updates: move a deal's stage, log a note.
- **Finora** (`SAMPLE DATA`):
  - three months of synthetic transactions;
  - categories and per-category monthly budgets you can edit;
  - spending vs budget pace chart and spending-by-category bars;
  - transaction filtering (month, category, type, search);
  - phone-width app on every screen size.

Not built, deliberately: accounts, servers, persistence beyond the session, real payments, bank connections, AI.

## Consequences

- `DESIGN_SYSTEM.md §2.6` documents product identities. Product palettes may only be used inside `data-product` frames.
- Each product's pure logic lives in `src/features/<product>/engine/` with unit tests: Maison 18, Orbit 13, Finora 11, plus 4 for the chart helpers.
- **First-load JavaScript** is within the 180 KB Lab budget: **Maison 155 KB, Orbit 153 KB, Finora 153 KB**. This counts the scripts in the page HTML by compressed transfer size, on a Chrome mobile profile against a local production build, median of 3 loads. Link prefetching later adds 14 KB on each page.
- **Accessibility:** `tests/e2e/products.spec.ts` runs `@axe-core/playwright` 4.14.1 (WCAG 2.0–2.2 A/AA rules) in nine states across the three products, on desktop and mobile, with no violations.
  - Fixed along the way: a store link below the 24 px target size on phones, focus scrolling under the sticky header, and keyboard access to horizontally scrolling tables.
  - The helper scans from the top of the page, because at some scroll positions the sticky site header covers controls and axe reports them as too small.
  - Automated checks find only part of all accessibility issues; keyboard flows are covered by the end-to-end tests themselves.
- Shared chart pieces (`src/components/charts/`) are themed by the frame and shown in `/dev/design-system`.
