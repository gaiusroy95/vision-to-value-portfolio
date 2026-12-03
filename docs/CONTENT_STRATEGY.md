# Content Strategy

> How the site speaks, what it says, and how it stays truthful.

---

## 1. Content Goals

1. **Clarity in 10 seconds:** who, what, for whom, where the proof is.
2. **Proof over claims:** every capability links to a case study, a working Lab experiment, or the Colophon.
3. **Dual readership:** plain-language summaries for business readers; depth on demand for engineers.
4. **Conversion:** each page ends with one clear next step.
5. **Integrity:** zero fabricated facts.

---

## 2. Voice & Tone

| Principle | Do | Don't |
|---|---|---|
| Plain | "I build the system that sends your orders to the warehouse automatically." | "I leverage cutting-edge synergies to revolutionize logistics." |
| Specific | "Cut checkout steps from 5 to 2." *(with source)* | "Massively improved UX." |
| Honest scope | "I led the backend; a teammate built the mobile app." | "I built everything." |
| Calm confidence | "Here is how I'd approach it." | "World-class 10x engineer." |
| Human | First person singular ("I"). | Corporate "we" for a solo practice. |

Banned words: *passionate, ninja, rockstar, guru, world-class, cutting-edge, revolutionary, seamless, synergy, leverage (as verb), unleash, supercharge, game-changer, AI-powered everything* (say what the AI does).

Tone shifts by context: Home is confident and spacious; Case studies are precise and narrative; Lab is curious and explanatory; Contact is warm and direct.

---

## 3. Messaging Framework

| Layer | Message |
|---|---|
| Promise | From vision to value. |
| Positioning line | I turn business problems and ideas into reliable, intelligent digital products. |
| Identity | Software, AI & Digital Product Engineer |
| Differentiator | One engineer across the whole path (problem framing, architecture, build, AI, integration, deployment, operation), so nothing is lost in handover. |
| Reasons to believe | Case studies (Work) · Working experiments (Lab) · This site's engineering (Colophon) |
| Call to action | "Start a project" (primary) · "See the work" (secondary) · "Try the Lab" (tertiary) |

### 3.1 Capability copy pattern

> **Updated by ADR 0005.** Capabilities are written as six business objectives in the client's voice ("Build my product"). Each has a one-sentence promise, problems (from the client's side), offers, approaches (name + one-line meaning), deliverables, and a contact CTA. Technologies are draft until the owner verifies them. Edit everything in `src/content/expertise.ts`.


Each capability is described with: **problem it solves (business language) → what I build → proof link**.

> **Workflow automation:** When your team copies the same data between tools every day, I build agents and integrations that do it reliably, with logs you can check. → *See: Pipeline Under Pressure*

---

## 4. Page-Level Copy Drafts

All copy below is **DRAFT** and is to be refined in Phase 3. Headlines use the transformation device (*italic in this table* = `<Idea>`, light and muted; **bold** = `<Outcome>`, medium and full ivory).

| Page | Headline (draft) | Sub-line (draft) |
|---|---|---|
| Home | *From vision* **to value.** | I turn business problems and ideas into reliable, intelligent digital products: web, mobile, AI and the systems underneath. |
| Work | Ideas, **resolved.** | Selected projects, from the first question to the running system. |
| Lab | *Working* **proof.** | Small products built to show how I think and build. Use them. |
| Expertise | What I build. | Three areas, one goal: products that keep working after launch. |
| Approach | *A rough idea* **becomes a running product.** | Four stages, each with clear decisions and deliverables. |
| About | — | [[DRAFT: short personal narrative]] |
| Contact | *Have a vision?* **Let's turn it into value.** | Tell me what you're working on: a role, a product, a collaboration or a process to automate. (Response time shown only when verified; ADR 0014.) |
| Colophon | How this site is built. | The first case study is the one you're reading. |

---

## 5. Case Study Content Standard

> **Implemented in ADR 0006.** Every project declares its `kind` (personal demonstration · commercial · open-source) and `status` (planned · in progress · completed); both are always displayed. Only verified, completed work enters the gallery. Unfinished work is listed separately and never shows results. Records live in `src/content/projects.ts`; the build rejects results without sources, and invalid links.

