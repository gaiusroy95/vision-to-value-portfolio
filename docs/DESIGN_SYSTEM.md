# Design System — "Resolution"

> The single source of truth for visual and interaction design, **as implemented** in Phase 2 (ADR 0001, ADR 0002).
> Tokens: [src/styles/tokens.css](../src/styles/tokens.css) · Motion: [src/styles/motion.css](../src/styles/motion.css) · Variants: [src/styles/globals.css](../src/styles/globals.css) · Fonts: [src/styles/fonts.ts](../src/styles/fonts.ts)
> Live preview (development only): **`/dev/design-system`**
>
> Change this document first, then the code. Never bypass tokens with raw or arbitrary values.

---

## 1. Principles

1. **Resolve, don't decorate.** Every visual move expresses increasing fidelity: from loose to exact, from idea to value.
2. **Hierarchy through type and space**, not boxes, shadows, or color blocks.
3. **Asymmetry with a grid underneath.** Compositions feel editorial but snap to the 4 / 8 / 12-column system.
4. **Accent scarcity.** Lime and blue together occupy **< 5% of any viewport**. Lime means *value*; blue means *signal*.
5. **Motion explains.** If it explains nothing, remove it.
6. **Accessible by construction.** Contrast, focus and reduced motion are designed in from the start.
7. **Originality through system, not typeface.** Inter and Space Grotesk are common, so the identity comes from the Fidelity Scale, the Vector, the Value Node, square geometry, mono metadata and disciplined composition.

### 1.1 Enforcement

Tailwind's default theme is **cleared** in `tokens.css` (`--color-*`, `--text-*`, `--font-*`, `--radius-*`, `--shadow-*`, `--blur-*`, `--ease-*`, `--animate-*`, `--breakpoint-*`, `--container-*: initial`). Only system tokens generate utilities, so `bg-purple-500`, `bg-white`, `text-6xl`, `rounded-3xl`, `shadow-lg` and `backdrop-blur` **do not exist**. Arbitrary values (`[…]`) for color, type, radius and duration are prohibited. Reference a token with `(--token)` syntax instead.

Because a cleared utility silently compiles to nothing, **`npm run lint:tokens`** (`scripts/check-tokens.mjs`, part of `npm run check`) fails the build when source code uses a default-theme utility (`max-w-md`, `text-xl`, `rounded-lg`, `shadow-*`, `bg-gray-800`, `text-white`, …).

---

## 2. Color

### 2.1 Palette (raw tokens → `bg-*`, `text-*`, `border-*` utilities)

Anchors supplied by the owner are marked ●.

| Token | Hex | Role | vs obsidian |
|---|---|---|---|
| `obsidian-950` ● | `#101114` | Page background | — |
| `obsidian-900` | `#17191D` | Raised surface | — |
| `graphite-800` ● | `#202329` | Secondary surface | — |
| `graphite-700` | `#2A2E35` | Hairline borders | decorative |
| `graphite-600` | `#3B4049` | Strong borders | decorative |
| `graphite-500` | `#6F747E` | Control borders | 4.0:1 (≥ 3.36 on all dark surfaces) |
| `ivory-100` ● | `#F4F3ED` | Primary text | 17.0:1 |
| `ivory-200` | `#E9E7DF` | Paper raised surface | — |
| `ivory-300` | `#C8C6BD` | Secondary text | 11.0:1 |
| `ivory-500` | `#9A988F` | Tertiary text, metadata | 6.5:1 |
| `ink-700` | `#5C5A53` | Muted text on paper | 6.2:1 on ivory |
| `lime-300` | `#CDF98F` | Value hover | 15.8:1 |
| `lime-400` ● | `#B9F66E` | **Value** | 14.8:1 |
| `lime-600` | `#9BD45A` | Value pressed | 10.8:1 |
| `blue-300` | `#9DB4FF` | Signal hover | 9.4:1 |
| `blue-400` ● | `#7698FF` | **Signal** | 6.9:1 |
| `blue-700` | `#2E4FBF` | Signal on paper | 6.3:1 on ivory |
| `coral-400` | `#FF8473` | Danger | 7.9:1 |
| `amber-400` | `#F2C14E` | Warning, drafts | 11.3:1 |

### 2.2 Semantic tokens (use these in components)

