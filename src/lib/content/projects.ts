import { projects } from "@/content/projects";
import { isValidDestination } from "@/lib/content/links";
import { type Project, type ProjectCategory } from "@/types/content";

/**
 * Visibility rules for projects (ADR 0006). Every page asks these functions —
 * never filter `projects` directly in a component.
 *
 *            │ production                     │ development
 * ───────────┼────────────────────────────────┼──────────────────────────────
 * gallery    │ verified + completed           │ + drafts (marked), for design preview
 * in dev.    │ verified + planned/in-progress │ same
 * routes     │ verified + not planned         │ + drafts
 */
const isDev = process.env.NODE_ENV !== "production";

/* ── Integrity checks: fail the build instead of publishing a broken record ── */
const RESERVED_SLUGS = new Set(["category"]); // /work/category/[category]
{
  const seen = new Set<string>();
  for (const project of projects) {
    const fail = (reason: string) => {
      throw new Error(`Invalid project "${project.slug}": ${reason} (src/content/projects.ts)`);
    };
    if (seen.has(project.slug)) fail("duplicate slug");
    seen.add(project.slug);
    if (RESERVED_SLUGS.has(project.slug)) fail("slug is reserved");
    if (!/^[a-z0-9-]+$/.test(project.slug)) fail("slug must be kebab-case");
    if (project.results.some((result) => !result.source.trim()))
      fail("every result needs a source");
    if (project.kind === "commercial" && !project.client)
      fail("commercial work needs a client record");
    for (const [kind, href] of Object.entries(project.links)) {
      if (!href) continue;
      if (kind === "lab") {
        if (!/^\/lab\/[a-z0-9-]+$/.test(href))
          fail("links.lab must be an internal /lab/<slug> path");
      } else if (!isValidDestination(href)) {
        fail(`links.${kind} is not a valid https:// URL`);
      }
    }
    if (project.status === "completed" && project.features.length === 0) {
      fail("completed work must list its features");
    }
  }
}

const byOrder = (a: Project, b: Project) => a.order - b.order;

export const isDraft = (project: Project) => project.publication === "draft";

/** May this project appear anywhere in the current environment? */
export const isVisible = (project: Project) => project.publication === "verified" || isDev;

/** Completed, verified work. In development, drafts join so the design can be reviewed. */
export function getGalleryProjects(category?: ProjectCategory): Project[] {
  return projects
    .filter((project) =>
      project.publication === "verified" ? project.status === "completed" : isDev,
    )
    .filter((project) => !category || project.categories.includes(category))
    .sort(byOrder);
}

/** Verified but unfinished work — always labelled, never mixed with completed work. */
export function getInDevelopmentProjects(): Project[] {
  return projects
    .filter((project) => project.publication === "verified" && project.status !== "completed")
    .sort(byOrder);
}

/** Has a case-study page in this environment. Planned work has nothing to show yet. */
export const isRoutable = (project: Project) =>
  isVisible(project) && (isDraft(project) || project.status !== "planned");

export const getRoutableProjects = () => projects.filter(isRoutable).sort(byOrder);

export const getProject = (slug: string) => projects.find((project) => project.slug === slug);

/** Every slug ever defined — generateStaticParams needs at least one entry. */
export const allProjectSlugs = () => projects.map((project) => project.slug);

/** Up to `limit` routable projects sharing a category or objective, best match first. */
export function getRelatedProjects(project: Project, limit = 2): Project[] {
  const score = (other: Project) =>
    other.categories.filter((c) => project.categories.includes(c)).length * 2 +
    other.objectives.filter((o) => project.objectives.includes(o)).length;
  return getRoutableProjects()
    .filter((other) => other.slug !== project.slug)
    .map((other) => ({ other, s: score(other) }))
    .filter(({ s }) => s > 0)
    .sort((a, b) => b.s - a.s || a.other.order - b.other.order)
    .slice(0, limit)
    .map(({ other }) => other);
}

/** Previous / next in gallery order among routable projects. */
export function getAdjacentProjects(project: Project) {
  const list = getRoutableProjects();
  const i = list.findIndex((p) => p.slug === project.slug);
  return {
    previous: i > 0 ? list[i - 1] : undefined,
    next: i >= 0 && i < list.length - 1 ? list[i + 1] : undefined,
  };
}

/** Number of gallery projects per category (for filter labels). */
export function countByCategory(): Record<ProjectCategory, number> {
  const counts = {} as Record<ProjectCategory, number>;
  for (const project of getGalleryProjects()) {
    for (const category of project.categories) counts[category] = (counts[category] ?? 0) + 1;
  }
  return counts;
}
