import { type LabExperimentMeta } from "@/types/content";

/**
 * Lab exhibits (ADR 0010). The single source for /lab, each Lab page's
 * number and status label, and the explanation notes under experiments.
 * Status labels are honest: LIVE AI, LIVE, SIMULATION or SAMPLE DATA.
 */
export const labExperiments: readonly LabExperimentMeta[] = [
  {
    slug: "cortex",
    index: "01",
    group: "product",
    name: "Cortex",
    proves: "AI applications, retrieval with citations, streaming, abuse protection",
    summary:
      "Ask a document library a question; every answer cites the exact passages it came from.",
    medium: "BM25 retrieval · optional live model · NDJSON streaming",
    statusLabel: "SIMULATION",
    published: true,
    caseStudy: "cortex",
  },
  {
    slug: "flowpilot",
    index: "02",
    group: "product",
    name: "FlowPilot",
    proves: "Workflow automation, execution engines, state management, complex interactive UI",
    summary:
      "Build an automation on a canvas, validate it, and watch a deterministic engine run it step by step.",
    medium: "SVG editor · topological execution engine",
    statusLabel: "SIMULATION",
    published: true,
    caseStudy: "flowpilot",
  },
  {
    slug: "maison",
    index: "03",
    group: "product",
    name: "Maison",
    proves: "E-commerce: catalog, variants, cart and pricing logic, checkout flow",
    summary:
      "A storefront where every price, discount and shipping rule comes from one tested function.",
    medium: "Scoped product theme · integer-cent pricing",
    statusLabel: "SIMULATION",
    published: true,
    caseStudy: "maison",
  },
  {
    slug: "orbit",
    index: "04",
    group: "product",
    name: "Orbit",
    proves: "Business dashboards: data modelling, filtering, analytics, visualisation",
    summary:
      "A sales dashboard where filters, charts and figures stay in agreement as you change the data.",
    medium: "Derived analytics · accessible SVG charts",
    statusLabel: "SAMPLE DATA",
    published: true,
    caseStudy: "orbit",
  },
  {
    slug: "finora",
    index: "05",
    group: "product",
    name: "Finora",
    proves: "Mobile-first product design: budgets, transactions, financial charts",
    summary: "A phone-first budget app that answers one question: is this month on track?",
    medium: "Mobile-first layout · budget pace model",
    statusLabel: "SAMPLE DATA",
    published: true,
    caseStudy: "finora",
  },
  {
    slug: "pulse",
    index: "06",
    group: "product",
    name: "Pulse",
    proves: "Infrastructure monitoring, observability, incident response",
    summary:
      "Six simulated services report health and latency; break one and watch the incident unfold.",
    medium: "Seeded tick simulation · dependency propagation",
    statusLabel: "SIMULATION",
    published: true,
    caseStudy: "pulse",
    notes: {
      demonstrates:
        "How a monitoring view turns raw service telemetry into health states, incidents and a readable timeline, and how one failing dependency spreads to the services that call it.",
      how: [
        "A simulation advances one tick per simulated second. Each service produces request rate, median (p50) and tail (p95) latency and error rate from a seeded random generator, so every run is reproducible.",
        "Health is derived from thresholds: degraded above 300 ms p95 or 2% errors, down above 25% errors.",
        "Faults are injected per service. A fault raises latency or errors at that service and, more weakly, at every service that depends on it.",
        "An incident opens after 3 consecutive unhealthy ticks and resolves after 5 healthy ones, so a single noisy tick does not page anyone.",
        "Two actual measurements sit beside the simulation: the round-trip time of real requests to this site's /api/lab/ping, and the time your browser spends computing each tick.",
      ],
      concepts: [
        "Latency percentiles (p50, p95)",
        "Service level thresholds",
        "Dependency graphs and failure propagation",
        "Hysteresis in alerting",
        "Deterministic simulation",
      ],
      limitations: [
        "All service metrics are simulated; no real infrastructure is monitored.",
        "Percentiles are modelled per tick, not computed from individual requests.",
        "There are no alerts, on-call rotations or runbooks, and history is limited to the last few minutes.",
      ],
    },
  },
  {
    slug: "api-explorer",
    index: "07",
    group: "experiment",
    name: "API Explorer",
    proves: "API design, validation, error handling, latency",
    summary:
      "Send real requests to safe local endpoints and inspect the request, response, timing and errors.",
    medium: "Next.js route handlers · Zod validation · AbortController",
    statusLabel: "LIVE",
    published: true,
    notes: {
      demonstrates:
        "How a well-behaved HTTP API answers good and bad requests: status codes, validation messages, size and rate limits, and what a client does about slow responses.",
      how: [
        "The endpoints are real route handlers on this site. They only read and validate in-memory synthetic data; nothing is stored, and no external service is called.",
        "The explorer builds the request from the form, shows exactly what will be sent, then measures the round trip with the browser's high-resolution clock.",
        "Server-side validation uses a schema; invalid input returns 400 with a field-level message, unknown resources 404, oversized bodies 413, wrong content types 415, and too many requests 429 with Retry-After.",
        "A client-side timeout aborts slow requests with AbortController, so a slow endpoint becomes a clear error instead of a stuck screen.",
      ],
      concepts: [
        "HTTP status codes",
        "Query, path and body parameters",
        "Schema validation",
        "Rate limiting",
        "Timeouts and cancellation",
      ],
      limitations: [
        "Four endpoints over a small synthetic catalog; there is no authentication or pagination.",
        "Rate limits are kept in server memory per instance.",
        "Measured times include your network and the server's current load, so they vary between attempts.",
      ],
    },
  },
  {
    slug: "event-stream",
    index: "08",
    group: "experiment",
    name: "Event Stream",
    proves: "Real-time data processing and visualisation",
    summary:
      "A live stream of synthetic product events, aggregated in a rolling window and drawn as it arrives.",
    medium: "Poisson event generator · ring buffer · Canvas 2D",
    statusLabel: "SIMULATION",
    published: true,
    notes: {
      demonstrates:
        "How to keep a live visualisation smooth and memory-stable while events arrive faster than anyone can read them.",
      how: [
        "A seeded generator produces events (page views, sign-ups, purchases, errors) in your browser. Arrivals follow a Poisson process at the rate you choose, with an optional burst.",
        "An aggregator keeps the last 60 seconds in a fixed-size ring buffer: counts per second and per type. Memory stays constant however long the stream runs.",
        "The throughput chart is drawn on a canvas, once per animation frame and only when the data changed. Under reduced motion it redraws at most once per second.",
        "Frame time and drawing cost are measured in your browser and shown separately from the synthetic event figures.",
      ],
      concepts: [
        "Event streams and Poisson arrivals",
        "Rolling windows and ring buffers",
        "Back-pressure by sampling (the event feed shows a sample, not every event)",
        "requestAnimationFrame rendering",
      ],
      limitations: [
        "Events are generated in the browser; there is no server, socket or message queue.",
        "Above about 2,000 events per second the generator batches events per frame, so timing inside a frame is approximate.",
        "The window is fixed at 60 seconds.",
      ],
    },
  },
  {
    slug: "procedural-geometry",
    index: "09",
    group: "experiment",
    name: "Procedural Geometry",
    proves: "Graphics programming, linear algebra, parametric modelling",
    summary:
      "Generate 3D shapes from equations, then rotate, project and reshape them with a few parameters.",
    medium: "Parametric surfaces · rotation matrices · perspective projection",
    statusLabel: "LIVE",
    published: true,
    notes: {
      demonstrates:
        "How a few numbers in an equation become a 3D shape, and how a 2D canvas shows it in perspective, with no 3D library.",
      how: [
        "Each shape is sampled from a parametric equation (a torus knot, a superformula surface or a Lissajous ribbon) into vertices and edges.",
        "Rotation is a product of three rotation matrices; dragging or the arrow keys change the angles.",
        "Each vertex is projected with a perspective divide, then edges are sorted back to front and drawn with depth-based emphasis.",
        "Geometry is regenerated only when a shape parameter changes; rotation only re-projects the same vertices.",
      ],
      concepts: [
        "Parametric curves and surfaces",
        "Rotation matrices",
        "Perspective projection",
        "Painter's algorithm",
        "Separating generation from rendering",
      ],
      limitations: [
        "Wireframe only: no lighting, hidden-surface removal or textures.",
        "Canvas 2D drawing slows down above a few thousand edges, so resolution is capped.",
        "The canvas image itself is described in text, not navigable by assistive technology.",
      ],
    },
  },
  {
    slug: "site-telemetry",
    name: "This Page, Measured",
    proves: "Performance engineering, DevOps",
    statusLabel: "LIVE",
    published: false,
  },
  {
    slug: "brief-to-blueprint",
    name: "Brief → Blueprint",
    proves: "AI applications, agents, product scoping",
    statusLabel: "LIVE AI",
    published: false,
  },
  {
    slug: "schema-studio",
    name: "Schema Studio",
    proves: "Database architecture",
    statusLabel: "LIVE",
    published: false,
  },
  {
    slug: "integration-pipeline",
    name: "Pipeline Under Pressure",
    proves: "APIs, webhooks, retries, idempotency, observability",
    statusLabel: "SIMULATION",
    published: false,
  },
];

