# Performance & SEO Report — Phase 18 (2026-12-03)

Lighthouse scores below are **lab measurements on one machine**, not field data. They show relative change and catch regressions; they don't predict what a real visitor on a real network will experience. Every number in this document comes from a recorded run. Nothing is estimated.

## 1. Test environment

| Item | Value |
|---|---|
| Tool | Lighthouse **12.8.2** CLI (`npx lighthouse@12.8.2`, not a project dependency) |
| Browser | Google Chrome **158.0.8127.107**, headless (`--headless=new`) |
| Machine | Windows 11 Pro, Intel Core i7-8700 @ 3.20 GHz, 32 GB RAM; Node v24.18.0 |
| Server | Production build (`next build` + `next start`, Next.js 16.4.6) on `localhost:3311` |
| Build settings | `NEXT_PUBLIC_SITE_URL=http://localhost:3311`, `NEXT_PUBLIC_ALLOW_INDEXING=true` (so canonical and robots audits see production behaviour), `CONTACT_EMAIL` set (contact form rendered) |
| Mobile config | Lighthouse default: Moto G Power emulation, simulated slow 4G, 4× CPU slowdown |
| Desktop config | `--preset=desktop` |
| Pages | `/`, `/work`, `/work/cortex`, `/lab`, `/lab/flowpilot` (the heaviest demo), `/contact` |
| Protocol | 3 runs per page and configuration. The run with the **median performance score** is reported, as Lighthouse recommends. All three scores are listed. |

**Caveats.** The server is on the same machine as the browser, so the real time to first byte is near zero. Mobile results rely on Lighthouse's simulated throttling, which models network and CPU cost from a fast unthrottled trace. Results on a hosted deployment with a CDN will differ.

## 2. Measured baseline

Before any Phase 18 change. Perf = performance, A11y = accessibility, BP = best practices. FCP, LCP and TBT are in milliseconds; JS is the compressed transfer size of all scripts on the page.

| Config | Page | Perf (3 runs) | A11y | BP | SEO | FCP | LCP | TBT | CLS | JS |
|---|---|---|---|---|---|---|---|---|---|---|
| mobile | `/` | **95** (92, 95, 95) | 100 | 100 | 100 | 919 | 2769 | 99 | 0.024 | 167 KB |
| mobile | `/work` | **93** (93, 93, 97) | 100 | 100 | **69** | 1061 | 3198 | 74 | 0 | 167 KB |
| mobile | `/work/cortex` | **93** (87, 93, 95) | 100 | 100 | 100 | 1212 | 3130 | 71 | 0 | 178 KB |
| mobile | `/lab` | **93** (89, 93, 94) | 100 | 100 | 100 | 1058 | 3158 | 100 | 0.001 | 172 KB |
| mobile | `/lab/flowpilot` | **93** (92, 93, 95) | 100 | 100 | 100 | 1062 | 3146 | 84 | 0.001 | 191 KB |
| mobile | `/contact` | **92** (89, 92, 93) | 100 | 100 | 100 | 1209 | 3066 | 157 | 0 | 167 KB |
| desktop | `/` | **100** (100, 100, 100) | 100 | 100 | 100 | 252 | 644 | 0 | 0.003 | 170 KB |
| desktop | `/work` | **89** (89, 89, 100) | 100 | 100 | **69** | 209 | 595 | 0 | **0.224** | 167 KB |
| desktop | `/work/cortex` | **100** (100, 100, 100) | 100 | 100 | 100 | 333 | 707 | 0 | 0.002 | 178 KB |
| desktop | `/lab` | **100** (100, 100, 100) | 100 | 100 | 100 | 294 | 622 | 3 | 0 | 202 KB |
| desktop | `/lab/flowpilot` | **100** (100, 100, 100) | 100 | 100 | 100 | 292 | 642 | 0 | 0.005 | 191 KB |
| desktop | `/contact` | **100** (100, 100, 100) | 100 | 100 | 100 | 331 | 688 | 0 | 0 | 173 KB |

### Baseline findings

1. **`/work` was `noindex, nofollow`** (SEO 69). Home and Work were still marked `preview` in `src/config/navigation.ts`, so `/work` was excluded from indexing. The sitemap also lacked the homepage, `/work` and all six case studies: 15 URLs instead of 22.
2. **`/work` layout shift on desktop: CLS 0.224** in 2 of 3 runs. Reproduced with a `PerformanceObserver`: the mono-font filter chips wrapped onto a second row in the fallback font, then fitted one row when JetBrains Mono arrived, pushing the gallery up 52 px.
   - **Root cause:** `next/font` gives every local font an Arial-metric fallback. Arial is proportional, while JetBrains Mono is fixed at 0.6 em per glyph.
