/**
 * Content integrity primitives (CONTENT_STRATEGY.md §6).
 *
 * Every personal or project fact is wrapped in a `Field`. Only `verified`
 * fields may reach production; `draft` fields render with a DraftMarker in
 * development and are omitted in production (see src/lib/content/fields.ts).
 */
export type FieldStatus = "draft" | "verified";

export interface Field<T> {
  value: T;
  status: FieldStatus;
  /** Why it's draft / what's needed to verify it. Never rendered. */
  note?: string;
}

/** A field that has not been provided yet. */
export type Unset = null;

export type Availability = "open" | "limited" | "unavailable";

export type EngagementType = "freelance" | "contract" | "full-time" | "partnership";

export type ProfilePlatform =
  | "github"
  | "gitlab"
  | "linkedin"
  | "x"
  | "bluesky"
  | "mastodon"
  | "stackoverflow"
  | "upwork"
  | "website"
  | "other";

export interface ProfileLink {
  platform: ProfilePlatform;
  /** Visible label, e.g. "GitHub". */
  label: string;
  /** Absolute https:// URL. Invalid or placeholder URLs are hidden automatically. */
  href: string;
  /** Optional handle shown next to the label, e.g. "@name". */
  handle?: string;
}

export interface ExperienceEntry {
  organization: string;
  role: string;
  start: string; // ISO yyyy-mm
  end?: string; // ISO yyyy-mm; omitted = current
  summary?: string;
}

export interface EducationEntry {
  institution: string;
  qualification: string;
  year?: number;
}

/* ── Expertise (src/content/expertise.ts) ─────────────────────────────── */

/** The six business objectives capabilities are organised around. */
export type ObjectiveId =
  | "build-my-product"
  | "make-it-intelligent"
  | "automate-my-business"
  | "grow-my-store"
  | "improve-my-software"
  | "scale-my-systems";

export interface Approach {
  /** Short name of the technique, e.g. "Retrieval with citations". */
  title: string;
  /** One sentence on what it means in practice. */
  detail: string;
}

export interface BusinessObjective {
  id: ObjectiveId;
  /** First-person business goal, e.g. "Build my product". */
  title: string;
  /** One or two words for compact lists, e.g. "Product". */
  shortLabel: string;
  /** The owner's scope line, e.g. "SaaS platforms, MVPs, web and mobile applications." */
  scope: string;
  /** One plain-language sentence a business reader understands immediately. */
  promise: string;
  /** Business problems it addresses — written from the client's side. */
  problems: string[];
  /** What can be delivered. */
  offers: string[];
  /** Relevant technical approaches. */
  approaches: Approach[];
  /** Typical deliverables a client receives. */
  deliverables: string[];
  /** Project slugs (src/content/projects.ts); only verified ones render. */
  relatedProjects: string[];
  /** Lab experiment slugs (src/content/lab.ts); only published ones render. */
  relatedLab: string[];
  /** Label for the contact call to action. */
  cta: string;
}

export type TechGroupId =
  | "frontend"
  | "backend"
  | "ai"
  | "automation"
  | "ecommerce"
  | "data"
  | "infrastructure"
  | "quality";

export interface TechGroup {
  id: TechGroupId;
  name: string;
  /** What this discipline covers, in plain language. */
  focus: string;
  /** Areas of work within the discipline. */
  scope: string[];
  /** Which business objectives it serves. */
  supports: ObjectiveId[];
  /** Specific technologies. Owner-verified only — drafts never render in production. */
  technologies: Field<string[]>;
}

/** Fidelity Scale stage codes (BRAND_STRATEGY.md §4.1). */
export type Stage = "F0" | "F1" | "F2" | "F3";

export type LabStatusLabel = "LIVE AI" | "LIVE" | "SIMULATION" | "SAMPLE DATA";

export interface ProjectOutcome {
  statement: string;
  metric?: string;
  /** Mandatory: where the number/claim comes from. */
  source: string;
}

/** Case-study metadata (SITE_ARCHITECTURE.md §3.2). Body content arrives in Phase 4. */
export interface ProjectMeta {
  slug: string;
  title: string;
  summary: string;
  /** Gates the whole project. Only "verified" projects are publicly listed. */
  status: FieldStatus;
  order: number;
  year: number | null;
  role: string | null;
  team: string | null;
  timeline: string | null;
  /** Business objectives this project demonstrates. */
  objectives: ObjectiveId[];
  stack: string[];
  links: { live?: string; repo?: string };
  confidential: boolean;
  outcomes: ProjectOutcome[];
}

export interface LabExperimentMeta {
  slug: string;
  name: string;
  proves: string;
  statusLabel: LabStatusLabel;
  /** false until the experiment is built and passes QUALITY_STANDARDS. */
  published: boolean;
}