| Utility | CSS var | Dark (default) | Paper |
|---|---|---|---|
| `bg-bg` | `--bg` | obsidian-950 | ivory-100 |
| `bg-surface-1` | `--surface-1` | obsidian-900 | ivory-200 |
| `bg-surface-2` | `--surface-2` | graphite-800 | ivory-200 |
| `border-border` | `--border` | graphite-700 | `#D9D6CC` |
| `border-border-strong` | `--border-strong` | graphite-600 | `#B9B5A9` |
| `border-border-control` | `--border-control` | graphite-500 | `#8A877F` (3.2:1) |
| `text-fg` | `--fg` | ivory-100 | obsidian-950 |
| `text-fg-muted` | `--fg-muted` | ivory-300 | ink-700 |
| `text-fg-subtle` | `--fg-subtle` | ivory-500 | ink-700 |
| `bg-accent-value` (+`-hover`, `-pressed`) | `--accent-value` | lime-400 | obsidian-950 |
| `text-on-value` | `--on-value` | obsidian-950 | ivory-100 |
| `text-accent-signal` (+`-hover`) | `--accent-signal` | blue-400 | blue-700 |
| `*-status-live / info / warning / danger / neutral` | `--status-*` | lime / blue / amber / coral / ivory-500 | `#33680E` / blue-700 / `#8A5A00` / `#B3261E` / ink-700 |
| `outline-focus` | `--focus-ring` | blue-400 | blue-700 |

### 2.3 Paper surface

`data-surface="paper"` (or `<Section surface="paper">`) re-maps every semantic token to the inverse ivory surface for long-form reading. **Lime is never used on ivory (1.15:1)**: value accents become obsidian there.

### 2.3a Product identities (ADR 0009)

`data-product="maison" | "orbit" | "finora"` re-maps the semantic tokens inside a Lab product frame, the same mechanism as Paper. It also sets `--chart-1/2` (`fill-chart-1`, `stroke-chart-2`) and `--product-font` (`font-product`). Rules:

- Product palettes exist **only** inside a product frame; the portfolio chrome (header, footer, Lab page heading) is never themed.
- Components still use semantic utilities only (`bg-bg`, `text-fg`, `bg-accent-value`…); no product hex in components.
- Chart hues are validated with the dataviz palette validator; charts are single-hue, with tooltips and a table view.
- `rounded-3` (12px) is for product frames only.

### 2.4 Contrast rules

- Body text ≥ 7:1 (AAA). Achieved by `fg` and `fg-muted` on every dark surface.
- `fg-subtle` ≥ 4.5:1 on every surface. Use it for metadata only, never for long text.
- Control borders and focus rings ≥ 3:1 (WCAG 1.4.11).
- `graphite-700/600` are decorative separators only.
- `prefers-contrast: more` raises muted/subtle text and borders automatically.
- The preview page computes and grades every swatch's contrast live from CSS.

### 2.5 Forbidden

Purple or multi-stop gradients; glows and shadows; glassmorphism; pure `#000`/`#FFF`; lime and blue as adjacent large fills; lime on ivory.

---

## 3. Typography

### 3.1 Families (self-hosted variable fonts, OFL-1.1)

| Utility | Family | Role |
|---|---|---|
| `font-display` | **Space Grotesk** (300–700) | Display and headings (h1–h4 by default) |
| `font-sans` | **Inter** (100–900, `cv11` `ss01`) | Body copy and UI |
| `font-mono` | **JetBrains Mono** (100–800) | Labels, stage codes, specs, code |

Loaded via `next/font/local` from `@fontsource-variable/*`. Latin subset. No other families; Roboto and Poppins are explicitly disallowed.

### 3.2 Fluid scale (`text-*`; min @360px → max @1440px, rem-based)

| Utility | Size | Line height | Tracking | Family / weight | Use |
|---|---|---|---|---|---|
| `text-display-xl` | 48 → 128px | 0.92 | −0.045em | Space Grotesk 500 | Home hero only |
| `text-display-l` | 40 → 88px | 0.98 | −0.04em | Space Grotesk 500 | Page titles |
| `text-display-m` | 32 → 56px | 1.04 | −0.03em | Space Grotesk 500 | Section headlines |
| `text-heading-l` | 24 → 32px | 1.15 | −0.02em | Space Grotesk 500 | Component titles |
| `text-heading-m` | 20 → 24px | 1.25 | −0.015em | Space Grotesk 500 | Sub-sections |
| `text-body-l` | 18 → 21px | 1.55 | −0.005em | Inter 400 | Lead paragraphs |
| `text-body` | 16 → 18px | 1.6 | 0 | Inter 400 | Body copy (default) |
| `text-body-s` | 14 → 15px | 1.5 | 0 | Inter 400 | Captions, UI |
| `text-label` | 12 → 13px | 1.4 | +0.08em, UPPERCASE | JetBrains Mono 500 | Metadata |
| `text-code` | 14 → 15px | 1.6 | 0 | JetBrains Mono 400 | Code |

