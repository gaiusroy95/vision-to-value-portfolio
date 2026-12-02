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
      "An AI knowledge workspace that answers questions from a document library and cites the exact passages it used.",
    kind: "demonstration",
    status: "completed",
    publication: "verified",
    categories: ["ai", "saas"],
    objectives: ["make-it-intelligent"],
    order: 1,
    year: 2026,
    client: null,
    problem:
      "Teams keep answers in scattered documents, and generic chatbots answer confidently without showing where an answer came from. A useful knowledge assistant has to be traceable: every claim should point to a passage someone can check.",
    users: [
      "Operations and support teams answering policy questions",
      "New employees finding their way around internal documents",
    ],
    contribution: {
      role: "Design and engineering",
      team: "Solo, with AI-assisted implementation",
      responsibilities: [
        "Retrieval engine and answer composition",
        "Live AI endpoint with validation, rate limiting and cost caps",
        "Workspace interface, accessibility and responsive layout",
        "Unit, integration and end-to-end tests, including a retrieval evaluation",
      ],
    },
    solution:
      "Cortex retrieves the most relevant passages from the documents you select and answers with numbered citations. Selecting a citation shows the exact retrieved passage, with matched terms highlighted. A deterministic demo mode works without any API key and is labelled as a simulation; an optional live mode streams an answer from a language model on the server, grounded in the same retrieved passages.",
    architecture: {
      summary:
        "One retrieval engine in TypeScript, shared by the browser (demo mode) and a server route handler (live mode). The browser never sends document text: the server retrieves passages from the bundled library itself, so a client cannot inject its own sources.",
      components: [
        {
          name: "Sample library",
          responsibility:
            "Five synthetic documents for a fictional company, split into 21 passages, one per section.",
        },
        {
          name: "Retrieval",
          responsibility:
            "Okapi BM25 with light stemming and a small acronym/synonym expansion; deterministic ordering.",
        },
        {
          name: "Demo composer",
          responsibility:
            "Builds answers by quoting the strongest sentences of the top passages verbatim, each with its citation.",
        },
        {
          name: "Live endpoint",
          responsibility:
            "POST /api/cortex: origin check, size limit, schema validation, rate and daily limits, server-side retrieval, streamed model answer, citation audit.",
        },
        {
          name: "Workspace",
          responsibility:
            "Library selection, conversation with session history, citation-linked sources panel, loading, empty and error states.",
        },
      ],
    },
    features: [
      "Document library with per-document selection",
      "Numbered citations that open the exact retrieved passage",
      "Streaming answers (simulated in demo mode, real in live mode)",
      "Conversation history for the browser session",
      "Explicit Simulation / Live AI labelling on every answer",
      "Rate limiting, daily budget and token cap for live mode",
    ],
    stack: [
      "Next.js",
      "React",
      "TypeScript",
      "Zod",
      "Anthropic TypeScript SDK",
      "Vitest",
      "Playwright",
    ],
    decisions: [
      {
        decision: "Lexical BM25 retrieval instead of vector embeddings",
        rationale:
          "With 21 passages, BM25 is fast, deterministic, free to run in the browser and easy to test against known answers.",
        tradeOff:
          "No semantic matching beyond a small synonym list; a larger or messier corpus would need embeddings or hybrid search.",
      },
      {
        decision: "The client sends document ids; the server retrieves the text",
        rationale:
          "Clients cannot smuggle their own 'sources' or instructions into the model's context.",
        tradeOff:
          "Only the bundled library can be queried; uploading documents would need a separate, authenticated flow.",
      },
      {
        decision: "Demo mode quotes retrieved sentences instead of using canned answers",
        rationale:
          "The demonstration runs real retrieval on any question, and its citations are correct by construction.",
        tradeOff:
          "Demo answers are quotations, not fluent summaries. They are clearly labelled as a simulation.",
      },
      {
        decision: "Audit citations after generation",
        rationale:
          "Every [n] in a live answer is checked against the retrieved sources; unmatched citations are shown struck through, not hidden.",
        tradeOff:
          "Detects invented citation numbers, not whether a cited sentence is fully supported.",
      },
      {
        decision: "In-memory rate limiting with a global daily cap",
        rationale: "Bounds abuse and cost with no extra infrastructure.",
        tradeOff:
          "Limits apply per server instance; a multi-instance deployment needs a shared store.",
      },
    ],
    challenges: [
      {
        challenge:
          "'Is MFA required for email?' failed: the documents say 'multi-factor authentication', never 'MFA'.",
        solution:
          "A small, explicit query-expansion map for common acronyms and synonyms, applied to questions only.",
      },
      {
        challenge:
          "For 'Who can approve a refund of 400 euros?' the demo quoted a home-office allowance of 400 euros.",
        solution:
          "Ignore passages scoring below half of the best match, and rank sentences by distinct query terms rather than repeated words.",
      },
      {
        challenge: "Tuning retrieval against the evaluation questions risks overfitting to them.",
        solution:
          "A separate held-out question set, written after tuning and never used to change the engine, provides the reported score.",
      },
    ],
    results: [
      {
        statement: "held-out questions with the answering passage ranked first",
        metric: "10 / 10",
        source:
          "Held-out evaluation set (10 questions, written after tuning), Vitest run on 2026-12-02 — tests/unit/cortex/engine.test.ts. Small corpus of 21 passages.",
      },
      {
        statement: "development questions with the answering passage ranked first",
        metric: "20 / 20",
        source:
          "Development evaluation set (20 questions) used during tuning, so in-sample; same run. Three out-of-scope questions correctly retrieved nothing.",
      },
      {
        statement: "automated tests passing: 37 unit and integration tests, 12 end-to-end runs",
        metric: "49 / 49",
        source:
          "Vitest 5.1.2 (37 tests, including the route handler with a mocked SDK) and Playwright (6 scenarios on desktop and mobile Chrome against a production build), 2026-12-02.",
      },
    ],
    media: { gallery: [] },
    links: { lab: "/lab/cortex" },
    lessons: [
      "On a small, well-structured corpus, lexical retrieval plus a short synonym list is enough, and it can be tested exactly.",
      "An evaluation set is only honest if part of it is kept away from tuning.",
      "Labelling a simulation as a simulation costs nothing and makes the live mode more credible.",
    ],
    limitations: [
      "The library is fixed: five synthetic documents. Uploading your own documents is not supported.",
      "Retrieval is lexical; questions phrased very differently from the documents can miss.",
      "Live-mode rate limits are held in server memory and reset when the server restarts.",
      "Live answers depend on the configured model; the citation audit catches invented numbers, not subtle misreadings.",
    ],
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