3. **Mobile LCP of about 2.7–3.2 s (simulated)** on every page.
   - The LCP element is text. In the observed trace it painted about 320 ms after the response.
   - The simulated value is driven by the render-blocking stylesheet (12.8 KB compressed; Lighthouse estimated about 300 ms) and by the roughly 170 KB of framework JavaScript sharing the simulated slow-4G bandwidth.
4. **No social sharing images** anywhere. The structured-data escape in case studies was a no-op: `"<"` in source is just `<`.
5. **Bundle composition**, measured from the prerendered HTML and compressed chunk sizes:
   - React DOM, the Next.js runtime and the router make up about 157 KB of the roughly 183 KB loaded on every page. Site code is about 25 KB.
   - Demo code is loaded only on its own page: marker strings for each demo appear only in that route's chunks.
   - The assistant panel is loaded on first click.
   - The one site-level waste was the full assistant panel copy riding along with the header launcher on every page.

## 3. Optimizations

| Change | Why | Effect (measured) |
|---|---|---|
| Home and Work route status `preview` → `live` | Both pages are complete and contain only verified content | `/work` SEO 69 → **100**; sitemap 15 → **22 URLs** (homepage, `/work`, six case studies added) |
| Monospace fallback for JetBrains Mono (`adjustFontFallback: false`, system monospace stack) | Fallback and webfont now have the same 0.6 em advance, so line widths don't change when the font arrives | `/work` desktop CLS 0.224 → **0.000** in all three runs; performance 89 → **100** |
| Launcher labels split into `assistantLauncherCopy` | Every page carried the whole panel copy for two strings | Removes about 1.5 KB of raw text from the shared chunk. Too small to show in Lighthouse; not claimed as a score change |
| JSON-LD via a shared `JsonLd` component with a real `<` escape | The previous escape did nothing | Unit-tested: a `</script>` value can no longer close the element |
| Structured data | WebSite (home), CreativeWork + BreadcrumbList (case studies), BreadcrumbList (Lab exhibits). Verified facts only; no Person entity, since the owner's name is unverified | Crawl: valid JSON-LD on 16 pages |
| Social cards | `opengraph-image` and `twitter-image` routes, prerendered at build in the brand fonts (static instances of the shipped OFL fonts). Colours parsed from `tokens.css`. One site card and one per case study | Every one of the 22 sitemap URLs has `og:image` and `twitter:image`; the card is a 57 KB PNG |
| Default card restated in `createPageMetadata` | A page-level `openGraph` object replaces the root one, which had dropped the image on 20 of 22 pages | Crawl: 0 pages without an image |
| Case-study titles "`<Project>` case study" | Distinguishes them from the Lab exhibit pages | All 22 titles unique |
| Four descriptions shortened to ≤ 155 characters | Search results truncate longer ones | All descriptions 50–160 characters |
| **Tried and reverted:** `experimental.inlineCss` | Lighthouse predicted about 300 ms LCP savings from removing the blocking stylesheet | **Measured worse on mobile:** median scores 91–93, individual runs 87–93 (versus medians 92–95 before), LCP +200–300 ms, homepage CLS 0.059. The stylesheet in every HTML document outweighed the saved request under simulated slow 4G. Reverted |

Already in place, so no change was needed:
- Demos are code-split per route; Event Stream and Procedural Geometry load lazily after render.
- The hero canvas is downloaded only on desktops that allow motion.
- Fonts are self-hosted variable woff2, Latin subset, with only two preloaded.
- Images use `next/image` with explicit dimensions and responsive `sizes`.
- No unused runtime dependencies: all nine are used.
- Animation work was reduced in Phase 17: transform and opacity only, offscreen pauses.

## 4. Measured final results

Final build with all Phase 18 changes except `inlineCss` (reverted). Same protocol as the baseline.

