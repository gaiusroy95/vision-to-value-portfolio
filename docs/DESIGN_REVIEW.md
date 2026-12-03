# Design Review — 2026-12-03

An independent visual audit of the implemented site against the creative direction ("Resolution": `BRAND_STRATEGY.md`, `DESIGN_SYSTEM.md`, ADRs 0002–0014). The question was not "does it work?" but "does it look and read like one considered product, and does it prove what it claims?"

## 1. Method

- **Rendered, not read.** Every judgement below comes from screenshots of the production build (`next start`), captured with Playwright in Chrome.
  - Viewports: **1440×900, 1280×800, 1024×768, 768×1024, 390×844**.
  - Routes: `/`, `/work`, `/work/cortex`, `/expertise`, `/approach`, `/lab`, `/lab/maison`, `/about`, `/contact`.
  - Full pages were captured in segments.
- **Both motion modes.** The hero was captured with and without reduced motion, after the transformation settled.
- **Checked for overflow.** Every route was checked for horizontal overflow at every width. None was found.
- **Before and after.** All routes were captured again after the changes and compared with the originals.

## 2. Verdict

The foundation is strong and recognisably its own:
- a disciplined dark palette and square geometry;
- mono metadata and the Fidelity Scale glyphs;
- one choreographed hero;
- honest status labels;
- content that explains decisions and trade-offs instead of listing skills.

It does not look template-generated.

**The main weakness was evidence.** The site claimed "show, don't claim", yet every project was shown through a procedural dot-pattern "design plate" labelled *Screenshots follow*:
- Six near-identical plates were the largest images on the homepage and `/work`.
- They read as generic generated filler: the opposite of proof.
- They also scattered the lime Value Node across every card, diluting the brand's scarcest mark.

The second weakness was **rhythm**. Section padding of up to 224 px top and bottom left gaps of about 450 px between sections. At desktop widths the pages fell apart into isolated islands.

Both are fixed. A handful of smaller defects were fixed too (§4). What remains is listed honestly in §5.

## 3. Findings by criterion (before the changes)

| Criterion | Assessment |
|---|---|
| Originality | High. The Vector, Value Node, Fidelity glyphs and transformation headline form a coherent, ownable system. No bento grids, gradients, glows or stock imagery anywhere. |
| Visual hierarchy | Strong within sections: display headings, mono eyebrows, muted ledes. Weakened across the page by oversized gaps, and by the plates competing with real headings. The plates even repeated the project name as giant ghost type above the real title. |
| Typography | Good. Space Grotesk display and Inter body, with comfortable measures. The light→medium transformation device appears once per page, as specified. |
| Editorial composition | Asymmetric 4/8 and 3/9 splits are used consistently. The rotating gallery compositions work, but only once the media inside them has real content. |
| Spacing consistency | Token-driven and consistent, but the section token itself was too large (96 → 224 px). |
| Brand recognition | High: monogram, square marks, the Fidelity readout and the closing Vector. |
| Color discipline | Mostly good. Breach: a lime Value Node in every project plate, beside lime "Completed" badges and the lime primary action. No lime on ivory; no decorative blue. |
| Interaction quality | Solid. Hover states are token-based, the motion is purposeful, and focus is visible throughout. |
| Mobile | Good. The hero, navigation, forms and galleries collapse cleanly with no overflow. The plates became small grey rectangles of noise. |
| Commercial appeal | Held back by the missing evidence and long empty stretches. The copy is clear and business-literate; the visuals didn't yet back it. |
| Readability | Good contrast, measure and sizes; long-form case studies read well. |
| Accessibility | Strong (axe-clean in e2e), with the defects noted below. |
| Evidence of technical expertise | Strong in text (case studies with trade-offs, measured metrics, working Lab), weak in imagery. A visitor scanning `/work` saw no product at all. |

### Defects found

1. **Placeholder plates on every project** (homepage, `/work`, every case study), labelled "Design plate · screenshots follow".
2. **Label collision:** the plate's lime square overlapped the "screenshots follow" label (1440 and 1280), and plate dots overlapped the category label.
3. **About title collided with the next section's border.** The page header had no bottom padding, so the border ran through the descenders of "Engineer" at every width.
4. **Duplicated "Related work" on `/expertise`.** "Orbit, Finora, Orbit, Finora": the case study and the Lab demo were listed as separate links with the same visible name.
5. **Dead filter on `/work`:** "Interactive experiences 0" was offered as a filter that leads to an empty page. On mobile the pill filters took four rows.
6. **Contact options as an orphaned tile grid.** Five boxed options in two columns left a lone tile, the only card-grid pattern on the site.
7. **Excessive section rhythm:** about 450 px between sections at 1440.

## 4. Implemented improvements

