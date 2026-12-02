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
 * Cortex and FlowPilot are built and verified. The remaining demonstration
 * projects below are PLANNED CONCEPTS drafted in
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
    tagline:
      "A visual workflow editor for business automation, with a deterministic engine that validates, runs and explains every step.",
    kind: "demonstration",
    status: "completed",
    publication: "verified",
    categories: ["automation", "saas"],
    objectives: ["automate-my-business"],
    order: 2,
    year: 2026,
    client: null,
    problem:
      "Small teams automate work with tools that are easy to start and hard to trust: a workflow fails silently, nobody can see which step broke or why, and testing a change means trying it on real customers, invoices and emails.",
    users: [
      "Operations managers who design and maintain business workflows",
      "Teams who need to see what an automation did, step by step, before trusting it",
    ],
    contribution: {
      role: "Design and engineering",
      team: "Solo, with AI-assisted implementation",
      responsibilities: [
        "Workflow data model, validation rules and execution engine",
        "Visual editor: canvas, inspector, undo/redo and keyboard alternatives",
        "Three demonstration workflows with synthetic business data",
        "Unit and end-to-end tests, payload measurement against the Lab budget",
      ],
    },
    solution:
      "FlowPilot lets you build a workflow from a trigger, actions and if/else conditions on a canvas, configure each step in an inspector, and run it against sample inputs. The workflow is validated before it runs, then executed step by step with a readable log: what each step did, how many attempts it needed, which branches were skipped and why. Every integration (CRM, email, payments, chat, helpdesk) is simulated and labelled: nothing is sent, paid or shared.",
    architecture: {
      summary:
        "The execution engine is plain TypeScript with no framework or browser imports, so it can be tested on its own and could run on a server unchanged. The editor only produces workflow JSON and plays back the engine's result; it never executes anything itself.",
      components: [
        {
          name: "Workflow model",
          responsibility:
            "Nodes, edges and ports as plain JSON, with hard size limits and a strict parser for anything restored from storage.",
        },
        {
          name: "Node catalog",
          responsibility:
            "17 step types. Each declares its configuration fields, output ports, the data it writes and a pure executor.",
        },
        {
          name: "Validator",
          responsibility:
            "Structural, configuration and data-flow rules. Errors block a run; warnings explain what won't run.",
        },
        {
          name: "Execution engine",
          responsibility:
            "Topological execution with branch activation, retries for transient failures, error policies and timing.",
        },
        {
          name: "Editor",
          responsibility:
            "SVG and HTML canvas, inspector, add-step menu, undo/redo through a pure reducer, session persistence and run playback.",
        },
      ],
    },
    specification: [
      {
        heading: "Workflow data model",
        intro: "A workflow is a directed acyclic graph stored as plain JSON.",
        points: [
          "Node: id, type (a catalog entry), label, canvas position, config (string or number values) and, for actions, an error policy of 0–3 retries and stop or continue.",
          "Edge: id, source node, source port and target node. Conditions have yes and no ports; every other step has one output.",
          "Run data is one object: the trigger payload sits at trigger, and each step writes one top-level key (crm, invoice, payment…). Steps read it through data paths (invoice.amount) and text templates (Hello {{trigger.name}}).",
          "Limits: 24 steps, 48 connections, 60-character names, 400-character settings.",
        ],
      },
      {
        heading: "Execution strategy",
        intro: "Validate first, then run deterministically.",
        points: [
          "Steps run in topological order, with ties broken by canvas position, so every step runs once and only after all of its inputs.",
          "A step runs only if an incoming connection is active: its source succeeded and the connection leaves the port the source chose. Untaken branches are skipped, and merges run after either branch.",
          "Transient failures (a simulated 503) are retried with exponential backoff; permanent failures such as a blocked vendor are not.",
          "A failure stops the run unless the action is set to continue, in which case the run ends as completed with errors.",
          "Service latency is modelled, never waited for. The only real measurement is engine time: the CPU time spent executing each step.",
          "The engine computes the whole run up front; the editor plays it back step by step, or instantly with reduced motion.",
        ],
      },
      {
        heading: "Validation rules",
        points: [
          "Structure: exactly one trigger, nothing connects into it, no loops, no self-connections, no duplicates, no missing steps, valid ports only.",
          "Configuration: required fields, number ranges, select options, well-formed data paths and templates, error policies only on actions.",
          "Data flow: a step may only read data an earlier step produces. A welcome email that mentions an owner assigned only on the other branch is an error before it runs.",
          "Warnings, which don't block a run: steps not connected to the trigger and conditions with no branches.",
          "The editor checks connections as they are made, and refuses loops with an explanation.",
        ],
      },
    ],
    features: [
      "Canvas with drag-to-move and drag-to-connect, plus keyboard moves and inspector-based connections",
      "Triggers, actions and if/else conditions with editable settings",
      "Live validation with issues linked to the step they concern",
      "Three demonstration workflows with 14 synthetic scenarios",
      "Step-by-step execution log with attempts, skipped branches and timing",
      "Retries, error policies, success, failure and partial-failure states",
      "Undo/redo, restore template, and session persistence",
    ],
    stack: ["Next.js", "React", "TypeScript", "SVG", "Vitest", "Playwright"],
    decisions: [
      {
        decision: "A purpose-built SVG canvas instead of React Flow",
        rationale:
          "React Flow 13.0.3 measured 86.8 KB gzipped on its own. Added to a framework floor of about 146 KB, that breaks the 180 KB budget for a Lab page. The canvas this editor needs (fixed-size nodes, orthogonal edges, drag and connect) is a small amount of code.",
        tradeOff:
          "No minimap, free panning or auto-layout; zoom is a fixed set of steps. A larger product would reconsider the library.",
      },
      {
        decision: "Engine separate from the editor, with pure executors",
        rationale:
          "The engine is tested directly against every scenario; executors take configuration and data and return a result, with no network, clock or randomness, so every run is reproducible.",
        tradeOff:
          "Asynchronous, long-running steps (waiting for a reply, a real timer) would need an event-driven runtime on top.",
      },
      {
        decision: "Topological execution with branch activation",
        rationale:
          "Each step runs at most once, after all of its inputs; branches and merges need no special cases; skipped steps can say why they were skipped.",
        tradeOff: "Loops are not supported. Repetition would need an explicit iterate step.",
      },
      {
        decision: "Retry only transient failures",
        rationale:
          "Retrying a rejected invoice or an invalid email can't succeed and only delays the error. Retrying a service outage often does.",
        tradeOff: "Executors must classify their errors correctly.",
      },
      {
        decision: "Simulated integrations that say what they would have done",
        rationale:
          "The demonstration is honest and safe: no emails, payments or data leave the browser, and every simulated line is marked in the log.",
        tradeOff: "Real connectors (authentication, rate limits, webhooks) are out of scope.",
      },
    ],
    challenges: [
      {
        challenge:
          "A condition that compares a missing value aborted the run: an empty ticket that failed classification stopped at “Low confidence?” instead of reaching a queue.",
        solution:
          "Comparisons treat a missing value as false and log it; a value that is present but not a number is still an error.",
      },
      {
        challenge:
          "Validating the stored workflow with a schema library put 31 KB of JavaScript on the page; the first build transferred 206 KB in total.",
        solution:
          "A small, strict, hand-written parser with the same rules and tests. Moving shared constants away from the schema cut Cortex's total from 199 KB to 168 KB the same way.",
      },
      {
        challenge:
          "Drag-to-connect never connected: the dashed preview line sat under the pointer, so the drop hit the line instead of the target step.",
        solution:
          "The edge layer ignores pointer events except on its own hit areas. An end-to-end test now drags a real connection.",
      },
    ],
    results: [
      {
        statement: "demonstration scenarios end in their expected state, identically on every run",
        metric: "14 / 14",
        source:
          "Vitest 5.1.2, tests/unit/flowpilot/execute.test.ts, 2026-12-02: each scenario of the three workflows is run and compared, and every run is repeated to check determinism.",
      },
      {
        statement: "FlowPilot tests passing: 55 unit tests and 17 end-to-end runs",
        metric: "72 / 72",
        source:
          "Vitest 5.1.2 (engine, validation, parser and editor reducer) and Playwright (9 scenarios on desktop and mobile Chrome against a production build; pointer dragging runs on desktop only), 2026-12-02.",
      },
      {
        statement: "of JavaScript on first load, within the 180 KB budget for Lab pages",
        metric: "169 KB",
        source:
          "Compressed transfer size of the scripts in the page HTML, local production build, Chrome mobile profile, traced with the DevTools protocol, 2026-12-02. Includes the framework and site layout; link prefetching later adds 14 KB for linked pages.",
      },
    ],
    media: { gallery: [] },
    links: { lab: "/lab/flowpilot" },
    lessons: [
      "Separating what to run (the engine) from how it is shown (the editor) made the hard parts testable without a browser.",
      "Every dependency in client code should be measured against the budget, not assumed small.",
      "An end-to-end test that only works with the keyboard path can hide a broken pointer path; test both.",
    ],
    limitations: [
      "All integrations are simulated. FlowPilot connects to no real CRM, email, payment or chat service.",
      "Workflows are kept in the browser session only; there are no accounts, sharing or version history.",
      "No loops, schedules or long-running waits; each run completes immediately.",
      "On phones the canvas is usable but small; editing is easier through the inspector.",
    ],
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
