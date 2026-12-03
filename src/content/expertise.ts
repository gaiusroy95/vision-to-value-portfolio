import { draft } from "@/lib/content/fields";
import { type BusinessObjective, type ObjectiveId, type TechGroup } from "@/types/content";

/**
 * Expertise — the single source for capabilities (ADR 0005).
 *
 * Edit this file to change what the homepage and /expertise say; no UI code
 * needs to change. Rules (CONTENT_STRATEGY.md §2, §6):
 * - Objectives, scope lines and their wording are owner-provided (Phase 06 brief).
 * - Describe outcomes and methods. No percentages, years, client names, metrics
 *   or superlatives.
 * - Specific technologies are DRAFT until the owner confirms them; drafts render
 *   in development only.
 * - Related projects / Lab items are referenced by slug and only appear once
 *   they are verified / published.
 */

export const objectives: readonly BusinessObjective[] = [
  {
    id: "build-my-product",
    title: "Build my product",
    shortLabel: "Product",
    scope: "SaaS platforms, MVPs, web and mobile applications.",
    promise:
      "Turn a validated idea into a product people can use, built so the first release isn't a dead end.",
    problems: [
      "You have an idea worth testing, but nothing real to put in front of users yet.",
      "The first version has to ship quickly without turning into a rewrite six months later.",
      "You need one person who can carry the product from scope to deployment.",
    ],
    offers: [
      "An MVP scoped around the smallest version that proves value",
      "Web applications and SaaS platforms: accounts, roles, billing, admin",
      "Mobile applications that share logic and data with the web product",
      "A clear path from first release to the next iterations",
    ],
    approaches: [
      {
        title: "Blueprint before code",
        detail:
          "A written scope of users, features, data and risks, agreed before anything is built.",
      },
      {
        title: "Typed end to end",
        detail:
          "Shared types between interface, API and database, so changes break loudly, not silently.",
      },
      {
        title: "Small, frequent releases",
        detail: "Working software early and often, with each release deployed automatically.",
      },
      {
        title: "Quality budgets from day one",
        detail: "Accessibility and performance measured from the first commit, not retrofitted.",
      },
    ],
    deliverables: [
      "Product blueprint and technical scope",
      "Deployed application with automated releases",
      "Source code, documentation and handover",
      "Backlog for the next iteration",
    ],
    relatedProjects: [],
    relatedLab: ["orbit", "finora", "procedural-geometry", "brief-to-blueprint"],
    cta: "Discuss your product",
  },
  {
    id: "make-it-intelligent",
    title: "Make it intelligent",
    shortLabel: "AI",
    scope: "AI agents, RAG, conversational AI, intelligent systems.",
    promise:
      "Add AI that does real work inside your product or operations, with answers you can trace and costs you can control.",
    problems: [
      "Knowledge is spread across documents and tools nobody can search well.",
      "Teams answer the same questions and repeat the same steps every day.",
      "You want AI in the product, but it has to be reliable, measurable and safe.",
    ],
    offers: [
      "AI agents that act through your tools and APIs",
      "Retrieval-augmented generation (RAG) over your own documents and data",
      "Conversational interfaces for customers or internal teams",
      "AI features embedded in existing products and workflows",
    ],
    approaches: [
      {
        title: "Retrieval with sources",
        detail: "Answers grounded in your content, with the source shown alongside them.",
      },
      {
        title: "Structured outputs",
        detail: "Model responses validated against schemas before anything acts on them.",
      },
      {
        title: "Evaluation sets",
        detail: "Test questions with expected answers, run before and after every change.",
      },
      {
        title: "Guardrails",
        detail:
          "Rate limits, cost caps, input checks and human review where the risk calls for it.",
      },
    ],
    deliverables: [
      "Working assistant or agent connected to your systems",
      "Evaluation set and quality report",
      "Versioned prompts and retrieval configuration",
      "Usage and cost monitoring",
    ],
    relatedProjects: [],
    relatedLab: ["cortex", "brief-to-blueprint"],
    cta: "Discuss an AI feature",
  },
  {
    id: "automate-my-business",
    title: "Automate my business",
    shortLabel: "Automation",
    scope: "Business workflows, API integrations, data processing.",
    promise:
      "Connect the tools you already use so data moves on its own, reliably, and people stop copying it by hand.",
    problems: [
      "People copy the same data between tools every day.",
      "Systems don't talk to each other, so reports are always out of date.",
      "Existing scripts fail silently and nobody notices until something is wrong.",
    ],
    offers: [
      "Automated workflows across your business tools",
      "API integrations and webhooks between systems",
      "Data processing, transformation and synchronisation jobs",
      "Small internal tools for the steps that still need a person",
    ],
    approaches: [
      {
        title: "Retry-safe by design",
        detail: "Idempotent integrations that can run twice without creating duplicates.",
      },
      {
        title: "Failures are visible",
        detail: "Queues, dead-letter handling and alerts that reach the right person.",
      },
      {
        title: "Readable logs",
        detail: "Every run leaves a trace a non-engineer can follow.",
      },
      {
        title: "Mapped before automated",
        detail: "Each workflow is documented as a diagram before it's built.",
      },
    ],
    deliverables: [
      "Running integrations with monitoring",
      "Workflow diagrams and runbooks",
      "Error alerts routed to an owner",
    ],
    relatedProjects: [],
    relatedLab: ["flowpilot", "integration-pipeline"],
    cta: "Discuss an automation",
  },
  {
    id: "grow-my-store",
    title: "Grow my store",
    shortLabel: "Commerce",
    scope: "Shopify, e-commerce, custom commerce experiences.",
    promise:
      "A store that loads fast, feels like your brand and stays connected to the systems behind it.",
    problems: [
      "The store looks and behaves like every other theme.",
      "Slow pages or a clumsy checkout cost sales.",
      "Store, inventory, shipping and marketing tools aren't connected.",
    ],
    offers: [
      "Shopify storefronts and custom theme development",
      "Custom and headless commerce experiences",
      "Integrations between store, inventory, shipping and marketing",
      "Speed and usability improvements to existing stores",
    ],
    approaches: [
      {
        title: "Performance budgets",
        detail: "Product and checkout pages measured against load-time targets.",
      },
      {
        title: "Mobile-first purchase flows",
        detail: "Accessible paths from product to payment on small screens first.",
      },
      {
        title: "Structured product data",
        detail: "Catalogue data that search engines and integrations can read.",
      },
      {
        title: "Events, not exports",
        detail: "Orders and stock changes flow to business systems as they happen.",
      },
    ],
    deliverables: [
      "Launched or improved storefront",
      "Connected order and inventory flows",
      "Before-and-after performance measurements",
    ],
    relatedProjects: [],
    relatedLab: ["maison"],
    cta: "Discuss your store",
  },
  {
    id: "improve-my-software",
    title: "Improve my software",
    shortLabel: "Modernisation",
    scope: "Modernisation, performance, reliability, maintenance.",
    promise:
      "Make an existing system faster, safer and easier to change, without stopping the business for a rewrite.",
    problems: [
      "The application is slow, fragile or hard to change.",
      "Dependencies are outdated and security updates keep piling up.",
      "The people who built it have moved on, and so has the knowledge.",
    ],
    offers: [
      "Codebase audits with a prioritised improvement plan",
      "Incremental modernisation, one module at a time",
      "Performance and reliability improvements",
      "Ongoing maintenance and dependency updates",
    ],
    approaches: [
      {
        title: "Measure first",
        detail: "Baselines for speed, errors and test coverage before anything changes.",
      },
      {
        title: "Strangler migrations",
        detail: "New parts replace old ones gradually while the system keeps running.",
      },
      {
        title: "Tests around risk",
        detail: "Automated tests added where a change could break things, before refactoring.",
      },
      {
        title: "Knowledge written down",
        detail: "Documentation produced as the system is understood, not after.",
      },
    ],
    deliverables: [
      "Audit report with prioritised findings",
      "Before-and-after measurements",
      "Test suite and automated checks",
      "Maintenance plan",
    ],
    relatedProjects: [],
    relatedLab: ["api-explorer", "site-telemetry"],
    cta: "Discuss your system",
  },
  {
    id: "scale-my-systems",
    title: "Scale my systems",
    shortLabel: "Scale",
    scope: "Backend architecture, databases, cloud, and DevOps.",
    promise:
      "Foundations that keep up with growth: architecture, data and infrastructure you can deploy and observe with confidence.",
    problems: [
      "Growth in traffic or data is exposing limits in the current architecture.",
      "Deployments are manual, slow or risky.",
      "Database performance degrades as the product grows.",
    ],
    offers: [
      "Backend and API architecture designed for growth",
      "Database design, indexing and migration strategy",
      "Cloud infrastructure and automated deployment pipelines",
      "Observability: logging, metrics and alerting",
    ],
    approaches: [
      {
        title: "Decisions on record",
        detail: "Architecture decision records for every significant choice.",
      },
      {
        title: "Infrastructure as code",
        detail: "Environments defined in version control and reproducible on demand.",
      },
      {
        title: "Tested under pressure",
        detail: "Load and failure testing before a launch, not after an incident.",
      },
      {
        title: "Cost in view",
        detail: "Infrastructure choices weighed against what they cost to run.",
      },
    ],
    deliverables: [
      "Architecture documentation and diagrams",
      "Automated deployment pipeline",
      "Database schema and migration plan",
      "Monitoring dashboards and alerts",
    ],
    relatedProjects: [],
    relatedLab: ["pulse", "event-stream", "schema-studio", "site-telemetry"],
    cta: "Discuss your architecture",
  },
];

