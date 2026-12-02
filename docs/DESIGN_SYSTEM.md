# Design System — "Resolution"

> The single source of truth for visual and interaction design. Tokens defined here are implemented in `src/styles/tokens.css` as Tailwind v4 `@theme` tokens + CSS custom properties (see `docs/decisions/0001-stack.md`) and are never bypassed with hard-coded or arbitrary values.

---

## 1. Principles

1. **Resolve, don't decorate.** Every visual move expresses increasing fidelity: from loose to exact, from idea to value.
2. **Hierarchy through type and space**, not boxes, borders, or color blocks.
3. **Asymmetry with a grid underneath.** Compositions feel editorial but snap to a strict 12-column system.
4. **Accent scarcity.** Lime and electric blue together occupy **< 5% of any viewport's surface**.
5. **Motion explains.** Motion communicates state change or progression. If it explains nothing, remove it.
6. **Accessible by construction.** Contrast, focus and reduced motion are designed in from the start, not patched later.

---

## 2. Color

### 2.1 Palette tokens

| Token | Hex | Role |
|---|---|---|
| `--c-obsidian` | `#0B0C0E` | Page background (default) |
| `--c-graphite-900` | `#121417` | Raised surface (cards, nav on scroll) |
| `--c-graphite-800` | `#1A1D21` | Secondary surface, code blocks |
| `--c-graphite-700` | `#252930` | Hairline borders, dividers |
| `--c-graphite-600` | `#363B44` | Strong borders, disabled fills |
| `--c-graphite-500` | `#5B616B` | Decorative strokes only (not text) |
| `--c-ivory-100` | `#F2EDE3` | Primary text, primary foreground |
| `--c-ivory-200` | `#E2DCCF` | Headline secondary tone |
| `--c-ivory-400` | `#B5AFA3` | Secondary text |
| `--c-ivory-600` | `#8E897F` | Tertiary text, metadata (min. size 14px) |
| `--c-lime-400` | `#C8F23C` | **Value**: Value Node, primary CTA fill, active indicators |
| `--c-lime-600` | `#9DC21F` | Lime hover/pressed |
| `--c-blue-400` | `#4D8DFF` | **Signal**: links, focus, interactive structure, Build stage |
| `--c-blue-300` | `#7BAAFF` | Link hover on dark |
| `--c-blue-700` | `#1F4FCC` | Blue on ivory surfaces |
| `--c-danger` | `#FF6B5A` | Errors only |
| `--c-warning` | `#F2B33D` | Draft markers (dev only), warnings |

### 2.2 Semantic tokens

```css
--bg:            var(--c-obsidian);
--surface-1:     var(--c-graphite-900);
--surface-2:     var(--c-graphite-800);
--border:        var(--c-graphite-700);
--border-strong: var(--c-graphite-600);
--fg:            var(--c-ivory-100);
--fg-muted:      var(--c-ivory-400);
--fg-subtle:     var(--c-ivory-600);
--accent-value:  var(--c-lime-400);
--accent-signal: var(--c-blue-400);
--focus-ring:    var(--c-blue-400);
--on-value:      var(--c-obsidian);   /* text on lime */
```

### 2.3 Inverse "Paper" surface

Long-form reading zones (case-study body, Notes articles) may use an **inverse ivory surface**: the idea "printed" into value. It is also the basis of the optional light theme.

```css
[data-surface="paper"] {
  --bg: var(--c-ivory-100);
  --fg: var(--c-obsidian);
  --fg-muted: #4A4741;
  --accent-signal: var(--c-blue-700);
  --accent-value: var(--c-obsidian); /* lime is never used on ivory */
}
```

### 2.4 Contrast requirements (WCAG 2.2 AA minimum)

| Pair | Approx. ratio | Allowed use |
|---|---|---|
| ivory-100 on obsidian | 16.8:1 | All text |
| ivory-400 on obsidian | 9.0:1 | All text |
| ivory-600 on obsidian | 5.6:1 | Text ≥ 14px |
| blue-400 on obsidian | 6.1:1 | Links, labels |
| obsidian on lime-400 | 15.1:1 | CTA labels |
| lime-400 on obsidian | 15.1:1 | Short labels, glyphs |
| blue-700 on ivory-100 | 5.9:1 | Links on Paper surface |
| #4A4741 on ivory-100 | 7.9:1 | Muted text on Paper surface |
| lime on ivory | 1.1:1 ✗ | **Forbidden** |
| graphite-500 on obsidian | 3.1:1 | Decorative strokes only, **never text** |

