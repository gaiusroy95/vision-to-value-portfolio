import { objectives } from "@/content/expertise";
import { getPublishedExperiments } from "@/content/lab";
import { projects } from "@/content/projects";
import { type ObjectiveId } from "@/types/content";

/**
 * Business challenge explorer data (ADR 0012). Built entirely from existing,
 * owner-written content: each objective's business problems, approaches and
 * deliverables, with examples limited to verified, completed projects and
 * published Lab exhibits. Pure and serialisable (passed to a client component).
 */

export interface ChallengeExample {
  kind: "case-study" | "lab";
  name: string;
  description: string;
  href: string;
}

export interface Challenge {
  id: string;
  problem: string;
  objective: {
    id: ObjectiveId;
    title: string;
    shortLabel: string;
    promise: string;
    href: string;
    contactHref: string;
  };
  approaches: { title: string; detail: string }[];
  deliverables: string[];
  examples: ChallengeExample[];
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);

export function buildChallenges(): Challenge[] {
  const published = projects.filter(
    (p) => p.publication === "verified" && p.status === "completed",
  );
  const exhibits = getPublishedExperiments();

  return objectives.flatMap((objective) => {
    const caseStudies: ChallengeExample[] = published
      .filter(
        (p) => p.objectives.includes(objective.id) || objective.relatedProjects.includes(p.slug),
      )
      .sort((a, b) => a.order - b.order)
      .map((p) => ({
        kind: "case-study",
        name: p.name,
        description: p.tagline,
        href: `/work/${p.slug}`,
      }));
    const caseStudySlugs = new Set(caseStudies.map((c) => c.href.split("/").pop()));
    const lab: ChallengeExample[] = exhibits
      .filter((e) => objective.relatedLab.includes(e.slug) && !caseStudySlugs.has(e.caseStudy))
      .map((e) => ({
        kind: "lab",
        name: e.name,
        description: e.summary ?? e.proves,
        href: `/lab/${e.slug}`,
      }));

    return objective.problems.map((problem) => ({
      id: `${objective.id}--${slug(problem)}`,
      problem,
      objective: {
        id: objective.id,
        title: objective.title,
        shortLabel: objective.shortLabel,
        promise: objective.promise,
        href: `/expertise#${objective.id}`,
        contactHref: `/contact?intent=${objective.id}`,
      },
      approaches: objective.approaches.map((a) => ({ title: a.title, detail: a.detail })),
      deliverables: [...objective.deliverables],
      examples: [...caseStudies, ...lab].slice(0, 4),
    }));
  });
}