const VERIFY = "Keep only technologies you actually use; then mark verified().";

export const techGroups: readonly TechGroup[] = [
  {
    id: "frontend",
    name: "Frontend",
    focus: "Interfaces for web applications, SaaS products, mobile apps and storefronts.",
    scope: ["Web applications", "Mobile interfaces", "Storefronts", "Accessibility", "Performance"],
    supports: ["build-my-product", "grow-my-store", "improve-my-software"],
    technologies: draft(["React", "Next.js", "TypeScript", "Tailwind CSS", "React Native"], VERIFY),
  },
  {
    id: "backend",
    name: "Backend",
    focus: "Application logic, APIs and services that products and integrations depend on.",
    scope: ["API design", "Authentication", "Business logic", "Background jobs"],
    supports: ["build-my-product", "scale-my-systems", "automate-my-business"],
    technologies: draft(["Node.js", "TypeScript", "REST", "GraphQL"], VERIFY),
  },
  {
    id: "ai",
    name: "AI",
    focus: "Language-model features, agents and retrieval systems that work with your own data.",
    scope: ["AI agents", "RAG", "Conversational AI", "Evaluation", "Guardrails"],
    supports: ["make-it-intelligent", "automate-my-business"],
    technologies: draft(["Claude API", "OpenAI API", "Vector databases", "Embeddings"], VERIFY),
  },
  {
    id: "automation",
    name: "Automation",
    focus: "Workflows and integrations that move data between systems without manual steps.",
    scope: ["Workflow automation", "API integrations", "Webhooks", "Scheduled jobs"],
    supports: ["automate-my-business", "grow-my-store"],
    technologies: draft(["Webhooks", "Message queues", "Workflow tools"], VERIFY),
  },
  {
    id: "ecommerce",
    name: "E-commerce",
    focus: "Storefronts, checkout flows and the integrations that keep commerce running.",
    scope: ["Shopify", "Custom storefronts", "Checkout", "Commerce integrations"],
    supports: ["grow-my-store"],
    technologies: draft(["Shopify", "Liquid", "Shopify Storefront API", "Stripe"], VERIFY),
  },
  {
    id: "data",
    name: "Data",
    focus: "How information is modelled, stored, processed and kept consistent.",
    scope: ["Database design", "Data processing", "Migrations", "Search"],
    supports: ["scale-my-systems", "automate-my-business", "make-it-intelligent"],
    technologies: draft(["PostgreSQL", "Redis", "SQL"], VERIFY),
  },
  {
    id: "infrastructure",
    name: "Infrastructure",
    focus: "Where software runs, how it is deployed and how you know it is healthy.",
    scope: ["Cloud hosting", "CI/CD", "Containers", "Observability"],
    supports: ["scale-my-systems", "improve-my-software"],
    technologies: draft(["Docker", "GitHub Actions", "Vercel", "AWS"], VERIFY),
  },
  {
    id: "quality",
    name: "Quality Engineering",
    focus: "Practices that keep software correct, accessible and fast as it changes.",
    scope: ["Automated testing", "Accessibility checks", "Performance budgets", "Code review"],
    supports: ["improve-my-software", "build-my-product"],
    technologies: draft(["Playwright", "Vitest", "axe-core", "Lighthouse"], VERIFY),
  },
];