1. **Only verified projects.** Each needs `status: verified`, with the owner confirming the facts, role, and permission to publish.
2. **Confidential work** is anonymized ("A logistics SME in Europe") and marked `confidential: true`. No client logos without written permission.
3. **Every metric has a source** (`source:` field). No source means no metric; describe the outcome qualitatively instead.
4. **Role clarity:** state personal contribution and team composition.
5. **Visuals:** real screenshots/diagrams only; redact sensitive data; alt text describes purpose, not appearance.
6. **Length:** 800–1,800 words; summary readable in 60 seconds via headings + outcome statements.
7. **Until real case studies exist:** Work shows the **Colophon** (this site) and Lab write-ups as the initial proof. Never placeholder "Project X" cards on public pages.

---

## 6. Personal Information: Draft Configuration

### 6.1 Verified facts (provided by the owner)

| Fact | Value |
|---|---|
| Brand name | From Vision to Value |
| Professional identity | Software, AI & Digital Product Engineer |
| Core philosophy (Phase 14) | Great ideas deserve great execution. |
| Capability areas | Software engineering; web & mobile application development; AI-powered applications; intelligent agents & automation; API integrations; SaaS & MVP development; e-commerce; database architecture & DevOps |
| Target audience | International employers & recruiters; startup founders; digital agencies; SMBs; companies seeking long-term technical partners |

**No other personal facts are verified.** Everything else is draft.

### 6.2 Draft fields (configurable in `src/content/profile.ts`; contact email via the `CONTACT_EMAIL` env var)

| Field | Status | Notes |
|---|---|---|
| `brandName`, `identity`, `philosophy` | **VERIFIED** | Owner-provided |
| `fullName` | DRAFT | Display name (About heading, assistant). Not used in structured data until verified |
| `shortBio` | DRAFT | 1–2 sentences (homepage introduction) |
| `longBio` | DRAFT | About page introduction, 1–3 paragraphs |
| `yearsOfExperience` | DRAFT | Whole years; shown only when verified |
| `careerDirection` | DRAFT | What you want to work on next |
| `collaboration` | DRAFT | 2–4 points on how you work with others |
| `location` / `timezone` / `languages` | DRAFT | About page facts |
| `availability` | DRAFT | `open`, `limited` or `unavailable`, plus the date confirmed |
| `engagementTypes` | DRAFT | Freelance, contract, full-time, partnership |
| `responseTime` | DRAFT | e.g. "two business days" (contact page, About) |
| `cvFile` | DRAFT | PDF path in `/public`; the button needs the file too |
| `portrait` | DRAFT (optional) | Authentic photo only; needs the file too |
| `links[]` | per entry | GitHub, LinkedIn, OnlineJobs.ph…; valid https URLs only |
| `experience[]`, `education[]` | per entry | **Only verified entries render** |
| Contact email | env var | `CONTACT_EMAIL`, never stored in source |

How to edit each field: [USER_GUIDE.md](USER_GUIDE.md).

### 6.3 Rendering rules for draft content

- **Development/preview:** draft values render wrapped in `DraftMarker` (amber dashed outline + `DRAFT` label).
- **Production:** draft values are **not rendered**. Components must have a graceful omission path (e.g. no location line rather than a placeholder). Pending drafts are listed on the development-only page `/dev/drafts` (and in `collectDrafts()`); the build does not fail on drafts, because every section has an omission path.
- In documentation and MDX, unknown facts are written as `[[DRAFT: description]]`; a lint step blocks these from production builds.

---

## 7. SEO Content Plan

| Page | Primary intent | Example target phrases |
|---|---|---|
| Home | Brand + role | "software and AI product engineer", "MVP development partner" |
| Expertise | Service discovery | "AI agent development", "API integration engineer", "SaaS MVP development" |
| Work/[slug] | Proof | Project-specific problem phrases |
| Lab/[slug] | Curiosity / skill demo | "AI MVP blueprint generator", "webhook retry visualizer" |
| Notes | Expertise (later) | Practical engineering topics |

Keyword use must never override the voice rules above.

---

## 8. Content Governance

- Owner approves all `verified` status changes.
- Review cadence: profile and availability monthly; case studies on each new project; Lab write-ups when experiments change.
- Each content file carries `lastReviewed` date.
- Changelog for substantive content edits lives in Git history; commit messages use the `content:` prefix.