Ratios computed with the WCAG 2.x relative-luminance formula (Phase 0). They must be locked in as automated assertions in `src/styles/tokens.test.ts` in Phase 1.

### 2.5 Forbidden

- Purple or multi-stop gradients; neon glows; glassmorphism/backdrop blur (exception: none).
- Lime and blue adjacent to each other as large fills.
- Pure black `#000` or pure white `#FFF`.

---

## 3. Typography

### 3.1 Typefaces (all open-licensed, self-hosted)

| Role | Family | Why |
|---|---|---|
| Display / editorial (the *idea*) | **Newsreader** (Production Type, OFL; optical sizes) | Refined editorial serif with a strong italic, so the "vision" voice feels human |
| Interface / body (the *delivered*) | **Schibsted Grotesk** (OFL) | Born from news-publishing; precise without being generic |
| Technical / metadata | **IBM Plex Mono** (OFL) | Labels, stage codes, specs, code |

- Self-host with `font-display: swap`, subset to Latin + Latin Extended. Preload only the two most critical files (display regular, sans regular).
- **Inter, Roboto, Poppins and Space Grotesk are not to be used.**

### 3.2 Type scale (fluid, `clamp()` between 360px and 1440px viewports)

| Token | Min → Max | Family | Weight | Line height | Tracking | Use |
|---|---|---|---|---|---|---|
| `--t-display-xl` | 48 → 128px | Newsreader | 300 / 300 italic | 0.95 | -0.03em | Home hero only |
| `--t-display-l` | 40 → 88px | Newsreader | 300 | 1.0 | -0.025em | Page titles |
| `--t-display-m` | 32 → 56px | Newsreader | 400 | 1.05 | -0.02em | Section headlines |
| `--t-heading-l` | 24 → 32px | Schibsted Grotesk | 500 | 1.2 | -0.01em | Component titles |
| `--t-heading-m` | 20 → 24px | Schibsted Grotesk | 500 | 1.3 | -0.005em | Sub-sections |
| `--t-body-l` | 18 → 21px | Schibsted Grotesk | 400 | 1.55 | 0 | Lead paragraphs |
| `--t-body` | 16 → 18px | Schibsted Grotesk | 400 | 1.6 | 0 | Body copy |
| `--t-body-s` | 14 → 15px | Schibsted Grotesk | 400 | 1.5 | 0 | Captions |
| `--t-label` | 12 → 13px | IBM Plex Mono | 500 | 1.4 | 0.06em, UPPERCASE | Stage codes, metadata |
| `--t-code` | 14 → 15px | IBM Plex Mono | 400 | 1.6 | 0 | Code |

### 3.3 Rules

- Measure: body text 60–72 characters (`max-inline-size: 68ch`).
- **Transformation device:** a headline may set the "idea" fragment in Newsreader italic and the "outcome" fragment in Schibsted Grotesk 500. Max one per page.
- Never use more than **three type sizes** in a single component.
- Never set body copy in the serif, or headlines in mono.
- Numbers in data/spec tables: `font-variant-numeric: tabular-nums`.
- Respect user font-size settings: all sizes in `rem`.

---

## 4. Space, Grid & Layout

### 4.1 Spacing scale (4px base)

| Token | Value | | Token | Value |
|---|---|---|---|---|
| `--s-1` | 4px | | `--s-8` | 48px |
| `--s-2` | 8px | | `--s-9` | 64px |
| `--s-3` | 12px | | `--s-10` | 96px |
| `--s-4` | 16px | | `--s-11` | 128px |
| `--s-5` | 20px | | `--s-12` | 192px |
| `--s-6` | 24px | | `--s-section` | clamp(96px, 14vw, 224px) |
| `--s-7` | 32px | | | |

### 4.2 Grid

| Viewport | Tailwind prefix | Columns | Gutter | Outer margin |
|---|---|---|---|---|
| < 640px | *(base)* | 4 | 16px | 20px |
| 640–1023px | `sm:` | 8 | 20px | 32px |
| 1024–1439px | `md:` | 12 | 24px | 48px |
| ≥ 1440px | `lg:` | 12 | 24px | auto (max content width 1440px) |

### 4.3 Asymmetric composition patterns

Reuse these named layouts instead of inventing new ones per page:

| Pattern | Columns (lg) | Description |
|---|---|---|
| `rail-content` | 1–3 rail / 5–11 content | Default editorial: metadata/stage rail left, content right with one column of air |
| `offset-hero` | 1–9 title / 10–12 aside | Oversized headline breaking left, small annotation right |
| `split-uneven` | 1–5 / 7–12 | Two-part comparisons (problem vs. solution) |
| `full-bleed` | 1–12 + margins | Media, the Vector, lab instruments |
| `marginalia` | 4–10 text / 11–12 notes | Long-form with side notes (collapse inline on `sm`/`md`) |

**Anti-pattern:** card grids of equal tiles (bento). Lists of work use **editorial index rows** (see Components).

### 4.4 Negative space

- Minimum vertical gap between major sections: `--s-section`.
- At least **35% of each viewport** on desktop should be empty space.

---

## 5. Iconography & Graphic Elements

- **Stage glyphs** (○ ⊕ □ ■): drawn as inline SVG, 1.5px stroke, 16/24px sizes.
- UI icons: a single consistent stroke set (Lucide, 1.5px stroke) used minimally. Never decorative.
- **No** stock illustrations, 3D blobs, isometric devices, or generic "developer at laptop" imagery.
- Imagery: real product screenshots in neutral device-less frames (1px graphite border, 4px radius), or diagrams drawn in the system's line language.
- Radius scale: `--r-0: 0`, `--r-1: 2px`, `--r-2: 4px`, `--r-pill: 999px` (tags only). The system is predominantly **square**, echoing the Value Node.

---

## 6. Motion

### 6.1 Tokens

| Token | Value | Use |
|---|---|---|
| `--m-instant` | 100ms | Color/opacity feedback |
| `--m-quick` | 180ms | Hover, focus, toggles |
| `--m-base` | 320ms | Component state changes, disclosures |
| `--m-slow` | 560ms | Section entrance |
| `--m-resolve` | 900ms | The Vector draw, stage transitions |
| `--ease-resolve` | `cubic-bezier(0.2, 0, 0, 1)` | Default: settles precisely |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Entrances |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Movement between states |

### 6.2 Signature motions (the only choreographed animations allowed)

1. **Vector Resolve.** The hero line draws from its loose origin to the Value Node (stroke-dashoffset, once, ≤ 1.6s total). On case-study pages, the vertical stage rail fills as the reader progresses (scroll-linked, `animation-timeline: view()` with JS fallback).
2. **Fidelity Reveal.** Section headings enter by sharpening: opacity 0 → 1 and `letter-spacing` 0.02em → final, 560ms. No blur filters, no large translations (max 12px).
3. **Node Lock.** On primary CTA hover, the Value Node square slides 4px and fills. This is a micro-confirmation.

### 6.3 Rules

- No scroll-jacking, no smooth-scroll libraries overriding native scroll, no parallax beyond 8% offset, no cursor followers, no looping ambient animation.
- Max **one** choreographed animation in view at a time.
- Animate only `transform`, `opacity`, `stroke-dashoffset`, `clip-path`.
- `prefers-reduced-motion: reduce`: all choreographed motion replaced by final state; transitions ≤ 100ms opacity only.
- No content may be hidden until an animation completes (content must be readable without JS).

---

## 7. Components

Each component lives in `src/components/{ui|layout|sections|motion}/` with: implementation (Tailwind token utilities; a co-located CSS file only where utilities hurt readability), gallery entry, unit tests, and an a11y test.

### 7.1 Foundations
| Component | Notes |
|---|---|
| `StageGlyph` | Props: `stage: 'F0'|'F1'|'F2'|'F3'`, `size`. `aria-hidden` unless labelled. |
| `StageLabel` | Glyph + mono label (`F2 · BUILD`). |
| `Vector` | SVG signature line. Variants: `hero`, `divider`, `rail` (vertical). Respects reduced motion. |
| `ValueNode` | Lime square; the only lime fill in the system besides the primary button. |
| `Text`, `Heading`, `Display` | Typographic primitives bound to scale tokens; `Display` supports the transformation split. |
| `Container`, `Grid`, `Layout` | Implement named composition patterns (§4.3). |

