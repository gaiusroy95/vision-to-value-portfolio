# Motion, Responsive & Accessibility Audit — Phase 17 (2026-12-03)

Scope: every application route and every interactive demonstration. Target: **WCAG 2.2 AA** where applicable. All checks ran against the production build (`next build` + `next start`) in Chrome.

## 1. Method

| Check | How |
|---|---|
| Responsive layout | Each route loaded at **320, 360, 390, 768, 1024, 1280, 1440 and 1920 px**. Horizontal overflow measured, and every element extending past the viewport listed. Screenshots inspected at 320, 390, 1440 and 1920, with the mobile menu and assistant open. |
| Automated accessibility | axe-core (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) on every route at 320 and 1440 px. Now permanent in `tests/e2e/accessibility.spec.ts` on desktop and Pixel 7 profiles. Existing feature specs also run axe in each important state: forms with errors, dialogs open, demo results. |
| Heading structure | One `h1` per page and no skipped levels inside `main`, on every route. |
| Keyboard (scripted Tab walk) | Every route at 1440 and 390 px. Each focus stop was checked for a visible indicator, zero-size targets, being hidden under the sticky header, being off-screen, and focus traps. |
| Keyboard (operation) | Each demo operated by keyboard alone (focus + Enter/Space/arrows, no clicks): asking Cortex a question and opening a citation, opening a Maison product and adding it to the cart, pausing the Event Stream, reading an Orbit chart value, choosing a contact option. Also the skip link, the mobile menu (modal, Escape, focus return), the assistant dialog, and focus after client navigation. |
| Motion | Code review of the motion system (`motion.css`, `Reveal`, `template.tsx`, the hero renderer). Running animations measured under `prefers-reduced-motion: reduce`. Content opacity checked after client navigation. Print media checked. |
| Console | Errors collected on every route and width. |

## 2. Findings and fixes

| # | Finding | Severity | Fix |
|---|---|---|---|
| 1 | **Header overflowed at 320 px** by 38 px on every route (wordmark + Ask + Menu). | WCAG 1.4.10 Reflow | New `xs` breakpoint token (360 px). Below it the header and menu lockups show only the V/V. monogram; the wordmark stays screen-reader-only, so the home link keeps its name. The mark is unchanged. |
| 2 | **API Explorer overflowed at 320 px.** `<fieldset>` defaults to `min-inline-size: min-content`. | 1.4.10 | Base style `fieldset { min-inline-size: 0 }` (fixes every fieldset). Endpoint paths now wrap instead of being truncated, so the full path stays readable. |
| 3 | **Tucked header stayed hidden when keyboard focus entered it** (Shift+Tab or wrapping focus). Focus landed on invisible links, and the page jumped as the browser tried to reveal them. | 2.4.7 Focus Visible, 2.4.11 Focus Not Obscured | The header slides back whenever focus is inside it (`data-[hidden=true]:focus-within:translate-y-0`). |
| 4 | **Orbit headings skipped h1 → h3:** chart titles were always `h3`. | 1.3.1 Info and Relationships | `ChartFrame` takes a `headingLevel`; Orbit uses `h2`, matching its "Accounts" section. |
| 5 | **Chart Table/Chart toggle** changed its label and also used `aria-pressed`, announcing a "pressed Chart" button. Several identical "Table" buttons on one page. | 4.1.2 Name, Role, Value | No `aria-pressed`. Each toggle is named for its chart and the view it switches to ("Show Deal value by stage as a table"). The visible label is part of the name. |
| 6 | **Zero-height focus targets:** a €0 bar in a column chart was focusable at 0 px. | 2.4.7 | The focus and hover target is now the full-height column; the bar is the mark inside it. Always visible, and a larger pointer target. |
| 7 | **FlowPilot name mismatch** (9 controls). Step buttons announced "Signup form submitted. Trigger, …" while showing "TRIGGER · Signup form submitted · DONE". The zoom button showed "97%" but was named "Fit to width". | 2.5.3 Label in Name | Step buttons take their name from the visible text, with extra context in `aria-describedby`. The zoom button is "Fit to width, 97%". |
| 8 | **Invalid definition lists** in case-study "Challenges" (`dl > div > div > dt`). | 1.3.1 | One small `dl` per challenge inside a list (`dl > div > dt + dd`). |
| 9 | **Assistant on small phones:** with intro, mode note and privacy note pinned, the conversation had about 110 px at 320×640. | Usability / 1.4.10 | Once a conversation starts, the intro and mode note collapse on phones. The privacy note moves into the scrolling area, outside the live log region. |
| 10 | **Hydration error on `/contact`** whenever `CONTACT_EMAIL` differed between build and runtime. Prerendered chrome and request-time content disagreed. | Robustness | Documented that the value must be the same at build and runtime. The server now warns once at startup if it differs (`CONTACT_EMAIL_AT_BUILD`, server-only). |
| 11 | **Reveal animation animated `letter-spacing`**, a layout property, on a scroll-linked timeline: layout work on every scroll frame. | Performance | Fidelity Reveal is now transform + opacity only. |
| 12 | **Scroll-linked reveals could print invisible** (a heading never scrolled into view stays at opacity 0). | Robustness | `@media print` disables all animation and transition. |
| 13 | **Hero canvas scheduled frames on every pointer move** while scrolled out of view. | Performance | Pointer input is ignored while the canvas is offscreen. |