| Config | Page | Perf (3 runs) | A11y | BP | SEO | FCP | LCP | TBT | CLS | JS |
|---|---|---|---|---|---|---|---|---|---|---|
| mobile | `/` | **95** (91, 95, 96) | 100 | 100 | 100 | 914 | 2740 | 119 | 0 | 168 KB |
| mobile | `/work` | **96** (96, 96, 99) | 100 | 100 | **100** | 760 | 2850 | 42 | 0 | 168 KB |
| mobile | `/work/cortex` | **93** (92, 93, 93) | 100 | 100 | 100 | 1211 | 3186 | 52 | 0 | 178 KB |
| mobile | `/lab` | **96** (94, 96, 96) | 100 | 100 | 100 | 1058 | 2712 | 33 | 0 | 173 KB |
| mobile | `/lab/flowpilot` | **94** (93, 94, 94) | 100 | 100 | 100 | 1058 | 3124 | 35 | 0 | 192 KB |
| mobile | `/contact` | **92** (91, 92, 93) | 100 | 100 | 100 | 1208 | 3178 | 122 | 0 | 168 KB |
| desktop | `/` | **100** (100, 100, 100) | 100 | 100 | 100 | 336 | 705 | 0 | 0.002 | 171 KB |
| desktop | `/work` | **100** (100, 100, 100) | 100 | 100 | **100** | 292 | 683 | 0 | **0** | 168 KB |
| desktop | `/work/cortex` | **100** (100, 100, 100) | 100 | 100 | 100 | 332 | 699 | 0 | 0 | 178 KB |
| desktop | `/lab` | **100** (100, 100, 100) | 100 | 100 | 100 | 294 | 649 | 0 | 0 | 203 KB |
| desktop | `/lab/flowpilot` | **100** (100, 100, 100) | 100 | 100 | 100 | 208 | 602 | 0 | 0.001 | 192 KB |
| desktop | `/contact` | **100** (100, 100, 100) | 100 | 100 | 100 | 330 | 681 | 0 | 0 | 173 KB |

**Summary**
- **Desktop:** 100 / 100 / 100 / 100 on every page in every run.
- **Mobile:** performance 92–96, and 100 in every other category.
- **Biggest real changes:** `/work` indexable (SEO 69 → 100), desktop `/work` CLS 0.224 → 0, mobile `/work` 93 → 96.
- **Unchanged pages:** differences of one or two points (for example `/contact` mobile LCP 3066 → 3178 ms) are within the run-to-run spread shown in the "3 runs" column, and are not claimed as changes.

### SEO crawl (final build)

Checked by a script that fetches every sitemap URL:

| Check | Result |
|---|---|
| Sitemap | 22 URLs |
| Titles | 22 unique |
| Descriptions | 22 unique, 50–160 characters |
| Canonical | Matches the sitemap URL on every page |
| Open Graph | Title and image on every page; the six case studies use their own card |
| Twitter | `twitter:image` on every page |
| JSON-LD | Valid on every page that carries it: WebSite (1), CreativeWork + BreadcrumbList (6), BreadcrumbList (9) |
| `robots.txt` | Allows crawling and points at the sitemap when indexing is enabled; disallows everything otherwise |
| Not found | `/does-not-exist`, `/work/not-a-project`, `/lab/not-an-exhibit` and the unpublished `/work/colophon` all return **HTTP 404** with `noindex` |
| Internal linking | Case studies link to their Lab demo, related work and next/previous project; Lab exhibits link back to their case study; Expertise and About link to evidence |

## 5. Remaining limitations

1. **Mobile LCP stays around 2.7–3.2 s (simulated).**
   - The LCP is text that paints immediately in the real trace.
   - The simulated value is dominated by about 168 KB of framework JavaScript (React 19 + Next.js 16 runtime) sharing slow-4G bandwidth.
   - Further gains would need structural changes, such as fewer client components in the shared layout or a lighter framework runtime, not tuning.
2. **First-load JavaScript is above the original content-route target.** About 168–178 KB compressed on content pages; demo pages measure 173–192 KB here. These figures count every script, including ones loaded after first render; ADR 0008's 180 KB Lab budget counts first-load scripts only, so the two are not directly comparable. This is the open owner decision in ADR 0004 and is unchanged by this phase.
3. **No field data.** There's no hosted deployment or real-user monitoring yet. Core Web Vitals from real visitors (CrUX or a web-vitals beacon) should replace these lab numbers once the site is live.
4. **Localhost server.** TTFB in these runs is near zero; a hosted server and CDN add real latency.
5. **Only six representative pages were measured with Lighthouse.** The other routes were covered by the SEO crawl and the Phase 17 accessibility suite, not by performance runs.
6. **Social cards** were checked by fetching and viewing the PNGs, not by posting to real platforms. Platform caches and crop rules may vary.
7. **Structured data** was validated as JSON with the expected `@type` values, not with Google's Rich Results Test, which needs a public URL.
