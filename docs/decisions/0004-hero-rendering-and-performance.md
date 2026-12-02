# 0004 — Hero rendering technique and performance baseline

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 3, homepage hero (requested as "Phase 05: the signature homepage hero")

## Context

The hero needs an original visual metaphor: an unstructured idea transforming into a refined, valuable geometric object. It must have subtle pointer interaction and a light static fallback for mobile devices, reduced-motion users and environments without canvas support. The budgets in `QUALITY_STANDARDS.md §3` apply, including 90 KB of first-load JS on content routes.

## Options considered

| Option | Visual quality | Cost | Verdict |
|---|---|---|---|
| React Three Fiber / three.js | Highest (real 3D, lighting) | ~150 KB+ gz JS, GPU work, own fallback still required | Rejected: breaks the JS budget alone |
| Procedural SVG with CSS/JS animation | Good | 150+ animated DOM nodes; layout/paint cost while morphing | Rejected for the animation; **used for the static fallback** |
| **Canvas 2D, hand-written engine** | High: per-frame control, facet lighting | **~3 KB gz**, loaded only where it runs | **Chosen** |

## Decision

- **Geometry** (`src/features/hero/geometry.ts`) is pure and deterministic, and shared by both renderers. It defines a 25-vertex brilliant-cut diamond (8-sided table, 16-sided girdle, culet) and four stage layouts:
  - **F0:** a seed point placed exactly after the full stop of "From vision."
  - **F1:** a seeded random cloud joined by edges, plus 36 "dust" fragments that later fade out.
  - **F2:** positions snapped to a grid, drawn in signal blue.
  - **F3:** the rotating diamond in ivory, with the lime Value Node at the culet.
- **Canvas engine** (`HeroCanvas.tsx`):
  - Plays the transformation once (3.65s), then rests.
  - A fine pointer tilts the finished object (yaw ±0.55, pitch ±0.22, smoothed).
  - Requests frames only while something changes. An idle hero runs no loop, and the canvas pauses when offscreen.
  - Colors are read from CSS tokens.
- **Loading:** `next/dynamic(..., { ssr: false })`, rendered only when `(min-width: 64rem) and (prefers-reduced-motion: no-preference)` matches. Phones, tablets and reduced-motion users never download the canvas code.
- **Static fallback** (`HeroArtStatic.tsx`): a server-rendered SVG "long exposure" with every stage in one frame (earlier stages ghosted) and zero JS.
- **No-flash handoff:** an inline script sets `data-js` on `<html>` before first paint. On eligible desktops CSS hides the static art, and the canvas starts at F0, which is almost empty, so there is no visible swap. If canvas is unavailable, `data-mode="static"` brings the SVG back.
- **Page-enter transition** (`template.tsx`) now runs on client navigations only. Animating the initial load delayed the headline's LCP by about 1.8s on throttled mobile.

## Measurements (production build, local server, Chrome)

| Profile | FCP | LCP | TBT | CLS | Lighthouse perf |
|---|---|---|---|---|---|
| Desktop 1440 (LH desktop preset) | 0.3 s | 0.6 s | 0 ms | 0.002 | **100** |
| Mobile, LH simulated throttling (×3) | 1.2 s | 3.0–3.3 s* | 60–100 ms | 0.015 | 92–94 |
| Mobile, LH applied throttling (×3) | 1.9 s | 1.9–2.0 s | 250–450 ms | 0.015 | 87–94 |
| Mobile, CDP 4× CPU + slow 4G (×3, median) | 1.18 s | 1.18 s | — | 0.015 | — |
| **Baseline `/work` (no hero)**, applied throttling (×3) | 1.7–1.9 s | 1.7–1.9 s | 270–660 ms | 0 | 82–93 |

\*On localhost all scripts arrive before first paint, so the simulated model chains React's evaluation in front of LCP. The applied-throttling and CDP runs show LCP equal to FCP.

Lighthouse accessibility **100**, best practices **100**. SEO fails only `is-crawlable`, which is intentional until `NEXT_PUBLIC_ALLOW_INDEXING=true` at launch.

Payload: HTML 20 KB, CSS 9 KB (1 render-blocking file), critical fonts 70 KB preloaded (Space Grotesk 22 KB + Inter 47 KB), JS 146 KB gz mobile / 149 KB desktop (+3 KB canvas chunk).

## Findings and follow-ups

1. **The hero is not the bottleneck.** `/work` (no hero) has the same TBT and score, so the remaining gap to Lighthouse mobile ≥ 95 is the site-wide baseline: React DOM evaluation (~580 ms scripting under 4× CPU) plus hydration of the global layout.
2. **The 90 KB JS budget is below the framework floor.** Next.js 16 + React 19 alone ship ~130 KB gz before any project code. **Owner decision needed (Phase 7):** raise the content-route budget to a realistic figure (e.g. 160 KB), or reduce client components in the global layout.
3. Re-measure on a deployed preview (real latency, brotli, CDN) in Phase 7. Localhost distorts the simulated LCP.
4. The CSP introduced in Phase 7 must allow the inline `data-js` script by hash.
5. Fixed along the way: `createPageMetadata()` erased the root `<title>` when no title was passed. The homepage had no title, which Lighthouse caught.
