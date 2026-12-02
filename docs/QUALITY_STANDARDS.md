# Quality Standards

> The bar every phase must meet. A task is not done until it satisfies the relevant sections below.

---

## 1. Definition of Done (every change)

- [ ] Follows `DESIGN_SYSTEM.md`: uses tokens only (no raw hex, px font sizes, or ad-hoc spacing/durations). No Tailwind arbitrary values (`[…]`) for color, type, radius or duration; reference tokens with `(--token)` syntax.
- [ ] `npm run verify` passes (format check, lint, token guard, typecheck, unit + integration tests, production build); `npm run test:e2e` passes for user-facing flows.
- [ ] AI features: simulated output is labelled as simulation; live output names the model; keys stay server-side; inputs validated and size-limited; rate and cost limits in place; reported metrics come from recorded test runs (ADR 0007). Assistants answer only from verified content, route personal facts and injection attempts to fixed rules, and are tested with ordinary, unavailable and adversarial questions (ADR 0011).
- [ ] Uses an existing composition pattern and component, or the new one is added to the design system docs.
- [ ] TypeScript strict passes; no `any` without justification comment; ESLint/Stylelint clean.
- [ ] Unit tests for logic; component tests for interactive behavior; axe check passes.
- [ ] Keyboard-operable; visible focus; correct semantics.
- [ ] Verified at 320, 768, 1024, 1440px; no horizontal scroll.
- [ ] Reduced-motion behavior verified.
- [ ] No new draft content reaches production routes; no fabricated facts.
- [ ] Performance budgets respected for affected routes.
- [ ] Docs updated if behavior, tokens, or architecture changed.

---

## 2. Accessibility

- **Standard:** WCAG 2.2 Level AA (mandatory), AAA contrast for body text.
- Automated: axe-core in component tests and Playwright on every route; zero violations.
- Manual per release: keyboard-only pass, screen reader pass (NVDA + Firefox, VoiceOver + Safari), 200% and 400% zoom (reflow), `forced-colors`, `prefers-reduced-motion`, `prefers-contrast`.
- Touch targets ≥ 44×44px. Body text ≥ 16px. Line length ≤ 75ch.
- Every image has meaningful alt text or is explicitly decorative. Every diagram/visualization has a text or table equivalent.
- Forms: visible labels, error identification + suggestion, no time limits.
- Live/streaming regions announce politely and never spam.

---

## 3. Performance Budgets

Measured on Lighthouse mobile (simulated slow 4G, mid-tier device) and real-user web-vitals.

| Metric | Budget |
|---|---|
| Lighthouse Performance / Accessibility / Best Practices / SEO | ≥ 95 / 100 / 100 / 100 |
| LCP | ≤ 2.0s (p75) |
| CLS | ≤ 0.05 |
| INP | ≤ 150ms |
| TTFB (static pages) | ≤ 400ms |
| JS (gzip) per content route, first load | ≤ 90 KB ⚠️ *Framework floor is ~130 KB (Next 16 + React 19); measured 146 KB. Budget revision pending owner decision, see ADR 0004.* |
| JS per Lab route, first load | ≤ 180 KB |
| CSS total (gzip) | ≤ 30 KB |
| Fonts (critical, preloaded) | ≤ 2 files, ≤ 80 KB total |
| Hero image (if any) | ≤ 120 KB AVIF |

Lighthouse CI runs on every PR against preview deployments; regressions beyond budget fail the check.

---

## 4. Code Quality

- TypeScript `strict`, `noUncheckedIndexedAccess`.
- Server-only code (secrets, AI calls, email) isolated with `server-only` imports; secrets only via environment variables; `.env*` never committed.
- Pure logic (rate limiting, simulation engines, schema generators, content validation) lives in framework-free modules with unit tests (target ≥ 90% line coverage for `src/lib` and `src/features/**/engine`).
- No unused dependencies; every new dependency justified in its PR (size, maintenance, license).
- Conventional Commits; small, reviewable PRs; preview deployment link in each PR.

---

## 5. Security & Privacy

- Security headers: CSP (no `unsafe-inline` scripts; nonces where needed), HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal.
- AI endpoints: input length limits, rate limiting (per-IP + global daily budget), output schema validation, no user input stored by default, system prompt hardened against injection, provider spending cap configured.
- Contact form: server-side validation, honeypot, rate limiting, no data stored beyond email delivery unless documented in the privacy notice.
- Cookieless analytics; no third-party trackers; no cookie banner required.
- Dependabot/Renovate + `pnpm audit` in CI.

---

## 6. Design Fidelity Review

Before merging any UI change, check:

- [ ] Lime + blue occupy < 5% of the viewport surface; lime used only for value/primary CTA/active state.
- [ ] No gradients, glassmorphism, glows, bento grids, skill bars, logo walls, stock illustrations.
- [ ] Typography: only Space Grotesk / Inter / JetBrains Mono (ADR 0002); scale tokens only; transformation headline device ≤ once per page.
- [ ] Identity check: the design reads as "Resolution" (Fidelity Scale, Vector, Value Node, square geometry, mono metadata), not as a generic Inter/Space Grotesk template.
- [ ] New or changed components appear in `/dev/design-system` with all states.
- [ ] Asymmetric composition uses a named pattern; generous negative space maintained.
- [ ] Motion: max one choreographed animation in view; uses motion tokens; reduced-motion fallback.
- [ ] Fidelity Scale glyphs/labels used consistently (F0 Vision · F1 Structure · F2 Build · F3 Value).

---

## 7. Content Integrity

- No fabricated employment, clients, testimonials, logos, metrics, awards, or years of experience.
- Every metric has a `source`.
- Draft lint: build fails if `[[DRAFT:` markers or draft fields render on public production routes.
- Lab experiments carry an honest status label (`LIVE AI` / `LIVE` / `SIMULATION` / `SAMPLE DATA`).
- Copy passes the banned-words list in `CONTENT_STRATEGY.md §2`.

---

## 8. Launch Checklist

- [ ] All sections 2–7 pass on every public route.
- [ ] Draft report empty for public routes.
- [ ] Privacy notice reflects actual data processing.
- [ ] 404 and error pages styled and helpful.
- [ ] OG images render for every page; JSON-LD validates.
- [ ] `sitemap.xml`, `robots.txt`, canonical URLs correct.
- [ ] Monitoring, uptime check, error tracking, AI spend alerts active.
- [ ] Cross-browser/device matrix passed.
- [ ] Owner sign-off on all verified content.
