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
 * Every demonstration project below is built and verified (Phases 08–11).
 * The colophon (this site) is still in progress and stays a draft.
 */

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
        tradeOff: "Every new size or colour must be added to the token file deliberately.",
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
        source: "Lighthouse 12.8.2, desktop preset, local production build, 2026-12-03 (ADR 0004)",
      },
      {
        statement: "Homepage accessibility score",
        metric: "100",
        source:
          "Lighthouse 12.8.2, mobile and desktop, local production build, 2026-12-03 (ADR 0004)",
      },
    ],
    media: {
      cover: {
        kind: "image",
        src: "/work/colophon/cover.webp",
        alt: "The homepage of this site: the headline From vision. To real value., the two calls to action and the Fidelity Scale readout from F0 Vision to F3 Value.",
        caption: "This site, captured from the production build.",
        width: 1600,
        height: 1000,
      },
      gallery: [],
    },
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
          "Held-out evaluation set (10 questions, written after tuning), Vitest run on 2026-12-03 — tests/unit/cortex/engine.test.ts. Small corpus of 21 passages.",
      },
      {
        statement: "development questions with the answering passage ranked first",
        metric: "20 / 20",
        source:
          "Development evaluation set (20 questions) used during tuning, so in-sample; same run. Three out-of-scope questions correctly retrieved nothing.",
      },
      {
        statement: "automated tests passing: 33 unit and integration tests, 12 end-to-end runs",
        metric: "45 / 45",
        source:
          "Vitest 5.1.2 (33 tests: engine 16, rate limiter 5, route handler with a mocked SDK 12) and Playwright (6 scenarios on desktop and mobile Chrome against a production build), 2026-12-03.",
      },
    ],
    media: {
      cover: {
        kind: "image",
        src: "/work/cortex/cover.webp",
        alt: "Cortex in demo mode answering Who can approve a refund of 400 euros? The answer cites passage 1, which is highlighted in the sources column next to lower-scoring passages.",
        caption: "Demo mode (simulation), captured from the running demonstration.",
        width: 1356,
        height: 848,
      },
      gallery: [],
    },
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
          "Vitest 5.1.2, tests/unit/flowpilot/execute.test.ts, 2026-12-03: each scenario of the three workflows is run and compared, and every run is repeated to check determinism.",
      },
      {
        statement: "FlowPilot tests passing: 55 unit tests and 17 end-to-end runs",
        metric: "72 / 72",
        source:
          "Vitest 5.1.2 (engine, validation, parser and editor reducer) and Playwright (9 scenarios on desktop and mobile Chrome against a production build; pointer dragging runs on desktop only), 2026-12-03.",
      },
      {
        statement: "of JavaScript on first load, at the 180 KB budget for Lab pages",
        metric: "180 KB",
        source:
          "Compressed transfer size of the scripts in the page HTML, local production build, Chrome mobile profile, median of 3 loads traced with the DevTools protocol, 2026-12-03. Includes the framework and site layout; link prefetching later adds 21 KB for linked pages. Since 2026-12-03 the measurement includes about 0.5 KB of security headers per script.",
      },
    ],
    media: {
      cover: {
        kind: "image",
        src: "/work/flowpilot/cover.webp",
        alt: "FlowPilot after running the customer onboarding workflow: every step on the taken branch is marked done and the enterprise branch is marked skipped.",
        caption: "A completed run with synthetic input, captured from the running demonstration.",
        width: 1356,
        height: 848,
      },
      gallery: [],
    },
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
      "A storefront demonstration for a home-goods brand: catalog, variants, cart and pricing, with a simulated checkout.",
    kind: "demonstration",
    status: "completed",
    publication: "verified",
    categories: ["ecommerce"],
    objectives: ["grow-my-store"],
    order: 3,
    year: 2026,
    client: null,
    problem:
      "A storefront has to be calm to browse and exact underneath: variants with their own prices and stock, a cart that never sells what isn't there, and totals that add up to the cent, including discounts, shipping thresholds and VAT.",
    users: [
      "Shoppers browsing on phone or desktop",
      "Store teams who need pricing rules they can trust",
    ],
    contribution: {
      role: "Design and engineering",
      team: "Solo, with AI-assisted implementation",
      responsibilities: [
        "Storefront identity and responsive layout",
        "Catalog, filter, cart and pricing logic with unit tests",
        "Checkout flow with validation and an accessible error summary",
        "End-to-end and automated accessibility tests",
      ],
    },
    solution:
      "Maison is a storefront for a fictional home-goods brand. You can filter the catalog by category, colour family, price and stock, open a product, choose its finish and size (each with its own price and stock), and build a cart. Totals are calculated live: line totals, one promotion code, free standard shipping from €150, and the VAT contained in the price. Checkout collects delivery details, validates them per country, and confirms a simulated order. There are no payment fields, and nothing is charged, stored or sent.",
    architecture: {
      summary:
        "Pure TypeScript for everything that decides a price or a quantity, used by a single client component for the storefront. Amounts are integer cents throughout.",
      components: [
        {
          name: "Catalog",
          responsibility:
            "9 synthetic products with variants (finish, size), price adjustments and stock.",
        },
        {
          name: "Shop engine",
          responsibility:
            "Filtering and sorting, variant resolution, cart reducer with stock limits, totals and checkout validation.",
        },
        {
          name: "Storefront",
          responsibility:
            "Catalog, product view, cart drawer (native dialog) and a three-step checkout.",
        },
        {
          name: "Identity",
          responsibility:
            "A scoped product theme: linen, espresso ink, terracotta and a system serif, with contrast checked for every pair.",
        },
      ],
    },
    features: [
      "Category navigation, colour, price and stock filters, four sort orders",
      "Product views with finish and size variants, price adjustments and stock states",
      "Cart with quantity limits and a promotion code",
      "Live totals: subtotal, discount, shipping threshold, VAT included",
      "Three-step simulated checkout with per-country postal validation",
      "Flat product drawings instead of photography",
    ],
    stack: ["Next.js", "React", "TypeScript", "Vitest", "Playwright", "axe-core"],
    decisions: [
      {
        decision: "Integer cents and one pricing function",
        rationale:
          "Every total on screen comes from calculateTotals, so the cart, review and confirmation can't disagree, and rounding is tested.",
        tradeOff:
          "A real store would compute prices on the server as well, against live stock and tax rules.",
      },
      {
        decision: "Free shipping decided after the discount",
        rationale:
          "A promotion shouldn't quietly unlock free shipping it doesn't pay for; the rule is explicit and tested.",
        tradeOff:
          "Some stores choose the opposite rule for conversion reasons; it's one line to change.",
      },
      {
        decision: "No payment fields at all",
        rationale:
          "A demonstration must never look like it collects card details. The flow stops at a clearly simulated confirmation.",
        tradeOff:
          "Payment-provider integration (redirects, 3-D Secure, webhooks) is not demonstrated here.",
      },
      {
        decision: "A scoped product theme instead of the portfolio's colours",
        rationale:
          "A believable shop needs its own identity, and the portfolio's lime means value, not add-to-cart. The theme only re-maps tokens inside the store frame (ADR 0009).",
        tradeOff: "Three more palettes to keep contrast-checked.",
      },
    ],
    challenges: [
      {
        challenge:
          "On phones, the store's “All” link was narrower than the 24 px minimum target in WCAG 2.2 (found by axe).",
        solution: "Category links now have a 44 px minimum width and height.",
      },
      {
        challenge:
          "Moving focus to a new view's heading scrolled it under the site's sticky header.",
        solution:
          "Headings and the error summary carry a scroll margin, so focused content is never hidden.",
      },
    ],
    results: [
      {
        statement:
          "unit tests passing: catalog data, filters, variants, cart limits, totals and checkout validation",
        metric: "18 / 18",
        source: "Vitest 5.1.2, tests/unit/maison/shop.test.ts, 2026-12-03.",
      },
      {
        statement:
          "end-to-end runs passing, with no automatic accessibility violations in four states",
        metric: "10 / 10",
        source:
          "Playwright, 5 scenarios on desktop and mobile Chrome against a production build; axe-core 4.14.1 (WCAG 2.0–2.2 A/AA rules) on the catalog, a product, the open cart and checkout errors, 2026-12-03. Automated checks find only part of all accessibility issues.",
      },
      {
        statement: "of JavaScript on first load, within the 180 KB budget for Lab pages",
        metric: "165 KB",
        source:
          "Compressed transfer size of the scripts in the page HTML, local production build, Chrome mobile profile, median of 3 loads traced with the DevTools protocol, 2026-12-03. Includes the framework and site layout. Since 2026-12-03 the measurement includes about 0.5 KB of security headers per script.",
      },
    ],
    media: {
      cover: {
        kind: "image",
        src: "/work/maison/cover.webp",
        alt: "The Maison storefront: category navigation, colour and price filters, and a grid of home-goods products with prices and finish swatches.",
        caption: "Invented products, captured from the running demonstration.",
        width: 1356,
        height: 848,
      },
      gallery: [],
    },
    links: { lab: "/lab/maison" },
    lessons: [
      "Putting every price decision in one tested function made the UI simple: it only displays numbers.",
      "Automated accessibility checks are worth running in each state, not just on page load; the target-size issue only appeared on a phone.",
    ],
    limitations: [
      "Nine invented products; no product search, accounts or order history.",
      "The cart lives in the page and is lost on reload.",
      "Checkout is simulated: no payment, no stock reservation, no emails.",
      "Product images are flat drawings, not photography.",
    ],
  },
  {
    slug: "orbit",
    name: "Orbit",
    tagline:
      "A lightweight business dashboard: customers, a sales pipeline and analytics that recalculate as you filter and update.",
    kind: "demonstration",
    status: "completed",
    publication: "verified",
    categories: ["saas"],
    objectives: ["build-my-product"],
    order: 4,
    year: 2026,
    client: null,
    problem:
      "Small sales teams keep customers in one place and the numbers about them in another. A useful dashboard keeps both together: change a filter or a deal, and every figure, chart and table agrees immediately.",
    users: ["Sales and account managers", "Founders who review the pipeline weekly"],
    contribution: {
      role: "Design and engineering",
      team: "Solo, with AI-assisted implementation",
      responsibilities: [
        "Synthetic data model and analytics with unit tests",
        "Dashboard interface, charts and table views",
        "Customer detail with local updates",
        "End-to-end and automated accessibility tests",
      ],
    },
    solution:
      "Orbit shows 24 synthetic B2B accounts and their deals. Filters for search, owner, segment and deal stage apply to everything at once: the account table, four headline figures (open pipeline, weighted forecast, win rate, won revenue) and two charts. Selecting a stage bar filters by that stage. Opening an account shows its contact, deals and notes; moving a deal to another stage or adding a note updates the dashboard straight away.",
    architecture: {
      summary:
        "A seeded data generator, pure analytics and a reducer for updates; the dashboard derives every number from the current data and filter on each render, so nothing can drift out of sync.",
      components: [
        {
          name: "Sample data",
          responsibility:
            "24 accounts and 38 deals generated from a fixed seed; invented names, example.com addresses, a fixed “today”.",
        },
        {
          name: "Analytics",
          responsibility:
            "Filtering, pipeline by stage, weighted forecast, 180-day win rate, won revenue by month.",
        },
        {
          name: "Updates",
          responsibility:
            "Reducer for moving deals between stages (setting or clearing close dates) and adding validated notes.",
        },
        {
          name: "Charts",
          responsibility:
            "Shared single-hue bar and column charts with hover and focus tooltips and a table view.",
        },
      ],
    },
    features: [
      "Search, owner, segment and stage filters applied to every figure",
      "Headline figures: open pipeline, weighted forecast, win rate, won revenue",
      "Deal value by stage (selectable) and won revenue by month",
      "Sortable account table",
      "Customer detail with deals, contact and notes",
      "Local updates with live recalculation, and a reset",
    ],
    stack: ["Next.js", "React", "TypeScript", "SVG", "Vitest", "Playwright", "axe-core"],
    decisions: [
      {
        decision: "Derive, don't store, every figure",
        rationale:
          "Analytics are recomputed from the deals each time, so an update can't leave a stale total behind.",
        tradeOff:
          "Fine for hundreds of records; thousands would need memoisation or server-side aggregation.",
      },
      {
        decision: "Seeded synthetic data",
        rationale:
          "The dataset is identical on every visit, so tests can check exact behaviour and the demo always tells the same story.",
        tradeOff: "The data is plausible, not realistic in its quirks.",
      },
      {
        decision: "Hand-built charts instead of a chart library",
        rationale:
          "Two simple chart forms don't justify a library's JavaScript on a page with a 180 KB budget; the shared components follow one set of mark, tooltip and table rules.",
        tradeOff: "More complex chart types would need more work or a library.",
      },
    ],
    challenges: [
      {
        challenge:
          "The first generated dataset had won revenue in only three of the six charted months, so the chart told little.",
        solution:
          "Close dates are spread deterministically across the period, and a test fails if fewer than four months have activity.",
      },
      {
        challenge:
          "The account table scrolls sideways on phones, which keyboard users couldn't reach.",
        solution: "Scrolling regions are focusable and labelled.",
      },
    ],
    results: [
      {
        statement:
          "unit tests passing: data consistency, analytics reconciliation, filters and updates",
        metric: "13 / 13",
        source: "Vitest 5.1.2, tests/unit/orbit/analytics.test.ts, 2026-12-03.",
      },
      {
        statement:
          "end-to-end runs passing, with no automatic accessibility violations in three states",
        metric: "8 / 8",
        source:
          "Playwright, 4 scenarios on desktop and mobile Chrome against a production build; axe-core 4.14.1 (WCAG 2.0–2.2 A/AA rules) on the dashboard, a chart's table view and the open account drawer, 2026-12-03.",
      },
      {
        statement: "of JavaScript on first load, within the 180 KB budget for Lab pages",
        metric: "163 KB",
        source:
          "Compressed transfer size of the scripts in the page HTML, local production build, Chrome mobile profile, median of 3 loads traced with the DevTools protocol, 2026-12-03. Includes the framework and site layout. Since 2026-12-03 the measurement includes about 0.5 KB of security headers per script.",
      },
    ],
    media: {
      cover: {
        kind: "image",
        src: "/work/orbit/cover.webp",
        alt: "The Orbit dashboard: open pipeline, weighted forecast, win rate and won revenue, a deal-value-by-stage chart, monthly won revenue and the accounts table.",
        caption: "Sample data, captured from the running demonstration.",
        width: 1356,
        height: 848,
      },
      gallery: [],
    },
    links: { lab: "/lab/orbit" },
    lessons: [
      "Tests that check a demo is useful (every stage populated, months with activity) are as valuable as tests that check it is correct.",
      "A table view for every chart is cheap to build and makes the numbers accessible and checkable.",
    ],
    limitations: [
      "Synthetic data only; there is no import, export or real CRM connection.",
      "Updates live in the page and are lost on reload.",
      "No users, permissions or activity history beyond notes.",
    ],
  },
  {
    slug: "finora",
    name: "Finora",
    tagline:
      "A mobile-first personal finance app: spending by category, editable budgets and charts that show whether the month is on track.",
    kind: "demonstration",
    status: "completed",
    publication: "verified",
    categories: ["mobile"],
    objectives: ["build-my-product"],
    order: 5,
    year: 2026,
    client: null,
    problem:
      "Spending is easy to record and hard to read. A budgeting app is useful when it answers one question at a glance (am I on track this month?) and lets you change the plan without a spreadsheet.",
    users: ["People managing a personal monthly budget, mostly on their phone"],
    contribution: {
      role: "Design and engineering",
      team: "Solo, with AI-assisted implementation",
      responsibilities: [
        "Synthetic ledger and budget calculations with unit tests",
        "Mobile-first interface and chart design",
        "Budget editing with validation",
        "End-to-end and automated accessibility tests",
      ],
    },
    solution:
      "Finora is a phone-width web app over three months of invented transactions. The overview shows what was spent against the month's budget, a chart of cumulative spending against an even budget pace, spending by category with each budget marked, and recent transactions. You can move between months, filter transactions by category, direction or merchant, and edit any category's budget; every figure follows.",
    architecture: {
      summary:
        "A pure finance engine (seeded ledger, summaries, budget status, pace, filters, budget validation) under a single client component. Amounts are integer cents.",
      components: [
        {
          name: "Ledger",
          responsibility:
            "Three months of synthetic transactions from a fixed seed, ending at a fixed sample date.",
        },
        {
          name: "Finance engine",
          responsibility:
            "Month summaries, budget status (ok, close, over), cumulative pace, filters and budget validation.",
        },
        {
          name: "App",
          responsibility:
            "Overview, transactions and budgets views with a bottom navigation, phone width on every screen.",
        },
        {
          name: "Charts",
          responsibility:
            "Shared line chart with a keyboard-readable crosshair, bars with budget markers, meters with severity.",
        },
      ],
    },
    features: [
      "Month switcher across three months of sample data",
      "Spent vs budget with remaining amount and day of month",
      "Cumulative spending against an even budget pace",
      "Spending by category with budget markers",
      "Transaction filters: category, money in or out, merchant search",
      "Editable budgets with validation and live recalculation",
    ],
    stack: ["Next.js", "React", "TypeScript", "SVG", "Vitest", "Playwright", "axe-core"],
    decisions: [
      {
        decision: "A responsive web app, not a native one",
        rationale:
          "The demonstration runs in any browser with no install; it is designed phone-first and keeps a phone-width layout on large screens.",
        tradeOff:
          "No offline storage, notifications or bank connections, which a native app would offer.",
      },
      {
        decision: "Compare spending with an even pace, not only the total",
        rationale:
          "“€1,979 of €2,435” says little on the 20th; “€355 ahead of an even pace” says whether to slow down.",
        tradeOff:
          "Fixed costs early in the month (rent) put you ahead of pace by design; the chart shows that rather than hiding it.",
      },
      {
        decision: "Chart colours run through a palette validator",
        rationale:
          "The two line colours were adjusted until they passed lightness, chroma, colour-blind separation and contrast checks on the dark surface.",
        tradeOff: "The colours are slightly less bright than the first choice.",
      },
    ],
    challenges: [
      {
        challenge: "On a phone-width chart the date labels overlapped.",
        solution:
          "Label density now follows the chart's measured width, and a label never crowds the last one.",
      },
      {
        challenge:
          "The current month's actual line stops at the sample date, while the pace line runs to month end.",
        solution:
          "The tooltip and table show “—” for days without data instead of a misleading zero.",
      },
    ],
    results: [
      {
        statement: "unit tests passing: ledger consistency, budgets, pace, filters and validation",
        metric: "11 / 11",
        source: "Vitest 5.1.2, tests/unit/finora/finance.test.ts, 2026-12-03.",
      },
      {
        statement:
          "end-to-end runs passing, with no automatic accessibility violations in two states",
        metric: "8 / 8",
        source:
          "Playwright, 4 scenarios on desktop and mobile Chrome against a production build; axe-core 4.14.1 (WCAG 2.0–2.2 A/AA rules) on the overview and a budget validation error, 2026-12-03.",
      },
      {
        statement: "of JavaScript on first load, within the 180 KB budget for Lab pages",
        metric: "163 KB",
        source:
          "Compressed transfer size of the scripts in the page HTML, local production build, Chrome mobile profile, median of 3 loads traced with the DevTools protocol, 2026-12-03. Includes the framework and site layout. Since 2026-12-03 the measurement includes about 0.5 KB of security headers per script.",
      },
    ],
    media: {
      cover: {
        kind: "image",
        src: "/work/finora/cover.webp",
        alt: "Finora on a phone: spending for November against the monthly budget, money in and net, and a chart of spending against an even budget pace.",
        caption: "Sample data, captured at phone size from the running demonstration.",
        width: 700,
        height: 1364,
        fit: "contain",
      },
      gallery: [],
    },
    links: { lab: "/lab/finora" },
    lessons: [
      "One honest comparison (spending against pace) is more useful than several charts of the same total.",
      "Validating chart colours with a tool caught a pair that looked fine but was hard to separate.",
    ],
    limitations: [
      "Synthetic transactions only; no bank connection, import or manual entry.",
      "Budgets apply to every month and reset on reload.",
      "Categories are fixed; there are no rules for recategorising transactions.",
    ],
  },
  {
    slug: "pulse",
    name: "Pulse",
    tagline:
      "An infrastructure monitoring demonstration: simulated services, health and latency, failures you can inject, and incidents that open and resolve.",
    kind: "demonstration",
    status: "completed",
    publication: "verified",
    categories: ["infrastructure"],
    objectives: ["scale-my-systems", "improve-my-software"],
    order: 6,
    year: 2026,
    client: null,
    problem:
      "When a service slows down, the first questions are always the same: what is broken, since when, and what else does it affect? A monitoring view is only useful if it answers those quickly, without paging people for a single noisy second.",
    users: ["Engineers on call", "Teams learning how failures propagate between services"],
    contribution: {
      role: "Design and engineering",
      team: "Solo, with AI-assisted implementation",
      responsibilities: [
        "Deterministic telemetry simulation with dependency propagation",
        "Incident detection with hysteresis, and an event log",
        "Dashboard, latency chart and failure controls",
        "Real measurements kept separate from simulated ones",
        "Unit and end-to-end tests, including accessibility checks",
      ],
    },
    solution:
      "Pulse simulates six services (gateway, auth, orders, payments, search, database) with dependencies between them. Each simulated second produces request rate, median and tail latency and error rate; health is derived from thresholds. You can inject a latency spike, error burst or outage into any service and watch it spread to its callers, open incidents after three unhealthy seconds, and resolve them after five healthy ones. Beside the simulation, a clearly marked panel shows two real measurements: the round-trip time to this site's server and the time your browser spends per simulated tick.",
    architecture: {
      summary:
        "A pure simulation engine with no randomness carried in state: every tick's values derive from the seed, the tick number and the service, so any moment can be reproduced exactly. The dashboard only advances ticks, applies actions and renders.",
      components: [
        {
          name: "Simulation",
          responsibility:
            "Six services computed dependencies-first; faults applied per service and propagated by call share.",
        },
        {
          name: "Health and incidents",
          responsibility:
            "Threshold-based health; incidents open after 3 unhealthy ticks and resolve after 5 healthy ones.",
        },
        {
          name: "Event log",
          responsibility: "Faults, status changes and incidents, newest first, bounded in size.",
        },
        {
          name: "Dashboard",
          responsibility:
            "Service table with trend lines, a latency chart with tooltip and table view, incidents, controls.",
        },
        {
          name: "Actual measurements",
          responsibility:
            "GET /api/lab/ping round trips and per-tick CPU time, labelled and styled apart from simulated values.",
        },
      ],
    },
    features: [
      "Service health indicators with thresholds stated on screen",
      "Simulated p50 and p95 latency per service, charted over 90 seconds",
      "Latency spike, error burst and outage injection; recover one or all",
      "Incidents with severity and duration; an event log",
      "Pause, 1× / 4× speed and reset",
      "Real round-trip and compute measurements, clearly separated",
    ],
    stack: ["Next.js", "React", "TypeScript", "SVG", "Vitest", "Playwright", "axe-core"],
    decisions: [
      {
        decision: "Derive each tick's randomness from (seed, tick, service)",
        rationale:
          "Every run is reproducible, tests can assert exact behaviour, and the state stays small.",
        tradeOff:
          "The noise has no memory between ticks, so slow drifts have to be modelled explicitly (a gentle wave in traffic).",
      },
      {
        decision: "Hysteresis for incidents",
        rationale:
          "Opening after 3 bad seconds and resolving after 5 good ones avoids flapping incidents from single noisy samples.",
        tradeOff: "Short real outages under 3 seconds never become incidents.",
      },
      {
        decision: "Show simulated and real numbers side by side, never mixed",
        rationale:
          "A demonstration loses credibility the moment a reader can't tell modelled data from measured data.",
        tradeOff:
          "The real measurements are modest: a ping and compute time, not infrastructure metrics.",
      },
    ],
    challenges: [
      {
        challenge: "On phones the page scrolled sideways although every visible element fitted.",
        solution:
          "A visually hidden table header was absolutely positioned outside its scroll container; scroll containers are now positioned, and an end-to-end test checks for horizontal overflow on every Lab page.",
      },
      {
        challenge: "The latency chart kept its initial 600 px width inside a narrow grid column.",
        solution:
          "Grid items holding measured content get min-width: 0, so the chart's resize observer sees the real width.",
      },
    ],
    results: [
      {
        statement:
          "unit tests passing: determinism, health, propagation, incident hysteresis and reset",
        metric: "10 / 10",
        source: "Vitest 5.1.2, tests/unit/pulse/simulation.test.ts, 2026-12-03.",
      },
      {
        statement: "end-to-end runs passing, with no automatic accessibility violations",
        metric: "4 / 4",
        source:
          "Playwright, 2 scenarios (outage → incidents → recovery; pause, real measurements, reset) on desktop and mobile Chrome against a production build, with axe-core 4.14.1, 2026-12-03.",
      },
      {
        statement: "of JavaScript on first load, within the 180 KB budget for Lab pages",
        metric: "164 KB",
        source:
          "Compressed transfer size of the scripts in the page HTML, local production build, Chrome mobile profile, median of 3 loads traced with the DevTools protocol, 2026-12-03. Since 2026-12-03 the measurement includes about 0.5 KB of security headers per script.",
      },
    ],
    media: {
      cover: {
        kind: "image",
        src: "/work/pulse/cover.webp",
        alt: "The Pulse monitoring console: simulation controls, the failure-injection panel, six services with p95 latency, error rate and request rate, and the panel of real measurements taken in the browser.",
        caption:
          "Simulated telemetry with real browser measurements, captured from the running demonstration.",
        width: 1356,
        height: 848,
      },
      gallery: [],
    },
    links: { lab: "/lab/pulse" },
    lessons: [
      "Deterministic simulations make monitoring logic testable to the exact tick.",
      "A single honest real measurement next to simulated ones makes the simulation easier to trust.",
    ],
    limitations: [
      "All service metrics are simulated; no real infrastructure is monitored.",
      "Percentiles are modelled per tick rather than computed from individual requests.",
      "No alerting, on-call, runbooks or long-term history.",
    ],
  },
];
