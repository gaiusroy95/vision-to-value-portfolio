# Brand Strategy — From Vision to Value

> Status: **Approved creative direction (Phase 0)**. Changes require a decision record in `docs/decisions/` (see `CLAUDE.md`).

---

## 1. Brand Foundation

| Element | Definition |
|---|---|
| Brand name | **From Vision to Value** |
| Professional identity | Software, AI & Digital Product Engineer |
| Promise | Business problems and ideas, turned into reliable, intelligent digital products. |
| Proof principle | *Show, don't claim.* The website is itself the first piece of evidence. Every capability claim must link to something a visitor can inspect, use, or read in depth. |
| Positioning statement | For companies and founders who need an idea shipped and kept working, From Vision to Value is an engineering partner who covers the whole path, from shaping the problem to running it in production, across web, mobile, AI, integrations and infrastructure. |

### 1.1 What makes this brand different

Most engineer portfolios list technologies. This one shows a **transformation**: how something vague becomes something exact, measurable, and useful. Being able to work across the whole stack is not the selling point in itself. It is what makes the whole path from idea to working product possible.

### 1.2 Brand attributes

| We are | We are not |
|---|---|
| Precise | Cold or robotic |
| Calm and confident | Loud, hype-driven, "10x" |
| Editorial and considered | Template-driven |
| Evidence-led | Buzzword-led |
| Business-literate | Purely technical |
| Warm (ivory, generous space) | Sterile |

---

## 2. Audience Model

| Segment | Core question when landing | What convinces them | Primary path |
|---|---|---|---|
| International employers & recruiters | "Can this person do the job, and how do they work?" | Case-study depth, code quality signals, clear stack, CV access | Home → Work → Case study → About/CV → Contact |
| Startup founders | "Can they get my MVP to market without wasting my runway?" | Process clarity, scoping ability, speed with reliability | Home → Approach → Lab ("Brief → Blueprint") → Contact |
| Digital agencies | "Can I trust them with my client and my deadlines?" | Communication standards, quality bar, integration skill | Home → Expertise → Work → Contact |
| Small & medium businesses | "Will this solve my business problem, and in language I understand?" | Plain-language outcomes, e-commerce/automation examples | Home → Expertise → relevant case study → Contact |
| Long-term technical partners | "Will they still be reliable in year two?" | DevOps, maintenance thinking, documentation habits | Approach → Colophon → Contact |

Design rule: **every page must serve both a technical and a non-technical reader**, through layers. Plain-language summary first, technical depth behind progressive disclosure (expandable spec blocks, "Engineering notes" sections).

---

## 3. Creative Concept Exploration

Three distinct concepts were explored and evaluated against four criteria.

### Concept A — "Working Drawing"

**Idea:** The site as a set of engineering drawing sheets. Each page has a title block, revision number, grid paper texture, dimension lines and callouts. Projects are presented as "sheets" in a drawing set.

- **Visual language:** Blueprint grids, hairline dimension annotations, drawing-sheet metadata, monospace callouts.
- **Strengths:** Communicates rigor immediately. Strong editorial structure. Easy to build.
- **Weaknesses:** Blueprint aesthetics are a familiar trope among engineering portfolios. The metaphor captures *structure* but not *transformation*: it shows the plan, not the journey from idea to value. It reads more architect than product engineer, and can feel cold to SMB buyers.

### Concept B — "Resolution" ✅ *(chosen)*

**Idea:** Every idea arrives in low resolution: loose, rough, uncertain. Engineering is the act of **resolving** it, step by step, into something exact, functional, and valuable. The site visualizes this through a single recurring device, **the Vector**: a line that begins as a loose, hand-drawn stroke and resolves into a precise orthogonal path that ends in a solid lime square, the **Value Node**.

- **Visual language:** Fidelity increases as you move through any narrative (rough to precise, light to medium weight, muted to bright, outline to solid, ivory to lime). A four-stage **Fidelity Scale** (Vision → Structure → Build → Value) structures case studies, the process page, and lab experiments.
- **Strengths:** The metaphor *is* the brand name, so it is recognizable and ownable. It works at every scale: a logo, a section marker, a case-study structure, a hover state. It speaks to business buyers (outcomes) and engineers (process) at the same time.
- **Weaknesses:** Needs disciplined execution to avoid becoming decorative. The line must stay a quiet structural device, never a spectacle.

### Concept C — "Open Lab"

**Idea:** The site as a running system or control room: live telemetry, an interactive terminal, real API calls, instrument panels for every capability.

