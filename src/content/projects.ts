import { type ProjectMeta } from "@/types/content";

/**
 * Case-study registry (SITE_ARCHITECTURE.md §3.2).
 *
 * Add a project ONLY with owner-supplied material and permission to publish.
 * Never add placeholder or illustrative projects. Long-form MDX bodies arrive
 * in Phase 4; this file holds the metadata used by indexes, SEO and filters.
 */
export const projects: readonly ProjectMeta[] = [
  {
    slug: "colophon",
    title: "This website",
    summary: "How From Vision to Value is designed and engineered, as case study #0.",
    status: "draft", // becomes verified once the Colophon write-up is complete (Phase 4)
    order: 0,
    year: null,
    role: null,
    team: null,
    timeline: null,
    capabilities: ["web-applications", "software-engineering", "devops"],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    links: {},
    confidential: false,
    outcomes: [],
  },
];

const byOrder = (a: ProjectMeta, b: ProjectMeta) => a.order - b.order;

/** Projects that may appear on public pages. */
export const getPublishedProjects = () =>
  projects.filter((project) => project.status === "verified").sort(byOrder);

export const getProject = (slug: string) => projects.find((project) => project.slug === slug);
