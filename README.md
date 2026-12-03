# From Vision to Value

Portfolio website of a Software, AI & Digital Product Engineer. It is built to demonstrate engineering through working functionality, not just marketing claims.

> **Status (2026-12-03):** feature-complete and production-ready pending your configuration. All public pages are live: Home, Work (six case studies), Expertise, Lab (nine working exhibits), Approach, About and Contact, plus the portfolio assistant. Personal information you haven't verified yet stays hidden. The site hasn't been deployed or pushed to GitHub yet. See [docs/FINAL_RELEASE_REPORT.md](docs/FINAL_RELEASE_REPORT.md) for the verified feature checklist and what is left for you to configure.

## Documentation

| Read this                                                                                                                                                      | To                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md)                                                                                                                       | Update your personal information, experience, projects, screenshots, availability; switch on email and AI |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)                                                                                                                       | Deploy (Vercel or your own server), configure environment variables, run post-deploy checks, maintain     |
| [docs/FINAL_RELEASE_REPORT.md](docs/FINAL_RELEASE_REPORT.md)                                                                                                   | See what is verified, test results and remaining manual tasks                                             |
| [docs/QA_REPORT.md](docs/QA_REPORT.md) · [docs/PERFORMANCE_REPORT.md](docs/PERFORMANCE_REPORT.md) · [docs/ACCESSIBILITY_AUDIT.md](docs/ACCESSIBILITY_AUDIT.md) | Check test, security, performance and accessibility evidence                                              |
| [CLAUDE.md](CLAUDE.md) and the rest of [docs/](docs/)                                                                                                          | Change the code or design (rules, design system, architecture, decisions)                                 |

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

Open <http://localhost:3000>. Without any environment variables the site runs fully: AI features use their demo and local modes, and the contact page explains that it isn't set up yet. In development, <http://localhost:3000/dev/drafts> lists every personal field still marked **draft** (hidden in production).

Fonts (Space Grotesk, Inter, JetBrains Mono) are installed as npm packages and self-hosted, so builds work offline.

## Testing

