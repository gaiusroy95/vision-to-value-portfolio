# 0001 — Application stack

- **Status:** Accepted
- **Date:** 2026-12-02
- **Phase:** Roadmap Phase 1 (requested as "Phase 02: project initialization and application architecture")

## Context

`SITE_ARCHITECTURE.md §4` recommended Next.js + TypeScript + **CSS Modules** with tokens, **pnpm**, and a root-level `content/` folder, to be confirmed by this record. The project owner explicitly requested **Tailwind CSS**, **npm**, and a `src/content/` directory.

## Decision

| Concern | Decision |
|---|---|
| Framework | Next.js 16 (App Router), React 19, Turbopack, `cacheComponents` enabled |
| Language | TypeScript 5 (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`) |
| Styling | **Tailwind CSS v4**, with every design token defined in `@theme` (`src/styles/tokens.css`) |
| Package manager | **npm** (lockfile: `package-lock.json`) |
| Lint / format | ESLint 9 (`eslint-config-next` + `eslint-config-prettier`), Prettier 3 + `prettier-plugin-tailwindcss` |
| Content location | `src/content/` (typed TS registries now; MDX in Phase 4) |
| Env validation | Zod 4: `src/config/env.ts` (public) and `src/config/env.server.ts` (`server-only`) |
| Fonts | `next/font/google`, self-hosted at build time (Newsreader, Schibsted Grotesk, IBM Plex Mono) |

Versions are the set pinned by `create-next-app@16.4.6`, which are tested together. TypeScript 7 and ESLint 10 were available but are not yet the framework's supported baseline.

## How Tailwind preserves the design system

The main risk of Tailwind is "utility sameness" and off-system values. Mitigations:

1. **Default theme namespaces are cleared** (`--color-*`, `--text-*`, `--font-*`, `--radius-*`, `--blur-*`, `--ease-*`, `--breakpoint-*: initial`). Only system tokens generate utilities, so `bg-purple-500`, `text-6xl`, `rounded-3xl`, `backdrop-blur-*` and `bg-white` do not exist.
2. **Semantic tokens** (`bg-bg`, `text-fg`, `text-fg-muted`, `bg-accent-value`, `text-accent-signal`…) are mapped through `@theme inline` to CSS variables, so `[data-surface="paper"]` re-themes without new classes.
3. **Spacing** keeps Tailwind's 4px multiplier, identical to the system's 4px base. Allowed steps are documented in `tokens.css` (`1 2 3 4 5 6 8 12 16 24 32 48` + `section`).
4. Arbitrary values (`[…]`) for colors, font sizes and durations are **prohibited** in review (`QUALITY_STANDARDS.md §6`). Reference a token via `(--token)` syntax instead.
5. Complex components (the Vector, Lab instruments) may use a co-located CSS file when utilities hurt readability. It must consume the same tokens.

## Consequences

- `DESIGN_SYSTEM.md`, `SITE_ARCHITECTURE.md`, `QUALITY_STANDARDS.md` and `CLAUDE.md` are updated to reflect Tailwind, npm and `src/content/`.
- Breakpoints are fixed at `sm 640 / md 1024 / lg 1440`. This resolves an inconsistency between `DESIGN_SYSTEM.md §4.2` and `§8`.
- This Next.js version has breaking API changes (e.g. error boundaries receive `retry` instead of `reset`). Consult `node_modules/next/dist/docs/` before using framework APIs (see `AGENTS.md`).
