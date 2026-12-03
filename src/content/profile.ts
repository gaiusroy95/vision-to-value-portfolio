import { draft, verified } from "@/lib/content/fields";
import {
  type Availability,
  type EducationEntry,
  type EngagementType,
  type ExperienceEntry,
  type Field,
  type ProfileLink,
  type Unset,
} from "@/types/content";

/**
 * Personal profile — the ONLY place personal facts are defined.
 *
 * Rules (CLAUDE.md §5, CONTENT_STRATEGY.md §6):
 * - Never invent values. Unknown facts stay `draft(null)` or empty arrays.
 * - Flip a field to `verified(...)` only after the owner confirms it.
 * - Draft values show in development (with DraftMarker) and are omitted in production.
 * - The contact email is NOT stored here — it comes from the CONTACT_EMAIL env var.
 */
export const profile = {
  // ── Verified (owner-provided) ────────────────────────────────────────────
  brandName: verified("From Vision to Value"),
  identity: verified("Software, AI & Digital Product Engineer"),
  /** Core philosophy (owner-provided, Phase 14). */
  philosophy: verified("Great ideas deserve great execution."),

  // ── Draft (awaiting owner) ───────────────────────────────────────────────
  fullName: draft<string | Unset>(null, "Display name for title, About and JSON-LD"),
  shortBio: draft<string | Unset>(null, "1–2 sentence introduction, in your own words"),
  longBio: draft<string | Unset>(
    null,
    "About page introduction: 1–3 short paragraphs (blank line between)",
  ),
  yearsOfExperience: draft<number | Unset>(
    null,
    "Whole years of professional software experience. Shown only once verified.",
  ),
  careerDirection: draft<string | Unset>(
    null,
    "What you want to work on next: roles, problems, industries. In your words.",
  ),
  collaboration: draft<string[]>(
    [],
    "How you communicate and collaborate: 2–4 concrete points (e.g. update cadence, tools, time zones).",
  ),
  location: draft<string | Unset>(null, 'Shown as "Based in X"'),
  timezone: draft<string | Unset>(null, "IANA zone, e.g. Europe/Berlin"),
  languages: draft<string[]>([], "Spoken languages"),
  availability: draft<{ status: Availability; asOf: string; note?: string } | Unset>(
    null,
    "Current availability + date it was last confirmed",
  ),
  engagementTypes: draft<EngagementType[]>([], "Engagement models offered"),
  responseTime: draft<string | Unset>(null, 'e.g. "two business days"'),
  /** Résumé PDF under /public, e.g. "/resume.pdf". The button shows only when verified AND the file exists. */
  cvFile: draft<string | Unset>(null, "Path to résumé PDF in /public, e.g. /resume.pdf"),
  typicalStack: draft<string[]>([], "Technologies actually used in delivered work"),
  budgetRanges: draft<string[]>([], "Contact form budget options"),
  /**
   * Optional authentic photograph under /public, e.g. { src: "/portrait.jpg",
   * alt: "…", width: 1200, height: 1500 }. Shown only when verified AND the
   * file exists. Never replace it with a generated image.
   */
  portrait: draft<{ src: string; alt: string; width: number; height: number } | Unset>(
    null,
    "Optional authentic photo",
  ),

  /**
   * Professional links (GitHub, LinkedIn, …). Each entry is verified individually.
   * Entries with invalid, non-https or placeholder URLs are hidden automatically
   * (src/lib/content/links.ts). Example:
   *   verified({ platform: "github", label: "GitHub", href: "https://github.com/<handle>" }),
   *   verified({ platform: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/<handle>" }),
   *   verified({ platform: "onlinejobs", label: "OnlineJobs.ph", href: "https://www.onlinejobs.ph/jobseekers/info/<id>" }),
   * The email address is never stored here: it comes from CONTACT_EMAIL.
   */
  links: [] as Field<ProfileLink>[],
  /**
   * Professional experience, newest first or in any order (sorted on render).
   * Only verified entries ever render; never add an entry that isn't real.
   * Example:
   *   verified({ organization: "…", role: "…", start: "2022-03", end: "2024-06",
   *              kind: "employment", summary: "…", highlights: ["…"] }),
   */
  experience: [] as Field<ExperienceEntry>[],
  /** Education. Only verified entries ever render. */
  education: [] as Field<EducationEntry>[],
} as const;

export type Profile = typeof profile;