| Command              | What it runs                                                                                                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`           | Vitest unit and integration tests (`tests/unit`, `tests/integration`)                                                                                                                        |
| `npm run test:watch` | Vitest in watch mode                                                                                                                                                                         |
| `npm run test:e2e`   | Playwright end-to-end tests against a production build (run `npm run build:e2e` first: it builds with test settings and ignores real keys in your `.env`). Uses your installed Google Chrome |

`npm run verify` runs format check, lint, token guard, typecheck, unit/integration tests and the production build.

Full QA run: `npm run verify && npm run test:e2e`. Results, the security review and known limitations are in [docs/QA_REPORT.md](docs/QA_REPORT.md); performance and SEO measurements in [docs/PERFORMANCE_REPORT.md](docs/PERFORMANCE_REPORT.md).

On Windows, run Vitest from PowerShell, cmd or CI: under Git Bash it currently fails before running ("Vitest failed to find the runner"; see QA_REPORT §5).

## Continuous integration

GitHub Actions runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml) on every push to `main` and every pull request targeting `main`. One job, on `ubuntu-latest`, with Node.js from [`.nvmrc`](.nvmrc):

1. `npm ci` (npm cache keyed on `package-lock.json`)
2. `npm run lint`, then `npm run format:check` and `npm run lint:tokens`
3. `npm run typecheck`
4. `npm test` (Vitest unit and integration tests)
5. `npm run build` (Next.js build cache restored between runs)
6. Playwright browser dependencies (system libraries; Google Chrome is preinstalled on the runner and installed only if missing)
7. `npm run test:e2e` (desktop and Pixel 7 profiles, axe accessibility checks, two production servers)

**Artifacts** (kept 14 days):

| Artifact              | When                   | Contents                                                                     |
| --------------------- | ---------------------- | ---------------------------------------------------------------------------- |
| `playwright-report`   | Every completed run    | HTML report and `junit.xml`                                                  |
| `playwright-failures` | Only when a step fails | Screenshots, traces and error context for each failed test (`test-results/`) |

Failed end-to-end tests also appear as annotations on the pull request.

**Secrets**

| Secret                                                  | Required for CI        | Notes                                                                                                                                                                |
| ------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _(none)_                                                | —                      | The pipeline needs no secrets: AI features run in their demo and local modes, and the contact form is tested with fake values while `/api/contact` is mocked         |
| `ANTHROPIC_API_KEY`                                     | No: don't add it to CI | Deployment only (live AI in Cortex and the assistant). The workflow sets it to an empty string, so no paid call can run in CI even if a secret with this name exists |
| `RESEND_API_KEY`, `CONTACT_EMAIL`, `CONTACT_FROM_EMAIL` | No                     | Deployment only (email delivery). CI uses the public test address `hello@portfolio.test`                                                                             |

Configure deployment variables in your hosting provider, not in the workflow. Never commit real values (see [Environment variables](#environment-variables)). The workflow has read-only repository permissions (`contents: read`).

**Run the same checks locally**

```bash
npm ci
npm run lint && npm run format:check && npm run lint:tokens
npm run typecheck
npm test
npm run build:e2e               # production build with test settings (ignores keys in .env)
CI=true npm run test:e2e        # CI reporters, 2 workers, 1 retry
```

On Windows PowerShell, set `$env:CI="true"` before `npm run test:e2e`, and run `npm test` from PowerShell or cmd (see Testing).

**Status:** the workflow hasn't run on GitHub yet. This repository has no remote configured, so no remote run exists. The equivalent checks pass locally (see `docs/QA_REPORT.md`). After pushing, consider making the CI job a required status check for `main` in the branch protection settings.

## Cortex (Lab)

`/lab/cortex` is an AI knowledge workspace over five synthetic documents.

- **Demo mode** works with no configuration. It is a labelled simulation: deterministic retrieval and quoted answers, run in the browser.
- **Live AI mode** is enabled when `ANTHROPIC_API_KEY` is set on the server. Optional tuning: `CORTEX_MODEL`, `CORTEX_EFFORT`, `CORTEX_MAX_TOKENS`, `CORTEX_RATE_LIMIT`, `CORTEX_DAILY_LIMIT` (see `.env.example`). Also set a spending limit in your provider account.

The architecture, protections and test results are documented in [docs/decisions/0007-cortex-ai-workspace.md](docs/decisions/0007-cortex-ai-workspace.md) and the case study at `/work/cortex`.

## FlowPilot (Lab)

`/lab/flowpilot` is a visual workflow editor: triggers, actions and if/else conditions on a canvas, validated before each run and executed step by step against synthetic data. Three workflows are included (customer onboarding, invoice processing, support ticket classification). All integrations are simulated; nothing leaves the browser.

The engine (`src/features/flowpilot/engine/`) has no framework imports and is tested directly. Data model, execution strategy and validation rules: [docs/decisions/0008-flowpilot-workflow-editor.md](docs/decisions/0008-flowpilot-workflow-editor.md) and the case study at `/work/flowpilot`.

## Maison, Orbit, Finora (Lab)

Three focused product demonstrations, each with its own scoped visual identity inside the portfolio frame (ADR 0009):

- `/lab/maison`: storefront with filters, variants, cart, pricing and a simulated checkout (no payment fields).
- `/lab/orbit`: business dashboard over synthetic accounts and deals, with filters, analytics, charts and local updates.
- `/lab/finora`: mobile-first personal finance app with budgets, transaction filters and charts.

All data is synthetic. Logic lives in each feature's `engine/` folder with unit tests; `tests/e2e/products.spec.ts` covers key interactions and runs axe accessibility checks.

## Engineering laboratory (`/lab`)

`/lab` presents nine numbered exhibits: the five products above, **Pulse** (synthetic service telemetry with failure injection and incidents, next to two real measurements), and three experiments: **API Explorer** (real requests to local demo endpoints under `/api/lab/demo/*`: validation, 404, 409, 413, 415, 429, timeouts), **Event Stream** (Poisson event stream, ring-buffer aggregation, canvas chart) and **Procedural Geometry** (parametric meshes, rotation matrices, perspective projection). Experiments are lazy-loaded where expensive, pause when not visible, and explain what they demonstrate, how they work, the concepts involved and their limits. See ADR 0010.

## Portfolio assistant

The header's **Ask** button opens an assistant that answers questions about projects, capabilities, methods and the published profile, with links to case studies. By default it uses local portfolio search (no API key, no model). Optional AI answers use `ANTHROPIC_API_KEY` with `ASSISTANT_*` settings (see `.env.example`); the default model is `claude-haiku-5-5`. Unpublished facts (experience, employers, availability…) are answered by rule as "not published", never by a model. Design, injection defences and cost estimates: [docs/decisions/0011-portfolio-assistant.md](docs/decisions/0011-portfolio-assistant.md).

## Methodology (`/approach`)

The homepage's "How I work" section and `/approach` (alias `/process`) present the five-stage methodology (Vision, Blueprint, Build, Launch, Value) with an interactive visualisation, deliverables and decisions per stage, examples from the case studies, and a business challenge explorer. Content: `src/content/process.ts`; see ADR 0012.

## About and personal content

`/about` and the homepage introduction read every personal fact from `src/content/profile.ts`. Sections stay hidden in production until their fields are `verified(...)`: name, introduction, location, years of experience, the experience timeline, education, collaboration, career direction and availability. To add a résumé, put the PDF in `/public` and set `cvFile: verified("/resume.pdf")`; to add a photo, place an authentic image in `/public` and set `portrait: verified({ src, alt, width, height })`. Both render only when the file exists. See ADR 0013.

`/contact` picks its mode from configuration at request time. With `RESEND_API_KEY`, `CONTACT_EMAIL` and `CONTACT_FROM_EMAIL` set, the form sends email and reports success only when the provider accepts it. With only `CONTACT_EMAIL`, it prepares the message for the visitor's own email app and says nothing was sent. With neither, the form is hidden. Add GitHub, LinkedIn or OnlineJobs.ph links in `src/content/profile.ts`; only valid URLs appear. See ADR 0014.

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

| Command                           | Purpose                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------- |
| `npm run dev`                     | Development server with hot reload                                              |
| `npm run build`                   | Production build                                                                |
| `npm run start`                   | Serve the production build                                                      |
| `npm run lint` / `lint:fix`       | ESLint (check / auto-fix)                                                       |
| `npm run format` / `format:check` | Prettier (write / check), including Tailwind class sorting                      |
| `npm run lint:tokens`             | Fail on Tailwind default-theme utilities that bypass the design tokens          |
| `npm run typecheck`               | Generate route types, then `tsc --noEmit`                                       |
| `npm run check`                   | Format check + lint + token guard + typecheck                                   |
| `npm run verify`                  | `check` + unit/integration tests + production build. Run before every commit/PR |
| `npm test` / `npm run test:e2e`   | Vitest / Playwright (see Testing)                                               |
| `npm run capture:covers`          | Re-capture project screenshots from a running build (USER_GUIDE §6)             |

## Environment variables

Defined and documented in [`.env.example`](.env.example), validated at startup by [`src/config/env.ts`](src/config/env.ts) (public) and [`src/config/env.server.ts`](src/config/env.server.ts) (server-only). Invalid values fail fast with a readable error.

| Variable                     | Scope               | Purpose                                                                                                         |
| ---------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`       | public (build time) | Canonical origin for metadata and sitemap                                                                       |
| `NEXT_PUBLIC_ALLOW_INDEXING` | public (build time) | `true` only in production; otherwise `noindex` + robots disallow                                                |
| `CONTACT_EMAIL`              | server              | Public contact address (omitted from UI when empty). Same value at build and runtime; rebuild after changing it |
| `ANTHROPIC_API_KEY`          | server              | Optional AI: Cortex live mode and the assistant's AI mode (tuning: `CORTEX_*`, `ASSISTANT_*`)                   |
| `RESEND_API_KEY`             | server              | Contact form delivery (with `CONTACT_EMAIL` + `CONTACT_FROM_EMAIL`)                                             |
| `CONTACT_FROM_EMAIL`         | server              | Verified sender for contact email, e.g. `Portfolio <hello@your-domain>`                                         |
| `CONTACT_RATE_LIMIT`         | server              | Messages per visitor per 10 minutes (default 3)                                                                 |
| `CONTACT_DAILY_LIMIT`        | server              | Messages per day for the whole site (default 50)                                                                |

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
public/           Static assets, project screenshots (public/work/<slug>/)
scripts/          Token guard, cover-screenshot capture
tests/            unit/ and integration/ (Vitest), e2e/ (Playwright)
docs/             Brand, design system, architecture, content, roadmap, quality, decisions
```

Imports use the `@/` alias, e.g. `import { siteConfig } from "@/config/site"`.

## Editing expertise

Everything shown on `/expertise` and in the homepage capabilities section lives in [`src/content/expertise.ts`](src/content/expertise.ts). No component changes are needed:

- **Business objectives:** title, scope, promise, problems, offers, approaches, deliverables, related project / Lab slugs and CTA label.
- **Technical disciplines:** focus, scope, supported objectives and technologies.

Technology lists start as `draft([...])`. They appear in development with a "Draft · verify" marker and are hidden in production until you change them to `verified([...])`. Related projects appear only once they are verified in `src/content/projects.ts`.

## Adding a project

Projects live in [`src/content/projects.ts`](src/content/projects.ts) as typed records. Each one declares:

- `kind`: `demonstration` · `commercial` · `open-source`
- `status`: `planned` · `in-progress` · `completed`
- `publication`: `draft` (development only) · `verified` (public)

Only **verified + completed** projects appear in the gallery and on the homepage. Verified unfinished work appears under "In development", clearly labelled. Every result needs a `source`, and links must be real `https://` URLs; the build fails otherwise. Put screenshots under `public/work/<slug>/` and reference them in `media`; until then, a labelled design plate is shown. Every published project currently has a real screenshot.

Six projects are published, all personal demonstrations: Cortex, FlowPilot, Maison, Orbit, Finora and Pulse. A seventh, this site as a case study (Colophon), is an unpublished draft (`publication: "draft"`) and appears only in development. Step-by-step instructions, including screenshots (`npm run capture:covers`): [docs/USER_GUIDE.md](docs/USER_GUIDE.md#5-add-or-edit-portfolio-projects).

## Editing personal information

All personal facts live in [`src/content/profile.ts`](src/content/profile.ts). Each one is either `draft(...)` or `verified(...)`:

- **Draft** values appear in development (marked) and are **never rendered in production**.
- Change a value to `verified(...)` only once it is confirmed accurate.
- Employment, education and profile links are lists of individually verified entries.
- The contact email is set with `CONTACT_EMAIL`, not in source code.

### Availability

Set `availability` in `src/content/profile.ts`. The indicator appears in the header (wide screens), the mobile menu and the footer:

```ts
availability: verified({ status: "open", asOf: "2026-12-01", note: "From January" }),
// status: "open" | "limited" | "unavailable"
```

Leave it as `draft(null)` to hide the indicator everywhere.

### Professional links

Add entries to `links` in `src/content/profile.ts`:

```ts
links: [
  verified({ platform: "github", label: "GitHub", href: "https://github.com/<handle>" }),
  verified({ platform: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/<handle>" }),
],
```

A link is shown only if it is verified (in production) and its `href` is a valid `https://` URL with a real hostname. Placeholders such as `<handle>`, `your-name` or `example.com`, non-https URLs and duplicates are hidden automatically. When no valid links exist, the “Elsewhere” section is not rendered.

### Navigation

Routes and navigation live in [`src/config/navigation.ts`](src/config/navigation.ts). Each route has a status:

| Status    | Linked in menus | Sitemap | Search indexing     |
| --------- | --------------- | ------- | ------------------- |
| `live`    | yes             | yes     | yes (in production) |
| `preview` | yes             | no      | noindex             |
| `planned` | no              | no      | —                   |

Move a route to `live` only when its page is complete.

## Contributing guidelines

Read [CLAUDE.md](CLAUDE.md) and the documents in [docs/](docs/) before making changes. Key rules: follow the established design system (tokens only), never publish unverified personal information, meet WCAG 2.2 AA, and keep within the performance budgets in [docs/QUALITY_STANDARDS.md](docs/QUALITY_STANDARDS.md).