Line height and tracking are bundled into each `text-*` utility. Don't add `leading-*` or `tracking-*` on top.

### 3.3 The transformation headline

```tsx
<Heading as="h1" size="display-l">
  <Idea>A rough idea</Idea> <Outcome>becomes a running product.</Outcome>
</Heading>
```

`Idea` is Space Grotesk Light in `fg-muted` (still loose). `Outcome` is Medium in `fg` (resolved). **Max once per page.**

### 3.4 Rules

- Body measure 60–72 characters: `max-w-(--container-measure)` or `<Text measure>`.
- Max three type sizes per component. Body copy is never set in Space Grotesk, and headlines never in mono.
- Headings use `text-wrap: balance`; paragraphs use `pretty`.
- Tabular data uses `tabular-nums`.

---

## 4. Space, Grid & Layout

### 4.1 Spacing (4px base; Tailwind step × 4px)

Allowed steps: **1 2 3 4 5 6 8 10 12 16 24 32 48** (= 4 8 12 16 20 24 32 40 48 64 96 128 192px). Arbitrary or off-scale spacing is not used.

| Rhythm token | Value | Use |
|---|---|---|
| `py-section` | 80 → 160px | Between major page sections (reduced from 96 → 224 in the 2026-12-03 design review) |
| `py-section-s` | 64 → 128px | Compact sections |
| `px-gutter` | 20 → 48px | Page side margin (built into `Container`) |

### 4.2 Breakpoints & grid

| Viewport | Prefix | Columns | Gutter |
|---|---|---|---|
| < 640px (phone) | *(base)* | 4 | 16px (`gap-x-4`) |
| 640–1023px (tablet) | `sm:` | 8 | 20px (`gap-x-5`) |
| 1024–1439px (desktop) | `md:` | 12 | 24px (`gap-x-6`) |
| ≥ 1440px (wide) | `lg:` | 12 | 24px, max width 1440px |

`xs:` (360px) exists for one purpose only: below it the header and menu lockups show the monogram alone, with the wordmark kept screen-reader-only (Phase 17). It is not a grid breakpoint.

### 4.3 Containers (`max-w-*` / `<Container size>`)

| Utility | Max width | Use |
|---|---|---|
| `max-w-measure` | 68ch | Running text |
| `max-w-narrow` | 48rem | Forms, focused content |
| `max-w-wide` | 76rem | Long-form with marginalia |
| `max-w-page` | 90rem | Default page frame |
| `max-w-caption` | 20rem | Short descriptors under a mark or title |
| `max-w-figure` | 28rem | Small graphics (Vector divider) |
| `max-w-media` | 42rem | Inline demos, media |
| `max-w-statement` | 64rem | Display-size closing statements |

`<Container>` accepts `page`, `wide`, `narrow` and `measure`.

### 4.4 Composition patterns → `<Col area>`

| Pattern | Areas (desktop columns) | Below `md` |
|---|---|---|
| `rail-content` | `rail` (1–3) + `content` (5–11) | stacked |
| `offset-hero` | `title` (1–9) + `aside` (10–12) | stacked |
| `split-uneven` | `split-start` (1–5) + `split-end` (7–12) | paired on tablet, stacked on phone |
| `marginalia` | `text` (4–10) + `notes` (11–12) | stacked |
| `full-bleed` | `full` | full |
| (heading-aligned) | `main` (4–12), aligned with `SectionHeading` titles | full |

**Anti-pattern:** grids of equal tiles (bento). Lists of work use editorial index rows.

---

## 5. Borders, Radius, Surfaces & Graphic Elements

