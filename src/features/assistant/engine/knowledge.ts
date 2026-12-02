import { methodPassages } from "@/content/assistant";
import { objectives, techGroups } from "@/content/expertise";
import { getPublishedExperiments } from "@/content/lab";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { verifiedValue } from "@/lib/content/fields";
import { isValidDestination } from "@/lib/content/links";
import { type Indexable } from "@/lib/search/bm25";
import { type ObjectiveId, type Project } from "@/types/content";

/**
 * The assistant's knowledge base (ADR 0011): one passage per retrievable fact
 * group, built ONLY from published, verified content. Drafts are excluded in
 * every environment, so nothing unconfirmed can reach an answer.
 */

export type PassageKind = "project" | "capability" | "technology" | "lab" | "profile" | "method";

export interface KnowledgePassage extends Indexable {
  kind: PassageKind;
  /** Display title, e.g. "Cortex · Architecture". */
  title: string;
  /** Internal link to the evidence. */
  href: string;
  projectSlug?: string;
  objectiveId?: ObjectiveId;
}

export interface ProjectCard {
  slug: string;
  name: string;
  tagline: string;
  href: string;
  labHref?: string;
  objectives: ObjectiveId[];
}

const list = (items: readonly string[]) => items.join("; ");

/** Projects the public site shows: verified and completed only. */
export const publishedProjects = (): Project[] =>
  projects
    .filter((p) => p.publication === "verified" && p.status === "completed")
    .sort((a, b) => a.order - b.order);

function projectPassages(project: Project): KnowledgePassage[] {
  const base = { kind: "project" as const, projectSlug: project.slug };
  const href = `/work/${project.slug}`;
  const passages: KnowledgePassage[] = [
    {
      ...base,
      id: `project:${project.slug}:overview`,
      heading: project.name,
      title: project.name,
      href,
      text: `${project.name}: ${project.tagline} Kind: ${project.kind === "demonstration" ? "a personal demonstration project, not client work" : project.kind}. Problem: ${project.problem} Solution: ${project.solution}`,
    },
    {
      ...base,
      id: `project:${project.slug}:build`,
      heading: `${project.name} architecture and stack`,
      title: `${project.name} · Architecture`,
      href: `${href}#approach`,
      text: `${project.architecture.summary} Components: ${list(project.architecture.components.map((c) => `${c.name}: ${c.responsibility}`))}. Features: ${list(project.features)}. Stack: ${project.stack.join(", ")}.`,
    },
    {
      ...base,
      id: `project:${project.slug}:contribution`,
      heading: `${project.name} contribution`,
      title: `${project.name} · Contribution`,
      href: `${href}#build`,
      text: `Role on ${project.name}: ${project.contribution.role}. Team: ${project.contribution.team}. Responsibilities: ${list(project.contribution.responsibilities)}.`,
    },
  ];
  if (project.decisions.length) {
    passages.push({
      ...base,
      id: `project:${project.slug}:decisions`,
      heading: `${project.name} engineering decisions`,
      title: `${project.name} · Decisions`,
      href: `${href}#approach`,
      text: list(
        project.decisions.map((d) => `${d.decision}: ${d.rationale} Trade-off: ${d.tradeOff}`),
      ),
    });
  }
  if (project.results.length) {
    passages.push({
      ...base,
      id: `project:${project.slug}:results`,
      heading: `${project.name} measured results`,
      title: `${project.name} · Results`,
      href: `${href}#value`,
      text: list(
        project.results.map(
          (r) => `${r.metric ? `${r.metric} ` : ""}${r.statement} (source: ${r.source})`,
        ),
      ),
    });
  }
  if (project.limitations?.length) {
    passages.push({
      ...base,
      id: `project:${project.slug}:limitations`,
      heading: `${project.name} limitations`,
      title: `${project.name} · Limitations`,
      href: `${href}#value`,
      text: list(project.limitations),
    });
  }
  return passages;
}