/* ── Lookups ─────────────────────────────────────────────────────────── */

export const getObjective = (id: ObjectiveId) =>
  objectives.find((objective) => objective.id === id);

/** "01".."06" — position in the list, so reordering never needs renumbering. */
export const objectiveIndex = (id: ObjectiveId) =>
  String(objectives.findIndex((objective) => objective.id === id) + 1).padStart(2, "0");

/** Interface copy for the expertise sections. */
export const expertiseCopy = {
  home: {
    eyebrow: "Expertise",
    title: "Six outcomes, one engineer.",
    lede: "Start from what your business needs. Each outcome below explains the problems it solves, what gets delivered and how.",
    all: "All expertise in detail",
  },
  page: {
    index: "02",
    eyebrow: "Expertise",
    title: "What I build.",
    lede: "Organised around the outcomes businesses ask for, from a first product to systems that scale. Each one lists the problems it solves, what I deliver and how I approach it.",
    contents: "Contents",
  },
  labels: {
    problems: "Problems it solves",
    offers: "What I deliver",
    approaches: "How I approach it",
    deliverables: "Typical deliverables",
    related: "Related work",
    caseStudy: "Case study",
    tryDemo: "Try the demo",
    openExperiment: "Open the experiment",
    relatedEmpty: "Case studies for this area are being prepared. Only verified work is published.",
    seeWork: "See all work",
    lab: "From the Lab",
  },
  tech: {
    index: "07",
    eyebrow: "Technical expertise",
    title: "The disciplines behind the outcomes.",
    lede: "Eight areas of engineering, and which of the six outcomes each one serves. No ratings or percentages: the work is the evidence.",
    supports: "Supports",
    technologies: "Technologies",
  },
} as const;