- **Border widths:** hairline `border` (1px) by default; `border-2` / `h-0.5` for strong separators.
- **Radius:** `rounded-0` (default, square), `rounded-1` 2px, `rounded-2` 4px (media frames), `rounded-pill` (tags only).
- **Depth:** surface tone (`bg` → `surface-1` → `surface-2`) plus hairlines. No shadows exist.
- **Shapes:** the square is the brand shape. Status marks, the Value Node and button marks are squares; circles appear only in the F0/F1 stage glyphs.
- **Imagery:** real screenshots and diagrams in 1px-bordered frames. No stock imagery, 3D blobs or generic developer illustrations.

---

## 6. Motion

### 6.1 Tokens & utilities

| Duration | Value | Utility | Easing | Curve | Utility |
|---|---|---|---|---|---|
| instant | 100ms | `duration-instant` | resolve (default) | `cubic-bezier(0.2,0,0,1)` | `ease-resolve` |
| quick | 180ms | `duration-quick` | out (entrances) | `cubic-bezier(0.16,1,0.3,1)` | `ease-out` |
| base | 320ms | `duration-base` | in-out (moves) | `cubic-bezier(0.65,0,0.35,1)` | `ease-in-out` |
| slow | 560ms | `duration-slow` | | | |
| resolve | 900ms | `duration-resolve` | | | |

Transition presets:
- `transition-feedback`: color, background, border, outline and decoration. Quick, resolve easing. Use for all hover/focus feedback.
- `transition-state`: transform and opacity. Base, resolve easing. Use for disclosures and Node Lock.
- `transition-chrome`: transform, background and border. Base, resolve easing. Use for the header frame.
- Bare `transition` defaults to 180ms with `ease-resolve`.