/** Profile facts: verified values only, each its own passage. */
function profilePassages(): KnowledgePassage[] {
  const passages: KnowledgePassage[] = [];
  const add = (id: string, heading: string, text: string, href = "/about") =>
    passages.push({ kind: "profile", id: `profile:${id}`, heading, title: heading, href, text });

  const identity = verifiedValue(profile.identity);
  if (identity)
    add(
      "identity",
      "Professional identity",
      `Works as a ${identity}, under the name ${verifiedValue(profile.brandName) ?? "From Vision to Value"}.`,
      "/",
    );
  const philosophy = verifiedValue(profile.philosophy);
  if (philosophy)
    add(
      "philosophy",
      "Engineering philosophy",
      `Core philosophy: ${philosophy} In practice: the problem is written down before the code, decisions are recorded with their trade-offs, quality is tested, and results are reported only when measured.`,
      "/about",
    );
  const years = verifiedValue(profile.yearsOfExperience);
  if (years)
    add("years", "Years of experience", `${years} years of professional software experience.`);
  const direction = verifiedValue(profile.careerDirection);
  if (direction) add("direction", "Career direction", direction);
  const collaboration = verifiedValue(profile.collaboration);
  if (collaboration?.length)
    add("collaboration", "Communication and collaboration", list(collaboration));
  const bio = verifiedValue(profile.shortBio);
  if (bio) add("bio", "About", bio);
  const location = verifiedValue(profile.location);
  if (location) add("location", "Location", `Based in ${location}.`);
  const languages = verifiedValue(profile.languages);
  if (languages?.length) add("languages", "Languages", `Speaks ${languages.join(", ")}.`);
  const availability = verifiedValue(profile.availability);
  if (availability) {
    const status = {
      open: "available for new projects",
      limited: "of limited availability",
      unavailable: "not taking new projects",
    }[availability.status];
    add(
      "availability",
      "Availability",
      `Currently ${status} (as of ${availability.asOf}).${availability.note ? ` ${availability.note}` : ""}`,
      "/contact",
    );
  }
  const engagement = verifiedValue(profile.engagementTypes);
  if (engagement?.length)
    add(
      "engagement",
      "Engagement types",
      `Works on ${engagement.join(", ")} engagements.`,
      "/contact",
    );
  const experience = profile.experience.map(verifiedValue).filter((e) => e !== undefined);
  if (experience.length) {
    add(
      "experience",
      "Experience",
      list(
        experience.map((e) => `${e.role} at ${e.organization} (${e.start}–${e.end ?? "present"})`),
      ),
    );
  }
  const education = profile.education.map(verifiedValue).filter((e) => e !== undefined);
  if (education.length)
    add(
      "education",
      "Education",
      list(education.map((e) => `${e.qualification}, ${e.institution}`)),
    );
  const links = profile.links
    .map(verifiedValue)
    .filter((l) => l !== undefined && isValidDestination(l.href));
  if (links.length)
    add("links", "Professional profiles", list(links.map((l) => `${l!.label}: ${l!.href}`)));
  return passages;
}

/**
 * Which profile facts are NOT published. Used to answer "unavailable"
 * deterministically and to tell the model explicitly what it must not claim.
 */
export function unpublishedFacts(): string[] {
  const missing: string[] = [];
  if (!verifiedValue(profile.fullName)) missing.push("full name");
  if (!verifiedValue(profile.location)) missing.push("location");
  if (!verifiedValue(profile.availability)) missing.push("current availability");
  if (!verifiedValue(profile.engagementTypes)?.length) missing.push("engagement types and rates");
  if (!verifiedValue(profile.yearsOfExperience)) missing.push("years of experience");
  if (!profile.experience.some((e) => verifiedValue(e)))
    missing.push("employment history, employers and years of experience");
  if (!profile.education.some((e) => verifiedValue(e)))
    missing.push("education, degrees and certifications");
  missing.push("client testimonials and references");
  return missing;
}

export function buildKnowledge(): KnowledgePassage[] {
  const passages: KnowledgePassage[] = [];
  for (const project of publishedProjects()) passages.push(...projectPassages(project));

  for (const objective of objectives) {
    passages.push({
      kind: "capability",
      id: `capability:${objective.id}`,
      objectiveId: objective.id,
      heading: objective.title,
      title: `Capability · ${objective.title}`,
      href: `/expertise#${objective.id}`,
      text: `${objective.promise} Scope: ${objective.scope} Problems addressed: ${list(objective.problems)}. Offers: ${list(objective.offers)}. Approaches: ${list(objective.approaches.map((a) => `${a.title}: ${a.detail}`))}. Deliverables: ${list(objective.deliverables)}.`,
    });
  }

  for (const group of techGroups) {
    const technologies = verifiedValue(group.technologies);
    passages.push({
      kind: "technology",
      id: `technology:${group.id}`,
      heading: group.name,
      title: `Technical discipline · ${group.name}`,
      href: `/expertise#${group.id}`,
      text: `${group.focus} Scope: ${list(group.scope)}.${technologies?.length ? ` Technologies: ${technologies.join(", ")}.` : ""}`,
    });
  }

  for (const exhibit of getPublishedExperiments()) {
    passages.push({
      kind: "lab",
      id: `lab:${exhibit.slug}`,
      heading: exhibit.name,
      title: `Lab · ${exhibit.name}`,
      href: `/lab/${exhibit.slug}`,
      projectSlug: exhibit.caseStudy,
      text: `${exhibit.name}: ${exhibit.summary ?? ""} Demonstrates: ${exhibit.proves}. Technique: ${exhibit.medium ?? ""}. Status: ${exhibit.statusLabel}.${exhibit.notes ? ` ${exhibit.notes.demonstrates} Limitations: ${list(exhibit.notes.limitations)}.` : ""}`,
    });
  }

  for (const method of methodPassages) {
    passages.push({ kind: "method", title: `Method · ${method.heading}`, ...method });
  }
  passages.push(...profilePassages());
  return passages;
}

export function projectCards(): ProjectCard[] {
  const labBySlug = new Map(getPublishedExperiments().map((e) => [e.caseStudy, `/lab/${e.slug}`]));
  return publishedProjects().map((p) => ({
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    href: `/work/${p.slug}`,
    labHref: p.links.lab ?? labBySlug.get(p.slug),
    objectives: p.objectives,
  }));
}
