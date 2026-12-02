# 0013 — About page and professional experience

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Requested as "Phase 14: About and professional experience"

## Context

The request: an `/about` page and a concise homepage introduction around the identity "Software, AI & Digital Product Engineer" and the philosophy "Great ideas deserve great execution".

**Sections asked for:**
- introduction and engineering philosophy;
- technical strengths and problem-solving approach;
- experience, working principles, collaboration, career direction and availability;
- an editorial career timeline;
- an optional résumé download.

**Rules:**
- No fictional history and no generated portrait.
- Hide any section whose content is missing.
- Keep all personal data in centralized configuration.

Today, only the identity, the brand name and (now) the philosophy are verified (CONTENT_STRATEGY §6.1). Everything personal is a draft or empty.

## Decision

1. **Single source.** Every personal fact lives in `src/content/profile.ts`, read through `resolveField`:
   - verified values always render;
   - drafts render marked in development and never in production;
   - empty values never render.

   New fields:
   - `philosophy` (verified);
   - `yearsOfExperience`, `careerDirection` and `collaboration` (drafts);
   - a richer `ExperienceEntry` (`kind`, `location`, `highlights`, `href`);
   - `portrait` with `width` and `height`.
2. **Sections render only with genuine content.** `buildAboutModel()` (`src/lib/content/about.ts`) returns only visible content. The page numbers its sections from what actually renders, so hidden sections leave no gaps.
   - **In production today:** philosophy, technical strengths, approach and working principles.
   - **Hidden until confirmed:** name, introduction, facts, timeline, education, collaboration, direction, availability, photo and résumé.
3. **Strengths are evidenced, not asserted.** "Technical strengths" lists each business capability that at least one verified, completed project demonstrates, with links to its case study and demo. Its technology list is the union of those projects' recorded stacks: technologies actually used, not a skills list. The unverified technology lists in `expertise.ts` stay hidden.
4. **Principles and approach are reused, not rewritten.**
   - **Working principles** are the same verifiable method passages the assistant uses (ADR 0011).
   - **The approach** is the five-stage summary from `process.ts` (ADR 0012).
5. **Photo and résumé need two conditions.** They render only when the profile field is verified **and** the file exists under `/public`. `publicFile()` checks this on the server: allowlisted extensions, no `..`, the path must stay inside `/public`, and the file must be non-empty. No placeholder or generated image is ever used.
6. **Homepage introduction** (section 01):
   - the philosophy as a statement, with links to About and Work;
   - the owner's short bio when verified;
   - until then, a factual line: "I'm a Software, AI & Digital Product Engineer. This site is the evidence: N working demonstrations…".
7. **Career timeline** (`CareerTimeline`):
   - a period rail, with the content column's hairline as the spine;
   - square markers (solid for the current role), never lime;
   - role, organisation (optional verified link), engagement kind, location, summary and highlights;
   - most recent first.

   It's shown in `/dev/design-system` with placeholder text only.
8. `/about` becomes a `live` route.

## Consequences

- **For the owner:** confirming fields in `profile.ts` makes them appear automatically on `/about` and become answerable by the portfolio assistant. To add a résumé, place `/public/resume.pdf` (or another path) and set `cvFile: verified("/resume.pdf")`.
- **Tests:**
  - **Unit:** production hiding, drafts in development only, timeline ordering and link validation, the résumé and portrait two-condition rule, and the file guard.
  - **End to end:** only genuine sections render, evidence links work, and axe passes.
- Axe caught a label-in-name mismatch on the "Try it" links during development; it was fixed before release.
