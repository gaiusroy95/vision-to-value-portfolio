import { capabilityClusters } from "@/content/capabilities";
import { routes } from "@/config/navigation";
import { siteConfig } from "@/config/site";

/**
 * Home page copy. Brand statement, supporting line and CTAs are owner-approved
 * (Phase 05 brief). Metadata uses only verified capability facts.
 */
export const heroCopy = {
  index: "00",
  identity: siteConfig.identity,
  idea: "From vision.",
  outcome: "To real value.",
  statement: "I turn complex business challenges into intelligent, reliable digital products.",
  primaryCta: { label: "Explore my work", href: routes.work },
  secondaryCta: { label: "Let's connect", href: routes.contact },
  artDescription:
    "Illustration: a single point opens into a network of connections, snaps onto a grid, and resolves into a cut diamond whose lowest point is the lime Value Node: an idea becoming something of value.",
  meta: [
    { term: "Practice", detail: capabilityClusters.map((cluster) => cluster.name).join(" · ") },
    { term: "Method", detail: "Vision → Structure → Build → Value" },
    {
      term: "Builds",
      detail:
        "Web & mobile apps · AI agents & automation · APIs · SaaS & MVPs · E-commerce · Data & DevOps",
    },
  ],
} as const;
