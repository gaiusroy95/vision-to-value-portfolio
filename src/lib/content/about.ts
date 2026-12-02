import { objectives } from "@/content/expertise";
import { getPublishedExperiments } from "@/content/lab";
import { type Profile, profile as defaultProfile } from "@/content/profile";
import { projects } from "@/content/projects";
import { resolveAvailability, type ResolvedAvailability } from "@/lib/content/availability";
import { resolveField } from "@/lib/content/fields";
import { isValidDestination } from "@/lib/content/links";
import { type EducationEntry, type ExperienceEntry, type Field } from "@/types/content";

/**
 * About page model (Phase 14). Every personal fact comes from
 * src/content/profile.ts through resolveField: verified values always,
 * drafts in development only (marked), nothing in production until it's
 * confirmed. Sections with no visible content are omitted entirely.
 */

export interface Shown<T> {
  value: T;
  isDraft: boolean;
}

export interface TimelineEntry extends ExperienceEntry {
  isDraft: boolean;
  period: string;
  /** Validated href, or undefined. */
  link?: string;
}

export interface AboutModel {
  identity: string;
  philosophy: string | null;
  name?: Shown<string>;
  shortBio?: Shown<string>;
  introduction?: Shown<string[]>;
  portrait?: Shown<{ src: string; alt: string; width: number; height: number }>;
  facts: { term: string; detail: string; isDraft: boolean }[];
  experience: TimelineEntry[];
  education: (EducationEntry & { isDraft: boolean })[];
  collaboration?: Shown<string[]>;
  careerDirection?: Shown<string>;
  availability: ResolvedAvailability | null;
  engagement?: Shown<string[]>;
  responseTime?: Shown<string>;
  resume?: Shown<{ href: string; size: string }>;
}

const MONTH = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatPeriod(start: string, end?: string): string {
  const fmt = (iso: string) => {
    const date = new Date(`${iso}-01T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? iso : MONTH.format(date);
  };
  return `${fmt(start)} – ${end ? fmt(end) : "Present"}`;
}

function shown<T>(field: Field<T>): Shown<NonNullable<T>> | undefined {
  const resolved = resolveField(field);
  return resolved.visible ? { value: resolved.value, isDraft: resolved.isDraft } : undefined;
}

const ENGAGEMENT: Record<string, string> = {
  freelance: "Freelance projects",
  contract: "Contracts",
  "full-time": "Full-time roles",
  partnership: "Long-term partnerships",
};

/**
 * Build the model. `fileExists` is injected so the résumé and portrait show
 * only when the configured file is really there (server check in the page,
 * stubbed in tests).
 */
export function buildAboutModel(
  profile: Profile = defaultProfile,
  fileExists: (href: string, kind: "resume" | "image") => { bytes: number } | null = () => null,
): AboutModel {
  const facts: AboutModel["facts"] = [];
  const location = shown(profile.location);
  if (location) facts.push({ term: "Based in", detail: location.value, isDraft: location.isDraft });
  const timezone = shown(profile.timezone);
  if (timezone)
    facts.push({ term: "Time zone", detail: timezone.value, isDraft: timezone.isDraft });
  const languages = shown(profile.languages);
  if (languages)
    facts.push({
      term: "Languages",
      detail: languages.value.join(", "),
      isDraft: languages.isDraft,
    });
  const years = shown(profile.yearsOfExperience);
  if (years && Number.isInteger(years.value) && years.value > 0) {
    facts.push({
      term: "Experience",
      detail: `${years.value} year${years.value === 1 ? "" : "s"} building software`,
      isDraft: years.isDraft,
    });
  }

  const experience: TimelineEntry[] = profile.experience
    .map((field) => shown(field))
    .filter((entry): entry is Shown<ExperienceEntry> => entry !== undefined)
    .map(({ value, isDraft }) => ({
      ...value,
      isDraft,
      period: formatPeriod(value.start, value.end),
      link: value.href && isValidDestination(value.href) ? value.href : undefined,
    }))
    .sort(
      (a, b) =>
        (b.end ?? "9999-12").localeCompare(a.end ?? "9999-12") || b.start.localeCompare(a.start),
    );

  const education = profile.education
    .map((field) => shown(field))
    .filter((entry): entry is Shown<EducationEntry> => entry !== undefined)
    .map(({ value, isDraft }) => ({ ...value, isDraft }))
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0));

  const longBio = shown(profile.longBio);
  const portraitField = shown(profile.portrait);
  const portrait =
    portraitField && fileExists(portraitField.value.src, "image") ? portraitField : undefined;
  const cv = shown(profile.cvFile);
  const cvFile = cv ? fileExists(cv.value, "resume") : null;
  const engagement = shown(profile.engagementTypes);

  return {
    identity: shown(profile.identity)?.value ?? "",
    philosophy: shown(profile.philosophy)?.value ?? null,
    name: shown(profile.fullName),
    shortBio: shown(profile.shortBio),
    introduction: longBio
      ? {
          value: longBio.value
            .split(/\n\s*\n/)
            .map((p) => p.trim())
            .filter(Boolean),
          isDraft: longBio.isDraft,
        }
      : undefined,
    portrait,
    facts,
    experience,
    education,
    collaboration: shown(profile.collaboration),
    careerDirection: shown(profile.careerDirection),
    availability: resolveAvailability(profile.availability),
    engagement: engagement
      ? { value: engagement.value.map((e) => ENGAGEMENT[e] ?? e), isDraft: engagement.isDraft }
      : undefined,
    responseTime: shown(profile.responseTime),
    resume:
      cv && cvFile
        ? {
            value: { href: cv.value, size: `${Math.max(1, Math.round(cvFile.bytes / 1024))} KB` },
            isDraft: cv.isDraft,
          }
        : undefined,
  };
}

export interface Strength {
  id: string;
  title: string;
  promise: string;
  evidence: { name: string; href: string; demo?: string }[];
}

/**
 * Technical strengths, evidenced: each business capability that at least one
 * verified, completed project demonstrates, with links to that work. Plus the
 * technologies actually used in those projects (from their records).
 */
export function strengthsFromEvidence() {
  const published = projects
    .filter((p) => p.publication === "verified" && p.status === "completed")
    .sort((a, b) => a.order - b.order);
  const demos = new Map(getPublishedExperiments().map((e) => [e.caseStudy, `/lab/${e.slug}`]));

  const strengths: Strength[] = objectives.flatMap((objective) => {
    const evidence = published
      .filter((p) => p.objectives.includes(objective.id))
      .map((p) => ({
        name: p.name,
        href: `/work/${p.slug}`,
        demo: p.links.lab ?? demos.get(p.slug),
      }));
    return evidence.length
      ? [{ id: objective.id, title: objective.title, promise: objective.promise, evidence }]
      : [];
  });

  const counts = new Map<string, number>();
  for (const project of published)
    for (const tech of project.stack) counts.set(tech, (counts.get(tech) ?? 0) + 1);
  const technologies = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }));

  return { strengths, technologies, projectCount: published.length };
}
