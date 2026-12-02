import { type Project } from "@/types/content";

/**
 * Project registry (ADR 0006). The single source for /work, /work/[slug],
 * the homepage selection and "related work" on /expertise.
 *
 * Integrity rules (CLAUDE.md §5, CONTENT_STRATEGY.md §5):
 * - Never invent clients, testimonials, employment, revenue or metrics.
 * - `kind` says exactly what the work is: demonstration · commercial · open-source.
 * - `status` says how far it is: planned · in-progress · completed.
 *   Only `completed` work appears in the main gallery; unfinished work is
 *   shown separately and labelled as such.
 * - `results` require a `source`. Leave empty until something is measured.
 * - `publication: "draft"` renders in development only (marked). Change to
 *   "verified" only when every statement is true and approved.
 *
 * The six demonstration projects below are PLANNED CONCEPTS drafted in
 * Phase 07 from their names only. Confirm or rewrite each concept before
 * building it; nothing about them is complete.
 */

const CONCEPT_NOTE =
  "Concept drafted in Phase 07 from the project name only. Confirm problem, scope and stack before building; keep status `planned` until work starts.";

export const projects: readonly Project[] = [
  {
    slug: "colophon",
    name: "From Vision to Value",
    tagline: "This portfolio, designed and engineered as a working product.",
    kind: "demonstration",
    status: "in-progress",
    publication: "draft",
    categories: ["interactive"],
    objectives: ["build-my-product"],
    order: 0,
    year: 2026,
    client: null,
    problem:
      "A portfolio that only claims engineering ability is easy to ignore. This site has to demonstrate it through how it is built, measured and documented.",
    users: [
      "International employers and recruiters",
      "Startup founders",
      "Digital agencies",
      "Small and medium-sized businesses",
    ],
    contribution: {
      role: "Creative direction and engineering",
      team: "Solo, with AI-assisted implementation",
      responsibilities: [
        "Brand concept, design system and content strategy",
        "Application architecture and implementation",
        "Accessibility and performance verification",
      ],
    },
    solution:
      "A statically generated Next.js site built on a token-enforced design system, with a signature Canvas 2D hero, honest draft gating for unverified content, and decision records for every significant choice.",
    architecture: {
      summary:
        "Static generation for every content route; typed content modules as the single source of truth; client JavaScript limited to navigation, the hero canvas and the page transition.",
      components: [
        {
          name: "Content layer",
          responsibility:
            "Typed modules with draft/verified fields; drafts never reach production.",
        },
        {
          name: "Design tokens",
          responsibility:
            "Tailwind v4 theme with default scales removed and a build-time token guard.",
        },
        {
          name: "Hero engine",
          responsibility:
            "Canvas 2D renderer, lazy-loaded on capable desktops; static SVG elsewhere.",
        },
        {
          name: "Global layout",
          responsibility: "Sticky header, native-dialog mobile menu, closing-statement footer.",
        },
      ],
    },
    features: [
      "Signature hero animation with a static, zero-JS fallback",
      "Route status model: live, preview and planned pages",
      "Accessible mobile navigation built on the native dialog element",
      "Development-only design-system preview and draft report",
    ],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Zod", "Playwright"],
    decisions: [
      {
        decision: "Canvas 2D instead of React Three Fiber for the hero",
        rationale:
          "A 3D library alone would exceed the JavaScript budget for a single illustration.",
        tradeOff: "No real lighting model; facet shading is approximated by hand.",
      },
      {
        decision: "Clear Tailwind's default theme and guard it at build time",
        rationale: "Only design-system tokens should exist, so off-brand values can't creep in.",
        tradeOff: "Every new size or color must be added to the token file deliberately.",
      },
      {
        decision: "Native <dialog> for the mobile menu",
        rationale:
          "Focus trapping, Escape handling and an inert background come from the platform.",
        tradeOff: "Closing animations are limited compared to a custom overlay.",
      },
    ],
    challenges: [
      {
        challenge: "The page-enter transition delayed the headline's first paint on mobile.",
        solution: "Animate only client-side navigations; the initial document renders immediately.",
      },
    ],
    results: [
      {
        statement: "Desktop homepage performance score",
        metric: "100",
        source: "Lighthouse 12.8.2, desktop preset, local production build, 2026-12-02 (ADR 0004)",
      },
      {
        statement: "Homepage accessibility score",
        metric: "100",
        source:
          "Lighthouse 12.8.2, mobile and desktop, local production build, 2026-12-02 (ADR 0004)",
      },
    ],
    media: { gallery: [] },
    links: {},
    lessons: [],
    note: "Confirm the contribution wording (role and team) before verifying. Add a repository link if the code becomes public.",
  },
  {
    slug: "cortex",
    name: "Cortex",
    tagline:
      "A knowledge assistant that answers questions from a team's own documents, with sources.",
    kind: "demonstration",
    status: "planned",
    publication: "draft",
    categories: ["ai", "saas"],
    objectives: ["make-it-intelligent"],
    order: 1,
    year: null,
    client: null,
    problem:
      "Teams keep answers in scattered documents, so the same questions are asked and answered again and again.",
    users: ["Operations and support teams", "New employees during onboarding"],
    contribution: {
      role: "Sole designer and engineer",
      team: "Solo",
      responsibilities: ["Retrieval pipeline", "Evaluation set", "Chat interface"],
    },
    solution:
      "Upload documents, ask questions in plain language, and get answers grounded in the source material with citations to each passage used.",
    architecture: {
      summary:
        "Proposed: ingestion → chunking and embeddings → retrieval → answer generation with citations → evaluation.",
      components: [
        { name: "Ingestion", responsibility: "Parse and chunk uploaded documents." },
        { name: "Retrieval", responsibility: "Find the passages most relevant to a question." },
        {
          name: "Answering",
          responsibility: "Generate a cited answer constrained to retrieved passages.",
        },
        { name: "Evaluation", responsibility: "Score answers against a fixed question set." },
      ],
    },
    features: [
      "Cited answers",
      "Document upload",
      "Answer quality evaluation",
      "Usage and cost tracking",
    ],
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Vector search", "LLM API"],
    decisions: [],
    challenges: [],
    results: [],
    media: { gallery: [] },
    links: {},
    lessons: [],
    note: CONCEPT_NOTE,
  },
  {
    slug: "flowpilot",
    name: "FlowPilot",
    tagline: "Workflow automation that moves data between business tools, with every run visible.",
    kind: "demonstration",
    status: "planned",
    publication: "draft",
    categories: ["automation", "saas"],
    objectives: ["automate-my-business"],
    order: 2,
    year: null,
    client: null,
    problem:
      "Small teams copy data between tools by hand, and the scripts that replace them fail silently.",
    users: ["Operations managers", "Small business owners"],
    contribution: {
      role: "Sole designer and engineer",
      team: "Solo",
      responsibilities: ["Workflow engine", "Integrations", "Run monitoring interface"],
    },
    solution:
      "Define workflows that connect tools through APIs and webhooks, with retries, duplicate protection and a readable log of every run.",
    architecture: {
      summary:
        "Proposed: triggers → queue → idempotent workers → destinations, with a dead-letter queue and run history.",
      components: [
        { name: "Triggers", responsibility: "Receive webhooks and scheduled events." },
        { name: "Queue", responsibility: "Buffer work and retry with backoff." },
        { name: "Workers", responsibility: "Transform and deliver data idempotently." },
        { name: "Run log", responsibility: "Show every run and its outcome to non-engineers." },
      ],
    },
    features: ["Visual workflow overview", "Retries with backoff", "Failure alerts", "Run history"],
    stack: ["TypeScript", "Node.js", "PostgreSQL", "Message queue"],
    decisions: [],
    challenges: [],
    results: [],
    media: { gallery: [] },
    links: {},
    lessons: [],
    note: CONCEPT_NOTE,
  },
  {
    slug: "maison",
    name: "Maison",
    tagline:
      "A fast, editorial storefront for a home-goods brand, connected to the systems behind it.",
    kind: "demonstration",
    status: "planned",
    publication: "draft",
    categories: ["ecommerce"],
    objectives: ["grow-my-store"],
    order: 3,
    year: null,
    client: null,
    problem: "Theme-based stores look interchangeable and slow down as catalogues grow.",
    users: ["Shoppers on mobile", "Store operators managing catalogue and orders"],
    contribution: {
      role: "Sole designer and engineer",
      team: "Solo",
      responsibilities: ["Storefront", "Checkout flow", "Inventory integration"],
    },
    solution:
      "A custom storefront with editorial product pages, a short mobile checkout and order events flowing to inventory and fulfilment.",
    architecture: {
      summary:
        "Proposed: headless commerce backend → statically generated storefront → event-driven order integrations.",
      components: [
        {
          name: "Storefront",
          responsibility: "Product and collection pages with performance budgets.",
        },
        { name: "Cart and checkout", responsibility: "Accessible, mobile-first purchase flow." },
        {
          name: "Integrations",
          responsibility: "Send order and stock events to business systems.",
        },
      ],
    },
    features: [
      "Editorial product pages",
      "Mobile-first checkout",
      "Structured product data",
      "Order event integrations",
    ],
    stack: ["Next.js", "TypeScript", "Shopify Storefront API"],
    decisions: [],
    challenges: [],
    results: [],
    media: { gallery: [] },
    links: {},
    lessons: [],
    note: CONCEPT_NOTE,
  },
  {
    slug: "orbit",
    name: "Orbit",
    tagline:
      "A client portal SaaS where agencies share progress, files and approvals in one place.",
    kind: "demonstration",
    status: "planned",
    publication: "draft",
    categories: ["saas"],
    objectives: ["build-my-product"],
    order: 4,
    year: null,
    client: null,
    problem:
      "Client updates, files and approvals are spread across email threads, so nobody knows the current state of a project.",
    users: ["Agencies and freelancers", "Their clients"],
    contribution: {
      role: "Sole designer and engineer",
      team: "Solo",
      responsibilities: ["Product scope", "Multi-tenant application", "Billing and roles"],
    },
    solution:
      "A multi-tenant portal with workspaces per client, milestone updates, file sharing and one-click approvals.",
    architecture: {
      summary:
        "Proposed: multi-tenant web application with role-based access, subscription billing and an audit trail.",
      components: [
        { name: "Workspaces", responsibility: "Isolate each client's data and members." },
        { name: "Approvals", responsibility: "Record who approved what, and when." },
        { name: "Billing", responsibility: "Subscription plans per agency." },
      ],
    },
    features: [
      "Client workspaces",
      "Milestone updates",
      "File sharing",
      "Approvals with audit trail",
    ],
    stack: ["Next.js", "TypeScript", "PostgreSQL"],
    decisions: [],
    challenges: [],
    results: [],
    media: { gallery: [] },
    links: {},
    lessons: [],
    note: CONCEPT_NOTE,
  },
  {
    slug: "finora",
    name: "Finora",
    tagline: "A mobile app that turns personal spending into a clear monthly picture.",
    kind: "demonstration",
    status: "planned",
    publication: "draft",
    categories: ["mobile", "ai"],
    objectives: ["build-my-product", "make-it-intelligent"],
    order: 5,
    year: null,
    client: null,
    problem:
      "Spending is easy to record and hard to understand; most budgeting apps show numbers without meaning.",
    users: ["Individuals managing personal budgets"],
    contribution: {
      role: "Sole designer and engineer",
      team: "Solo",
      responsibilities: ["Mobile application", "Categorisation", "Monthly summaries"],
    },
    solution:
      "A mobile app that categorises transactions and explains each month in plain language, using sample data in the demonstration.",
    architecture: {
      summary:
        "Proposed: mobile client with offline storage, a sync API and a categorisation service.",
      components: [
        { name: "Mobile client", responsibility: "Record and review spending, offline first." },
        { name: "Sync API", responsibility: "Keep devices consistent." },
        { name: "Insights", responsibility: "Categorise transactions and summarise each month." },
      ],
    },
    features: ["Offline-first entry", "Automatic categorisation", "Plain-language monthly summary"],
    stack: ["React Native", "TypeScript"],
    decisions: [],
    challenges: [],
    results: [],
    media: { gallery: [] },
    links: {},
    lessons: [],
    note: `${CONCEPT_NOTE} Use sample data only; never real financial data.`,
  },
  {
    slug: "pulse",
    name: "Pulse",
    tagline: "An observability dashboard that shows whether a system is healthy at a glance.",
    kind: "demonstration",
    status: "planned",
    publication: "draft",
    categories: ["infrastructure"],
    objectives: ["scale-my-systems", "improve-my-software"],
    order: 6,
    year: null,
    client: null,
    problem:
      "Teams find out about outages from users because metrics and logs are scattered and hard to read.",
    users: ["Engineering teams", "Technical founders"],
    contribution: {
      role: "Sole designer and engineer",
      team: "Solo",
      responsibilities: ["Metrics pipeline", "Dashboard", "Alerting rules"],
    },
    solution:
      "Collect uptime, latency and error signals from services and present them as a single health view with clear alerts.",
    architecture: {
      summary: "Proposed: collectors → time-series storage → health model → dashboard and alerts.",
      components: [
        { name: "Collectors", responsibility: "Gather uptime, latency and error metrics." },
        { name: "Health model", responsibility: "Turn raw signals into service status." },
        { name: "Dashboard", responsibility: "One view of every service's health." },
        { name: "Alerts", responsibility: "Notify the right person when thresholds are crossed." },
      ],
    },
    features: ["Service health overview", "Latency and error trends", "Threshold alerts"],
    stack: ["TypeScript", "Time-series database", "Docker"],
    decisions: [],
    challenges: [],
    results: [],
    media: { gallery: [] },
    links: {},
    lessons: [],
    note: CONCEPT_NOTE,
  },
];