export const getPublishedExperiments = () =>
  labExperiments.filter((experiment) => experiment.published);

export const getExperiment = (slug: string) => labExperiments.find((e) => e.slug === slug);

/** Lab index copy (ADR 0010). */
export const labCopy = {
  eyebrow: "Lab",
  title: "Working exhibits.",
  lede: "Nine pieces of software you can use, not screenshots. Products are complete demonstrations with case studies; experiments isolate one engineering idea each. Every exhibit says honestly what is real and what is simulated.",
  groups: {
    product: {
      title: "Products",
      lede: "Complete demonstrations of the kinds of software I build, each with a case study.",
    },
    experiment: {
      title: "Experiments",
      lede: "Focused studies of one technique, with notes on how they work and where they stop.",
    },
  },
  labels: {
    demonstrates: "Demonstrates",
    medium: "Medium",
    open: "Open the exhibit",
    caseStudy: "Case study",
  },
  statusKey:
    "LIVE: real computation in your browser or on this server. SIMULATION: modelled behaviour, labelled as such. SAMPLE DATA: real logic over invented data. LIVE AI: a language model, when configured.",
  notes: {
    title: "About this experiment",
    demonstrates: "What it demonstrates",
    how: "How it works",
    concepts: "Concepts",
    limitations: "Limitations",
  },
} as const;