| # | Change | Where |
|---|---|---|
| 1 | **Real screenshots replace the plates (details below).** | `public/work/<slug>/cover.webp`, `src/content/projects.ts` (`media.cover`), `ProjectPreview.tsx` |
| 2 | **Case-study cover is now a figure** with a caption stating what data is shown, plus a direct "Open the interactive demo →" link. | `CaseStudy.tsx` |
| 3 | **Plate fallback cleaned up** for any future work without a screenshot. No Value Node (lime stays scarce), no "screenshots follow" label, so no collision. | `ProjectPreview.tsx`, `work.ts` |
| 4 | **Section rhythm tightened:** `--spacing-section` changed from 96 → 224 px to 80 → 160 px. One token change, applied everywhere. Measured at 1440: home 8,420 → 7,860 px, About 5,492 → 5,140 px, Approach 5,972 → 5,636 px. The gaps no longer break the page apart. | `tokens.css`, `DESIGN_SYSTEM.md §4.1` |
| 5 | **About header** gets bottom padding (`pb-16 md:pb-24`); the title no longer touches the border. | `about/page.tsx` |
| 6 | **Related work: one row per project.** Name, then "Case study" and "Try the demo" with its honesty label. Standalone experiments read "Open the experiment". Accessible names are unique ("Orbit case study", "Try the demo: Orbit"). | `ObjectiveSection.tsx`, `expertise.ts` copy |
| 7 | **Work filter:** empty categories are no longer offered (unless you are already on that category's page). Filters are square-edged, matching buttons and the brand's square geometry; pills remain for tags only. | `CategoryFilter.tsx` |
| 8 | **Contact options** become a single hairline list, the same pattern as the homepage closing section. The selected row takes the `surface-1` tone. | `ContactForm.tsx` |
| 9 | **Regression tests** for these fixes: covers with descriptive alt text, no empty filters, single related-work rows, About title clearance. | `tests/e2e/design-review.spec.ts` |
| 10 | Documentation updated. | `DESIGN_SYSTEM.md` (`ProjectPreview`, `CategoryFilter`, spacing), `CLAUDE.md` |

**Detail for row 1.** Every project now shows its actual interface:
- **Cortex:** a cited answer with the source open.
- **FlowPilot:** a completed run with the skipped branch visible.
- **Maison:** the storefront.
- **Orbit:** the dashboard.
- **Pulse:** the console with real measurements.
- **Finora:** captured at phone size and shown contained, not cropped.
- **Colophon:** this site's homepage.

Every screenshot was captured from the production build. Alt text describes what each one demonstrates, and captions say whether the data is simulated or sample.

All functionality is preserved.

## 5. Remaining limitations

These are known and deliberately not changed in this pass. Most need owner input or a larger decision than a review should make.

1. **Screenshots are snapshots.** When a demo's interface changes, its cover must be recaptured. The capture procedure (Playwright against the production build, crop to 16:10, WebP q84) isn't yet a committed script.
2. **`/lab` has no imagery.** The exhibition is a well-typeset index, but visually it repeats the structure of `/expertise`. Small screenshots per product would strengthen it. The page's own copy ("software you can use, not screenshots") argues against it, so this is the owner's call.
3. **`/expertise` is long and repetitive.** About 12,000 px at desktop and 17,700 px on mobile: six objectives with an identical anatomy. A future pass could collapse the "How I approach it" and "Typical deliverables" blocks behind disclosure, or give each objective one piece of visual evidence.
4. **Lime "Completed" badges.** The `status-live` tone is lime, so each project card carries a small lime badge. It is legitimate (completed = value) but frequent. Moving completed status to a neutral tone would need an ADR, because it touches the status palette.
5. **Square radio markers.** The contact options use square markers (squares are the brand shape; circles are reserved for the F0/F1 glyphs). They are radios for assistive technology, but sighted users might read them as checkboxes. This is mitigated by the single-select behaviour and the filled selected state.
6. **Homepage closing headline.** The second clause ("Let's turn it into value.") is muted, mirroring the footer statement. Under the brand's transformation logic the *outcome* should be the brighter part. It is left as is because the transformation headline is limited to one per page (the hero), and inverting the footer convention needs a decision.
7. **No real-world credibility layer yet.** There are no employers, clients, testimonials, portrait or résumé, by design: only verified facts may appear. The site's credibility currently rests entirely on the demonstrations. Adding verified history (`src/content/profile.ts`) is the biggest remaining lever for commercial appeal.
8. **Desktop footer** has a wide empty column beside the brand lockup, because the "Elsewhere" links stay hidden until professional links are configured.

## 6. Verification

- `npm run verify` (format, lint, token guard, typecheck, build): **passed**.
- `npm test`: **257 / 257** unit and integration tests passed.
- `npx playwright test` (desktop and Pixel 7, axe in each key state, including the new design-review spec): **129 passed, 1 skipped**, run twice.
- Screenshots were re-inspected at all five viewports after the changes: no overflow, no collisions, covers anchored correctly.