- **Visual language:** Dashboards, monospace everywhere, data readouts, live status indicators.
- **Strengths:** Maximum proof of engineering ability. Memorable for technical visitors.
- **Weaknesses:** Terminal and dashboard portfolios are a well-worn developer cliché. It alienates SMBs and founders who aren't technical. Hard to make accessible (dense data, live regions). High build and maintenance cost. It risks the "excessive decorative" anti-pattern, with data shown as decoration.

### 3.1 Evaluation matrix (1–5, 5 = best)

| Criterion | A · Working Drawing | B · Resolution | C · Open Lab |
|---|:-:|:-:|:-:|
| Originality | 3 | **5** | 2 |
| Business appeal (all segments) | 3 | **5** | 2 |
| Usability & accessibility | 4 | **5** | 2 |
| Feasibility (build + maintain) | **5** | 4 | 2 |
| Metaphor fit with "From Vision to Value" | 2 | **5** | 3 |
| **Total** | 17 | **24** | 11 |

### 3.2 Decision

**Concept B, "Resolution", is the creative direction.** It borrows two elements from the other concepts, kept under control:

- From **A**: editorial rigor, meaning spec tables, metadata rails and precise annotations in case studies (without blueprint styling).
- From **C**: genuinely functional **Lab experiments** that prove capability. They live in a dedicated section, are restrained in presentation, and each one is framed as a mini case study rather than a gadget.

---

## 4. The Core Metaphor — Resolution

### 4.1 The Fidelity Scale

The four stages appear consistently across the site. They are the brand's narrative grammar.

| Stage | Code | Meaning | Glyph | Color role |
|---|---|---|---|---|
| Vision | `F0` | The idea, the problem, the ambition: still loose | Hollow circle ○ | Ivory outline |
| Structure | `F1` | Scope, architecture, data model, decisions | Circle with crosshair ⊕ | Ivory + blue hairline |
| Build | `F2` | Implementation, integration, testing, deployment | Square outline □ with blue edge | Electric blue |
| Value | `F3` | Measurable outcome, shipped and running | Solid lime square ■ | Lime |

**Five-stage methodology (ADR 0012).** The engineering process has five stages mapped onto these four levels: Vision F0, Blueprint F1, Build F2, Launch F2 (verification before value), Value F3. No new glyphs; case studies keep the four sections.

### 4.2 The Vector (signature device)

- A single continuous line. At its origin it is an organic, slightly irregular stroke (*vision*). Along its length it straightens and snaps to 90° angles (*structure/build*). It terminates in the **Value Node**, a solid lime square.
- **Usage:** hero composition (once, large), section dividers (small, static), case-study stage rail (vertical), the logo mark (abstracted).
- **Rules:** Only one animated Vector per page. It never loops, never follows the cursor, and never decorates without marking progression.

### 4.3 The Value Node

The solid lime square is the brand's most recognizable mark, and its scarcity is what gives it meaning. It appears **only** where value is delivered or where the visitor's next valuable action lies:
- Outcome statements in case studies
- The primary call to action
- The active navigation indicator
- The end of the Vector

### 4.4 Typographic transformation

The metaphor also lives in type: **light, muted = idea; medium, full ivory = delivered** (one family, Space Grotesk; see ADR 0002).
Example headline: *"A rough idea"* → **"a running product."**
Use this device in at most **one headline per page**.

---

## 5. Verbal Identity

### 5.1 Voice

- **Clear over clever.** Short sentences. Concrete nouns. Active verbs.
- **Outcome first, method second.** Lead with what changed for the business, then how.
- **Honest scope.** State what was done personally vs. by a team. Never inflate.
- **Quietly confident.** No superlatives ("world-class", "cutting-edge", "passionate", "ninja", "rockstar").

### 5.2 Messaging hierarchy

1. **Headline promise:** From vision to value. I turn business problems and ideas into reliable, intelligent digital products.
2. **Supporting proof:** case studies (Work), working experiments (Lab), the site itself (Colophon).
3. **Capability clusters:** Products (web, mobile, SaaS/MVP, e-commerce) · Intelligence (AI apps, agents, automation) · Foundations (APIs & integrations, databases, DevOps).
4. **Working model:** a transparent four-stage process mapped to the Fidelity Scale.
5. **Invitation:** a clear, low-friction contact path.

### 5.3 Taglines (approved options)

- "From vision to value." *(primary)*
- "Ideas, resolved."
- "Built to run, not just to launch."

---

## 6. Integrity Policy (non-negotiable)

- No fabricated employers, clients, testimonials, logos, metrics, awards, or years of experience.
- Unknown personal facts are **configurable draft fields**, visibly marked during development and blocked from production publication (see `CONTENT_STRATEGY.md §6`).
- Lab experiments label simulated behavior as **simulation**, and sample data as **sample data**.
- Metrics in case studies require a source note (e.g. "measured with Lighthouse, mobile, on date X").