### Verified as working (no change needed)

- **Motion system:**
  - Page transitions animate client navigations only, never the first load, so LCP is unaffected.
  - They last 320 ms with opacity and an 8 px rise, are disabled under reduced motion, and leave content fully opaque afterwards (tested).
  - Section reveals are CSS scroll-driven, need no JS, and show their final state where unsupported or under reduced motion.
  - There's no scroll hijacking, cursor follower or looping decoration.
  - Under reduced motion, nothing runs on the homepage (tested) and the hero shows its static artwork.
- **Hero renderer:**
  - Code-split and loaded only on desktops that allow motion.
  - Device pixel ratio capped at 2.
  - Frames are scheduled only during the intro or while the shape turns.
  - Paused offscreen.
  - Switches to the static artwork live if the reduced-motion preference changes.
- **Skip link:** first Tab stop, visible above the header (`z-50`), moves focus into `main`.
- **Mobile menu:** native modal `<dialog>`. Focus starts on Close, stays inside, Escape closes, focus returns to the trigger, and `aria-expanded` is kept in sync (tested).
- **Visible focus:** every Tab stop on every route has a visible indicator. Visually hidden radios draw their ring on the row via `:has(:focus-visible)`.
- **Client navigation:** focus stays on the activated link, and Next's route announcer reads the new page title (verified: "Work — From Vision to Value").
- **Images:** every `<img>` has alt text; decorative SVGs are `aria-hidden`.
- **Forms:** labels, hints and errors are linked with `aria-describedby` and `aria-invalid`. The error summary receives focus and links to each field. Submission status is announced (contact spec).
- **Wide screens:** at 1920 px content is capped at the container width and the type scale stops growing at 1440 px.

## 3. Results

- **axe:** 0 violations on all 23 routes, at 320 and 1440 px and on both e2e profiles. Before the fixes: 26 violations on 7 routes.
- **Overflow:** 0 routes overflow at any width from 320 to 1920 px. Before: every route at 320 px.
- **Headings:** every route has exactly one h1 and no skipped levels.
- **Keyboard walk:** no missing focus indicators, no traps, no focus inside the hidden header, no zero-size targets other than visually hidden radios with row rings.
- **Console:** no errors except the expected 404 on the not-found route.
- **Quality gates:** `npm run verify` passed (format, lint, token guard, typecheck, 257 unit/integration tests, production build). `npx playwright test`: **199 passed, 1 skipped**, run twice. The skip is FlowPilot drag-to-connect on touch, which is covered through the inspector instead.

## 4. Remaining limitations

1. **No screen-reader session with real assistive technology.**
   - What was verified: names, roles, states, live regions and focus order, by automation and scripted keyboard runs.
   - Not yet done: a pass with NVDA/JAWS on Windows and VoiceOver on macOS/iOS before launch.
2. **No real touch hardware.**
   - What was verified: touch was emulated (Pixel 7 profile, `hasTouch`); pointer targets are at least 44 px.
   - Not yet done:
     - FlowPilot canvas dragging on a physical phone;
     - Procedural Geometry drag rotation on a physical phone;
     - Safari/iOS testing. All tests use Chromium.
3. **Scroll-driven reveals run only in browsers with `animation-timeline`** (Chromium, Safari 26+). Elsewhere headings simply appear: a deliberate progressive enhancement.
4. **The Event Stream starts live on load.** It streams data, not decoration (ADR 0010):
   - it has a Pause control, satisfying WCAG 2.2.2;
   - it pauses offscreen;
   - it redraws at most once a second under reduced motion.

   It's the one demo that is moving before the visitor acts.
5. **Charts:**
   - Bar and column marks are individual Tab stops, up to 12 per chart.
   - Each chart offers a table view with the same data, which is the recommended route for screen-reader and keyboard users.
   - A roving-tabindex pattern, with one stop per chart and arrow keys between marks, would reduce tabbing. It's a follow-up.
6. **Client navigation keeps focus on the activated link** rather than moving it to the new page's heading. The title is announced, but keyboard users continue from the header. This is consistent with Next.js defaults; moving focus to `h1` is an option if user testing prefers it.
7. **`CONTACT_EMAIL` is effectively build-time configuration.** Changing it requires a rebuild; otherwise prerendered pages show the old address, React reports a hydration mismatch on `/contact`, and the server logs a warning.
8. **Contrast was checked by axe, which cannot evaluate text over images or canvas.** Text never sits on the hero canvas or the screenshots. The Lab product themes (`data-product`) were checked by axe in each demo.
9. **Square radio markers on `/contact`** may read as checkboxes to sighted users (see DESIGN_REVIEW §5).
