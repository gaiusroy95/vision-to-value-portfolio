# From Vision to Value

Portfolio website of a Software, AI & Digital Product Engineer. It is built to demonstrate engineering through working functionality, not just marketing claims.

> **Status:** Design system implemented (Phase 2). The homepage is still a temporary verification page; real pages arrive in Phase 3. See [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md).

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack) · React 19
- TypeScript (strict)
- Tailwind CSS v4, restricted to the project's design tokens
- Zod (environment validation)
- ESLint 9 · Prettier 3
- npm

Rationale: [docs/decisions/0001-stack.md](docs/decisions/0001-stack.md).

## Requirements

- Node.js **≥ 20.9** (24 recommended; see `.nvmrc`)
- npm ≥ 10

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
cp .env.example .env.local      # then edit values as needed

# 3. Start the development server
npm run dev
```

Open <http://localhost:3000>. In development, the temporary homepage lists every personal profile field still marked **draft**.

Fonts (Space Grotesk, Inter, JetBrains Mono) are installed as npm packages and self-hosted, so builds work offline.

## Design system

- **Preview:** <http://localhost:3000/dev/design-system> (development only; returns 404 in production). It shows every color (with live contrast grades), type size, spacing step, layout pattern, component, interaction state and motion.
- **Reference:** [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) covers tokens, usage and rules. Palette and typography rationale is in [docs/decisions/0002-palette-and-typography.md](docs/decisions/0002-palette-and-typography.md).
- **Code:** tokens in `src/styles/tokens.css`, motion in `src/styles/motion.css`, components in `src/components/ui` and `src/components/layout`.

```tsx
import { Section } from "@/components/layout";
import { ButtonLink, Idea, Outcome, SectionHeading } from "@/components/ui";

<Section aria-labelledby="intro-title">
  <SectionHeading
    id="intro-title"
    index="01"
    eyebrow="Approach"
    title={
      <>
        <Idea>A rough idea</Idea> <Outcome>becomes a running product.</Outcome>
      </>
    }
  />
  <ButtonLink href="/contact">Start a project</ButtonLink>
</Section>;
```

Tailwind's default palette and scales are removed: only design tokens (`bg-bg`, `text-fg-muted`, `text-display-l`, `font-display`, `bg-accent-value` …) are available.

## Scripts

| Command                           | Purpose                                                    |
| --------------------------------- | ---------------------------------------------------------- |
| `npm run dev`                     | Development server with hot reload                         |
| `npm run build`                   | Production build                                           |
| `npm run start`                   | Serve the production build                                 |
| `npm run lint` / `lint:fix`       | ESLint (check / auto-fix)                                  |
| `npm run format` / `format:check` | Prettier (write / check), including Tailwind class sorting |
| `npm run typecheck`               | Generate route types, then `tsc --noEmit`                  |
| `npm run check`                   | Format check + lint + typecheck                            |
| `npm run verify`                  | `check` + production build. Run before every commit/PR     |

## Environment variables

Defined and documented in [`.env.example`](.env.example), validated at startup by [`src/config/env.ts`](src/config/env.ts) (public) and [`src/config/env.server.ts`](src/config/env.server.ts) (server-only). Invalid values fail fast with a readable error.

| Variable                     | Scope               | Purpose                                                          |
| ---------------------------- | ------------------- | ---------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`       | public (build time) | Canonical origin for metadata and sitemap                        |
| `NEXT_PUBLIC_ALLOW_INDEXING` | public (build time) | `true` only in production; otherwise `noindex` + robots disallow |
| `CONTACT_EMAIL`              | server              | Public contact address (omitted from UI when empty)              |
| `ANTHROPIC_API_KEY`          | server              | Lab AI experiment (Phase 5)                                      |
| `RESEND_API_KEY`             | server              | Contact form delivery (Phase 6)                                  |

Never commit `.env.local` or any real secret.

## Project structure

```
src/
  app/            Routes, metadata routes, error & not-found pages
  components/
    ui/           Design-system components (Button, TextLink, Tag, StatusIndicator, Vector, …)
    layout/       Container, Grid/Col, Section, SkipLink
    sections/     Page-level compositions
    motion/       Signature motion components
  features/       Self-contained features (Lab experiments, contact)
  lib/            Content-field helpers, metadata, server utilities
  content/        Profile, capabilities, projects, Lab registries
  config/         Site, navigation, environment
  types/          Shared types
  styles/         Tokens (Tailwind @theme), motion, globals, fonts
public/           Static assets
tests/            End-to-end / cross-cutting tests
docs/             Brand, design system, architecture, content, roadmap, quality, decisions
```

Imports use the `@/` alias, e.g. `import { siteConfig } from "@/config/site"`.

## Editing personal information

All personal facts live in [`src/content/profile.ts`](src/content/profile.ts). Each one is either `draft(...)` or `verified(...)`:

- **Draft** values appear in development (marked) and are **never rendered in production**.
- Change a value to `verified(...)` only once it is confirmed accurate.
- Employment, education and profile links are lists of individually verified entries.
- The contact email is set with `CONTACT_EMAIL`, not in source code.

Navigation lives in [`src/config/navigation.ts`](src/config/navigation.ts); a page appears in menus and the sitemap only after its `ready` flag is set to `true`.

## Contributing guidelines

Read [CLAUDE.md](CLAUDE.md) and the documents in [docs/](docs/) before making changes. Key rules: follow the established design system (tokens only), never publish unverified personal information, meet WCAG 2.2 AA, and keep within the performance budgets in [docs/QUALITY_STANDARDS.md](docs/QUALITY_STANDARDS.md).
