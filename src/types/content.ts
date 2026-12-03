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
  | "onlinejobs"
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

export type EngagementKind =
  "employment" | "freelance" | "contract" | "founder" | "internship" | "volunteer";

export interface ExperienceEntry {
  organization: string;
  role: string;
  start: string; // ISO yyyy-mm
  end?: string; // ISO yyyy-mm; omitted = current
  summary?: string;
  /** How the work was done. Shown next to the dates. */
  kind?: EngagementKind;
  location?: string;
  /** Two or three concrete things done or shipped, in your words. */
  highlights?: string[];
  /** Optional https link to the organisation or the work. */
  href?: string;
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

/* ── Projects (src/content/projects.ts, ADR 0006) ────────────────────── */

export type ProjectCategory =
  "ai" | "automation" | "saas" | "ecommerce" | "mobile" | "infrastructure" | "interactive";

/** What kind of work this is — always shown, never blurred together. */
export type ProjectKind = "demonstration" | "commercial" | "open-source";

/** Lifecycle. Only `completed` work appears in the main gallery. */
export type ProjectStatus = "planned" | "in-progress" | "completed";

export interface ProjectMedia {
  kind: "image" | "video";
  /** Path under /public, e.g. /work/cortex/overview.avif */
  src: string;
  /** Describe what the screenshot demonstrates, not how it looks. */
  alt: string;
  caption?: string;
  width: number;
  height: number;
  /** Poster frame for videos. */
  poster?: string;
  /** `contain` for phone-shaped captures shown inside wider frames. Default `cover`. */
  fit?: "cover" | "contain";
}

export interface ArchitectureComponent {
  name: string;
  responsibility: string;
}

export interface EngineeringDecision {
  decision: string;
  rationale: string;
  tradeOff: string;
}

export interface ChallengeSolution {
  challenge: string;
  solution: string;
}

export interface SpecificationSection {
  heading: string;
  /** Optional one-sentence introduction. */
  intro?: string;
  points: string[];
}

export interface Project {
  slug: string;
  name: string;
  /** Short description — one sentence. */
  tagline: string;
  kind: ProjectKind;
  status: ProjectStatus;
  /**
   * Content gate. `draft` records render in development only (marked) and
   * never in production. Flip to `verified` only when every fact is true.
   */
  publication: FieldStatus;
  categories: ProjectCategory[];
  /** Business objectives this project demonstrates (src/content/expertise.ts). */
  objectives: ObjectiveId[];
  /** Gallery ordering (ascending). */
  order: number;
  year: number | null;
  /** Commercial work only. Confidential clients are described, never named. */
  client?: { name: string; confidential: boolean } | null;

  problem: string;
  users: string[];
  contribution: {
    /** e.g. "Sole designer and engineer" — exactly what I did. */
    role: string;
    /** e.g. "Solo" or "2 engineers + designer". */
    team: string;
    responsibilities: string[];
  };
  solution: string;
  architecture: { summary: string; components: ArchitectureComponent[] };
  features: string[];
  stack: string[];
  decisions: EngineeringDecision[];
  challenges: ChallengeSolution[];
  /** Measured results only, each with a source. Empty until measured. */
  results: ProjectOutcome[];
  media: { cover?: ProjectMedia; gallery: ProjectMedia[] };
  /** External links must be https URLs; `lab` is an internal /lab/<slug> path. */
  links: { repo?: string; live?: string; demo?: string; lab?: string };
  lessons: string[];
  /** Known limitations, stated plainly. */
  limitations?: string[];
  /**
   * Technical specification for engineering readers: data model, algorithms,
   * rules. Rendered in the Approach stage after the architecture.
   */
  specification?: SpecificationSection[];
  /** Owner-facing note. Never rendered. */
  note?: string;
}

export interface ExperimentNotes {
  /** What it demonstrates, in one or two sentences. */
  demonstrates: string;
  /** How it works: the mechanism, step by step. */
  how: string[];
  /** Relevant technical concepts, short phrases. */
  concepts: string[];
  /** Current limitations, stated plainly. */
  limitations: string[];
}

export interface LabExperimentMeta {
  slug: string;
  name: string;
  proves: string;
  statusLabel: LabStatusLabel;
  /** false until the experiment is built and passes QUALITY_STANDARDS. */
  published: boolean;
  /** Exhibit number on /lab, e.g. "06". Published exhibits only. */
  index?: string;
  /** Products are full demonstrations; experiments are focused studies. */
  group?: "product" | "experiment";
  /** One sentence for the exhibition label. */
  summary?: string;
  /** The main technique, e.g. "Canvas 2D · seeded simulation". */
  medium?: string;
  /** Case study slug (src/content/projects.ts), when one exists. */
  caseStudy?: string;
  notes?: ExperimentNotes;
}
