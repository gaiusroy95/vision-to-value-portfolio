import { type Capability, type CapabilityCluster } from "@/types/content";

/** Capability areas are owner-provided facts (CONTENT_STRATEGY.md §6.1). */
export const capabilityClusters: readonly CapabilityCluster[] = [
  {
    id: "products",
    name: "Products",
    promise: "Web, mobile and commerce products that people can rely on.",
  },
  {
    id: "intelligence",
    name: "Intelligence",
    promise: "AI applications, agents and automation that do real work.",
  },
  {
    id: "foundations",
    name: "Foundations",
    promise: "Integrations, data and infrastructure that keep it all running.",
  },
];

export const capabilities: readonly Capability[] = [
  { id: "software-engineering", name: "Software engineering", cluster: "products" },
  { id: "web-applications", name: "Web application development", cluster: "products" },
  { id: "mobile-applications", name: "Mobile application development", cluster: "products" },
  { id: "saas-mvp", name: "SaaS & MVP development", cluster: "products" },
  { id: "e-commerce", name: "E-commerce", cluster: "products" },
  { id: "ai-applications", name: "AI-powered applications", cluster: "intelligence" },
  { id: "agents-automation", name: "Intelligent agents & automation", cluster: "intelligence" },
  { id: "api-integrations", name: "API integrations", cluster: "foundations" },
  { id: "database-architecture", name: "Database architecture", cluster: "foundations" },
  { id: "devops", name: "DevOps", cluster: "foundations" },
];

export const capabilitiesByCluster = (clusterId: CapabilityCluster["id"]) =>
  capabilities.filter((capability) => capability.cluster === clusterId);