JS-driven motion (only when CSS can't): `duration` / `easing` from `@/lib/motion`, gated by `useReducedMotion()` from `@/components/motion/useReducedMotion`.

### 6.2 Signature motions (the only choreographed animations)

| Motion | Implementation | Use |
|---|---|---|
| **Vector Resolve** | `<Vector motion="draw" />`: `animate-vector-draw` → `animate-vector-resolve` → `animate-node-arrive`, ≤ 1.6s total | Hero only, once per page |
| **Fidelity Reveal** | `<Reveal>` / `reveal` utility. Scroll-driven (`animation-timeline: view()`), zero JS | Section headings only |
| **Node Lock** | Button mark shifts 4px on hover (`group-is-hover/button:translate-x-1`); the active nav index resolves into the Value Node (`animate-node-lock`) | Buttons, navigation |

Interface transitions (not choreographed, but part of the system):

| Transition | Implementation | Use |
|---|---|---|
| **Page enter** | `animate-page-enter` in `src/app/template.tsx`: 320ms opacity + 8px rise | Every top-level page change |
| **Menu reveal** | `open:motion-safe:animate-menu-reveal`: 560ms `clip-path` wipe downward | Mobile menu dialog |
| **Staggered items** | `motion-safe:stagger-reveal` + `style={{"--stagger": i}}`: 40ms steps | Short lists inside the menu only |
| **Header tuck** | `data-hidden` → `-translate-y-full` (`transition-chrome`) | Header while reading downward |
| **Nav rule** | `scale-x-0 → 100`, origin left (`transition-state`) | Hovered nav item |

**Lab experiments (ADR 0010).** Canvas drawing is allowed inside Lab experiments because the drawing is the content being demonstrated, never decoration. Rules: user-controlled (pause/reset), paused when the tab is hidden or the experiment is off-screen (`usePageActive`), lazy-loaded with a static placeholder, no auto-play of motion (Procedural Geometry's "Spin" is off by default and disabled under reduced motion), and data-driven redraws at most once per second under reduced motion. The `/lab` index is an exhibition of numbered wall labels, not a card grid.

### 6.3 Rules

- Animate only `transform`, `opacity`, `stroke-dashoffset`, `clip-path`.
- No scroll-jacking, parallax > 8%, cursor followers, looping or ambient animation.
- Max one choreographed animation in view.
- Content is never hidden waiting for JS. `reveal` only runs where supported and where motion is allowed.
- **Reduced motion:** a global rule in `motion.css` collapses all animation and transitions to their final state. `motion-safe:` gates signature animations, and `useReducedMotion()` gates JS.

---

## 7. Components

All components live in `src/components/` and are exported from `@/components/ui` and `@/components/layout`. They accept `className` for layout adjustments only (margins, grid placement), not for restyling.

### 7.1 Interaction-state variants

Defined in `globals.css`. Each matches the real pseudo-class **or** a `data-force` attribute, so the preview can render states statically:

| Variant | Matches |
|---|---|
| `is-hover:` | `:hover` on hover-capable devices, excluding disabled · `[data-force~="hover"]` |
| `is-active:` | `:active`, excluding disabled · `[data-force~="active"]` |
| `is-disabled:` | `:disabled` · `[aria-disabled="true"]` |
| `group-is-hover/name:` | the same, from a named group parent |

**Focus** is global: every `:focus-visible` element (and `[data-force~="focus"]`) gets a 2px `--focus-ring` outline with a 3px offset. Never remove it without an equivalent replacement.

### 7.2 Usage reference

| Component | Usage | Notes |
|---|---|---|
| `Button` | `<Button variant="primary" size="md">Start a project</Button>` | Variants: `primary` (lime + Value Node; one per view), `secondary` (ivory outline that fills on hover), `ghost` (underlined label + arrow). Sizes `md` 44px / `lg` 56px. `plain` hides the mark. |
| `ButtonLink` | `<ButtonLink href="/contact">Start a project</ButtonLink>` | Navigation with button styling. `disabled` renders a non-link `aria-disabled` span. |
| `TextLink` | `<TextLink href="/work">See the work</TextLink>` | `variant="signal"` (blue, running text) or `"quiet"` (ivory, nav and metadata). `external` adds ↗ and an SR-only "(external site)". Same-tab by design. |
| `Heading` | `<Heading as="h2" size="display-m">…</Heading>` | `as` sets semantics; `size` sets hierarchy. |
| `Idea` / `Outcome` | inside `Heading` | Transformation headline. Max once per page. |
| `Text` | `<Text size="body-l" tone="muted" measure>…</Text>` | Inter body. Tones: `default`, `muted`, `subtle`. |
| `Label` | `<Label>F2 · Build</Label>` | Mono uppercase metadata. Tones as `Text`. |
| `SectionHeading` | `<SectionHeading id="cap-title" index="03" eyebrow="Capabilities" title="What I build." lede="…" />` | `layout="rail"` (metadata in columns 1–3, title from column 4) or `"stack"`. `reveal` adds Fidelity Reveal. Pair with `<section aria-labelledby>`. |
| `Tag` / `TagList` | `<TagList tags={stack} />` | Outline pill, mono. Tones: `neutral`, `signal`, `value` (sparingly). Never interactive. |
| `Divider` | `<Divider variant="label" label="F2 · Build" />` | `hairline`, `strong`, `label`, `vector` (static Vector, 1–2 per page max). |
| `StatusIndicator` | `<StatusIndicator tone="live" label="Available" />` | Square mark + text (never color alone). Tones: `live`, `info`, `warning`, `danger`, `neutral`. `variant="badge"`, `hollow` for planned states. Never animated. |
| `LabStatus` | `<LabStatus status="SIMULATION" />` | Honest Lab labels: LIVE AI, LIVE → live; SIMULATION → info; SAMPLE DATA → neutral. |
| `StageGlyph` / `StageLabel` | `<StageLabel stage="F1" />` | F0 ○ · F1 ⊕ · F2 □ · F3 ■. Glyphs are decorative; the label carries the meaning. |
| `ValueNode` | `<ValueNode size="sm" />` | Lime square. Only for outcomes, the primary CTA, the active nav item and the Vector's end. |
| `Vector` | `<Vector />` / `<Vector motion="draw" />` | Signature line. Decorative (`aria-hidden`). |
| `Reveal` | `<Reveal as="div"><Heading/></Reveal>` | CSS-only scroll reveal for headings. |
| `DraftMarker` | `<DraftMarker>{value}</DraftMarker>` | Dev-only outline for draft content. Renders nothing in production. |
| `Container` | `<Container size="page">` | Max width + fluid gutter. |
| `Grid` / `Col` | `<Grid><Col area="rail"/><Col area="content"/></Grid>` | 4/8/12 columns; areas per §4.4. |
| `Section` | `<Section aria-labelledby="x" surface="paper" spacing="compact">` | Vertical rhythm + container + optional Paper surface. |
| `SkipLink` | in root layout | First focusable element. Targets `#main-content`. |
| `AvailabilityIndicator` | `<AvailabilityIndicator availability={resolveAvailability()} />` | From `profile.availability`. Renders nothing when unset, or draft in production. |
| `ProfessionalLinks` | `<ProfessionalLinks links={resolveProfessionalLinks()} heading="Elsewhere" />` | From `profile.links`. Hides invalid, non-https, placeholder and duplicate URLs. Renders nothing when empty. |
| `EmailLink` | `<EmailLink href={toMailto(email)} email={email} />` | Only when `CONTACT_EMAIL` is a valid address. |
| `PreviewPageIntro` | `<PreviewPageIntro path={routes.work} />` | Honest page for `preview` routes: real headline plus an "In preparation" badge. Never invented content. |

### 7.4 Brand

| Component | Usage | Notes |
|---|---|---|
| `BrandMark` | `<BrandMark className="w-8" />` | **V/V.** A light outline V (vision) merges into a solid V (value); the lime Value Node sits on the baseline as a full stop. Viewbox `0.5 5 34 23.5`; size by width. `tone="mono"` for single-color use; maps to `CanvasText` in forced colors. Legible from 16px. |
| `Wordmark` | `<Wordmark className="text-body" />` | *From Vision* (Space Grotesk Light, muted) **to Value** (Medium, ivory). |
| `BrandLockup` | `<BrandLockup />` / `variant="mark"` | Home link: mark + wordmark, ≥ 44px target. Mark lifts 1px on hover. |

Favicon: `src/app/icon.svg` (the mark on obsidian, scaled 0.8). Clear space around the mark is at least the Value Node's width. Never recolor, outline, rotate or animate the mark, and never place it on lime.

### 7.5 Global layout

| Component | Notes |
|---|---|
| `SiteHeader` (server) | Brand lockup left; indexed text navigation right (`md+`); availability (`lg+`). Height 64px / 80px. Sticky, transparent at the top, hairline after 8px of scroll, tucks away while scrolling down past 160px, returns on any upward scroll, never hides while focused. |
| `DesktopNav` | Mono index `00–05` per item; on the current page the index becomes the Value Node and the label turns full ivory (`aria-current="page"`). Hover draws a 1px rule. Contact is set apart by a hairline and an arrow. |
| `MobileMenu` (`< md`) | "Menu" trigger (`aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`). Native modal `<dialog>`: focus trap, Escape, inert page, scroll lock, focus starts on Close and returns to the trigger. Display-size items with index or Value Node and a description; availability, email and links below. Closes on navigation and when the viewport reaches desktop width. |
| `SiteFooter` (server) | **Closing statement**, not a link dump: a display-size question, then the Vector running into the lime "Start a project" CTA, then availability and email (only when configured). Below: brand plus identity, the Index (all linkable routes) and Elsewhere (valid professional links only). Base line: © and "Back to top". |
| `template.tsx` | Page-enter transition on every top-level navigation. |

Navigation items and statuses come from `src/config/navigation.ts` (`live` / `preview` / `planned`, ADR 0003). Never hard-code links in components.

### 7.7 Homepage hero

**Concept.** The full stop of *"From vision."* is the seed. Next to it, a single point opens into a network (F1), snaps onto a grid in signal blue (F2) and resolves into a cut diamond in ivory, whose culet carries the lime Value Node (F3). Dust fragments fade out on the way: not every part of an idea survives into the product. The animation *is* the brand metaphor.

| Part | Implementation | Notes |
|---|---|---|
| `Hero` (server) | `src/components/sections/home/Hero.tsx` | Identity label → transformation headline (`display-xl`, `<Idea>` / `<Outcome>`) → statement → primary "Explore my work" + secondary "Let's connect" → stage caption → metadata strip (verified capability facts only). All text is readable before any animation. |
| Art box (md+) | Inside the `h1` grid (`[auto_1fr]`); sized in headline ems: `h-[3.4em]`, `-bottom-[0.95em]` | Fills the space right of line one and extends into line two's empty right side, so it scales exactly with the type. Arbitrary *layout* values are permitted here; arbitrary color, type, radius and duration values are still not. |
| `HeroCanvas` (client, lazy) | Canvas 2D, ~3 KB gz | Desktop (`min-width: 64rem`) with motion allowed only. Plays once in 3.65 s (hold 650 → 950 → 950 → 1100 ms, ease-in-out-cubic), then rests. Fine-pointer tilt (±0.55 yaw, ±0.22 pitch, smoothed). No idle loop; pauses offscreen; colors from tokens. |
| `HeroArtStatic` (server) | Procedural SVG "long exposure" | All stages in one frame: ghosted F1 network, faint F2 nodes, crisp F3 diamond, seed point. Used on phones and tablets (compact layout band), under reduced motion and without canvas. Zero JS. |
| `HeroStageCaption` | Fidelity Scale readout | Follows the animation (`aria-current="step"`); "Replay transformation" appears in canvas mode. |
| Handoff | `data-js` (inline script) + `data-mode` | Static art is hidden on eligible desktops before first paint, and the canvas starts at the almost-empty F0, so nothing swaps visibly. |

Rules: one hero animation per site (home only); never loop it; the diamond's only color accents are blue at F2 and the lime node at F3; the art is `aria-hidden` and described once (`aria-describedby`).

### 7.8 Expertise

| Component | Usage | Notes |
|---|---|---|
| `ExpertiseSection` (home) | after the hero | Sticky statement (cols 1–4) beside the six objectives as an `ObjectiveIndex` (cols 6–12). A ghost link leads to /expertise. |
| `ObjectiveIndex` | `<ObjectiveIndex objectives={objectives} variant="feature" \| "contents" />` | Editorial rows: mono index · title + scope · arrow. `feature` = large single column (home); `contents` = compact two-column table of contents. Links to `/expertise#<id>`. Never cards. |
| `ObjectiveSection` | `layout` from `OBJECTIVE_LAYOUTS[i % 3]` | **statement**: rail title + heading-size promise, then offers/approaches side by side, numbered deliverables row. **split**: sticky summary + CTA left, stacked detail blocks right, deliverables as tags. **ledger**: display-l title + promise, four-column spec sheet, on the Paper surface. Neighbors never share a layout. |
| `TechExpertise` / `TechGroupRow` | /expertise, after the objectives | Ledger rows: name · focus + scope · "Supports" (links to objectives, in objective order) · technologies (verified only; drafts show with `DraftMarker block` in development). |

Shared rules: block headings are mono labels as `h3`; lists use square markers (the brand shape, never bullets); every objective ends with related work (verified/published only) and a secondary CTA to `/contact?intent=<id>`. No ratings, levels, percentages or logos.

### 7.9 Work and case studies

| Component | Notes |
|---|---|
| `ProjectPreview` | Cover screenshot of the running work (`next/image`, anchored top-left; phone captures use `fit: "contain"` on `surface-1`). Covers are captured from the production build and the caption says what kind of data is shown. Fallback for work without a screenshot: a **design plate** (ghosted name, categories, per-slug grid), never presented as a screenshot and without a Value Node (Design Review 2026-12-03). Aspects: panorama 16:7, wide 16:10, standard 4:3, tall 4:5. |
| `ProjectBadges` | Kind (hollow neutral) + status (completed = live, in progress = info, planned = hollow neutral), always together. |
| `ProjectCard` | Plate + index · categories · year label + name (stretched link, one link per card) + tagline + badges + "Read the case study →". Sizes: feature / large / small. |
| `WorkGallery` | Rotating rows: feature (panorama) → pair (7+4 cols, small offset down) → shifted single (9 cols) → reversed pair. Never a uniform grid. |
| `CategoryFilter` | Square-edged links (the brand shape; pills stay for tags) to prerendered `/work/category/<id>` pages; counts; empty categories are not offered; `aria-current`; `scroll={false}`. |
| `InDevelopment` | Compact ledger rows (no previews, no results) for verified unfinished work. |
| `CaseStudy` | Header (badges, `display-xl` name, tagline, status banner for unfinished work, panorama preview, metadata grid, stack, links) → sticky stage index + F0 Context / F1 Approach / F2 Build / F3 Value sections (empty blocks omitted) → related projects, previous/next, CTA. Results show the Value Node and their **source**. |

### 7.9a Portfolio assistant (ADR 0011)
Header text button ("Ask" / "Ask the portfolio") with a small hollow square mark; never auto-opens, animates or badges. Panel is a native `<dialog>`: right sheet (`max-w-media`) on ≥640px, full screen below. Every answer carries a badge naming the mode that produced it. Links come only from server retrieval.

### 7.9b Methodology (ADR 0012)
`StageExplorer`: five stages as an ARIA tablist (arrows, Home, End) with a top hairline active rule, Fidelity glyph and index per tab; `compact` on the homepage, `full` on `/approach`. `ResolutionVisual`: 16 marks rearranged per stage (rings → crosshair nodes → blue-edged modules → solid modules on a baseline → solid block + one Value Node); moves only on selection via `transition-state`, instant under reduced motion; `role="img"` with a description. `ChallengeExplorer`: radio list of business problems grouped by capability, sticky result panel on desktop.

### 7.9c About (ADR 0013)
`CareerTimeline`: period rail (mono label) + content column whose left hairline is the spine; square markers centred on it (solid = current role, hollow = past; never lime); role in display heading-m, organisation with optional verified external link, kind/location, summary, highlights. Most recent first. About sections use a 4/8 split (header left, content right) and only render with genuine content.

### 7.9d Contact (ADR 0014)
`ContactForm`: opportunity type as a bordered radio list (square marker, solid when selected; focus ring on the row), then labelled fields (`min-h-11`, `border-border-control`, `bg-bg`), hints and errors below each field (`status-danger` text + `aria-invalid`), and an error summary (`role="alert"`, focused, links to fields). One lime action: the submit button (or "Open in your email app" in mailto mode). Result states: *Sent* (live badge; only after the provider accepts), *Not sent yet* (info badge, mailto), *Not sent* (danger border, form kept, email fallback). `ContactSection` (homepage close): index + statement, opportunity rows with arrow, primary CTA + availability; the footer statement is hidden on `/` and `/contact`.

### 7.10 Planned components (later phases)

`Breadcrumbs` (Phase 4) · `WorkIndexRow`, `CaseStudyHeader`, `StageSection`, `SpecTable`, `OutcomeStatement`, `EngineeringNote`, `Figure`, `CodeBlock`, `Callout`, `CapabilityCluster`, `ProcessStep` (Phases 3–4) · `LabFrame`, form fields, `ThemeToggle` (Phases 5–6). They must be built from the tokens, variants and primitives above.

---

## 8. Responsive Behavior

- Mobile-first, `min-width` breakpoints: `sm` 640 · `md` 1024 · `lg` 1440.
- Asymmetric patterns collapse to one column below `md`; the rail becomes an inline strip above the content.
- The Vector scales fluidly (`preserveAspectRatio="xMinYMid meet"`).
- Hover-only affordances are never required: `is-hover` only applies on `(hover: hover)` devices.
- No horizontal scroll at ≥ 320px. Touch targets ≥ 44px. Body text ≥ 16px.
- **Verified** at 320, 360, 390, 768, 1024, 1280, 1440 and 1920px (Chrome via Playwright) on every route: no overflow, no console errors (Phase 17, `docs/ACCESSIBILITY_AUDIT.md`). `tests/e2e/accessibility.spec.ts` keeps axe, heading structure and overflow checks on every route, plus 320px reflow, skip link, header-on-focus, mobile menu and reduced-motion checks.
- `fieldset` has `min-inline-size: 0` in the base layer (browsers default to min-content, which overflows narrow phones).
- The tucked header reappears whenever keyboard focus is inside it.
- Charts: `ChartFrame` takes `headingLevel` to fit the page outline. The Table/Chart toggle is named for its chart and the view it switches to. Column-chart focus targets are full-height columns, so zero values stay reachable and visible.

---

## 9. Accessibility Specification

- WCAG 2.2 AA mandatory; AAA contrast for body text (achieved).
- Landmarks on every page; one `h1`; no skipped heading levels; `SectionHeading` + `aria-labelledby`.
- Focus: §7.1. Forced-colors mode maps the ring to `Highlight`.
- Decorative SVGs are `aria-hidden`. Status is always text plus a mark.
- Full keyboard operability; the skip link is the first Tab stop (verified).
- Live regions are polite and chunked. `ReducedMotionStatus` uses `role="status"`.
- `prefers-reduced-motion`, `prefers-contrast: more` and `forced-colors` are all handled in CSS.

---

## 10. Design-System Preview

`/dev/design-system` ([page](../src/app/dev/design-system/page.tsx), helpers in [src/features/design-system-preview/](../src/features/design-system-preview/)):

- Renders every token, component and interaction state with production components.
- Swatches read **computed** CSS values and grade contrast live, so the page cannot drift from `tokens.css`.
- Shows the current breakpoint, the reduced-motion preference, a motion lab with duration/easing tracks and Vector replay, and Paper-surface variants.
- **Development only:** calls `notFound()` in production (verified 404) and is `noindex`.
- Sections include brand mark sizes, the desktop nav active state, availability states and professional-link filtering.
- Every new component must be added to the preview in the same change.
