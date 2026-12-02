import { type LabExperimentMeta } from "@/types/content";

/** Lab experiments (SITE_ARCHITECTURE.md §2.4). Unpublished until built in Phase 5. */
export const labExperiments: readonly LabExperimentMeta[] = [
  {
    slug: "cortex",
    name: "Cortex",
    proves: "AI applications, retrieval with citations, streaming, abuse protection",
    statusLabel: "SIMULATION",
    published: true,
  },
  {
    slug: "flowpilot",
    name: "FlowPilot",
    proves: "Workflow automation, execution engines, state management, complex interactive UI",
    statusLabel: "SIMULATION",
    published: true,
  },
  {
    slug: "maison",
    name: "Maison",
    proves: "E-commerce: catalog, variants, cart and pricing logic, checkout flow",
    statusLabel: "SIMULATION",
    published: true,
  },
  {
    slug: "orbit",
    name: "Orbit",
    proves: "Business dashboards: data modelling, filtering, analytics, visualisation",
    statusLabel: "SAMPLE DATA",
    published: true,
  },
  {
    slug: "finora",
    name: "Finora",
    proves: "Mobile-first product design: budgets, transactions, financial charts",
    statusLabel: "SAMPLE DATA",
    published: true,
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