### 7.2 Navigation
| Component | Notes |
|---|---|
| `SiteHeader` | Wordmark left; nav right; transparent → `surface-1` on scroll; active item marked by a 6px Value Node. |
| `MobileNav` | Full-screen sheet; focus-trapped; ESC closes; nav items in `display-m`. |
| `SkipLink` | First focusable element, visible on focus. |
| `SiteFooter` | Contact CTA line, secondary nav, colophon link, build info (commit, date). |
| `Breadcrumbs` | Case studies and Lab only. |

### 7.3 Content
| Component | Notes |
|---|---|
| `WorkIndexRow` | Editorial list row: index number (mono), title (display-m), sector + stage tags, year. Hover reveals a single preview image to the side (desktop only). Replaces card grids. |
| `CaseStudyHeader` | Title, one-sentence outcome, metadata rail (role, timeline, stack, links). |
| `StageSection` | Case-study section bound to a Fidelity stage; registers with the stage rail. |
| `SpecTable` | Two-column definition table for technical facts. Tabular numerals. |
| `OutcomeStatement` | The outcome with a Value Node; requires `source` prop for any metric. |
| `EngineeringNote` | Collapsible (`<details>`) deep-dive for technical readers. |
| `Figure` | Image/diagram with mandatory caption + alt text. |
| `CodeBlock` | Syntax-highlighted at build time (Shiki), copy button, language label. |
| `Callout` | Neutral info only; no emoji. |
| `Tag` | Mono uppercase, pill, outline only. |
| `CapabilityCluster` | Heading + plain-language description + list of capabilities + link to proof. Not cards. |
| `ProcessStep` | Stage glyph + name + what you get + typical artifacts. |

### 7.4 Interactive
| Component | Notes |
|---|---|
| `Button` | Variants: `primary` (lime fill, obsidian text, Value Node), `secondary` (ivory outline), `ghost` (text + arrow). Min target 44×44. |
| `Link` | Blue, underline offset 0.2em; external links get a visually-hidden "(opens in new tab)" only if `target=_blank` (avoid where possible). |
| `LabFrame` | Container for experiments: title, honest status label (`LIVE AI` / `SIMULATION` / `SAMPLE DATA`), instrument area, "How it works" disclosure, source link. |
| `Form`, `Field`, `TextArea`, `Select`, `Checkbox` | Visible labels always; errors linked via `aria-describedby`; inline validation on blur, not on keypress. |
| `StatusMessage` | `role="status"` / `alert`; used by forms and lab streaming output. |
| `ThemeToggle` | Dark (default) / Paper. Persists to `localStorage` with try/catch. |

### 7.5 Development-only
| Component | Notes |
|---|---|
| `DraftMarker` | Amber dashed outline + `DRAFT` label around any content backed by a draft field. Never rendered in production; production build fails if draft content reaches a public route (see `QUALITY_STANDARDS.md`). |

---

## 8. Responsive Behavior

- **Mobile-first CSS**; breakpoints `sm 640`, `md 1024`, `lg 1440` as `min-width` queries. Prefer container queries for components.
- Asymmetric patterns collapse to a single column with the **rail becoming an inline header strip** (stage label + metadata above content).
- The hero Vector becomes **vertical** on `< md`, running down the left margin.
- `WorkIndexRow` hover preview is disabled on touch; the image is shown inline beneath the title instead.
- Lab instruments must be fully usable at 360px width; complex visualizations offer a text/table alternative.
- No horizontal page scroll at any width ≥ 320px. Touch targets ≥ 44×44px. Body text never below 16px.

---

## 9. Accessibility Specification

- Target **WCAG 2.2 AA** throughout; AAA contrast for body text where palette allows (achieved).
- Semantic landmarks on every page: `header`, `nav`, `main`, `footer`; one `h1` per page; no skipped heading levels.
- **Focus:** 2px solid `--focus-ring` with 3px offset, always visible on `:focus-visible`; on blue/lime elements use an ivory ring. Never `outline: none` without a replacement.
- All Vector/glyph SVGs are decorative (`aria-hidden="true"`) unless they convey stage meaning, in which case the text label is present.
- Full keyboard operability including lab experiments; logical tab order; no keyboard traps except intentional modals with ESC.
- Streaming AI output announced politely (`aria-live="polite"`, chunked by sentence, not by token).
- Respect `prefers-reduced-motion`, `prefers-contrast: more` (raise `--fg-muted` to ivory-200 and borders to graphite-500→600), and `forced-colors`.
- Language attribute set; link text meaningful out of context; no "click here".
