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

  // ── Draft (awaiting owner) ───────────────────────────────────────────────
  fullName: draft<string | Unset>(null, "Display name for title, About and JSON-LD"),
  shortBio: draft<string | Unset>(null, "1–2 sentence introduction"),
  longBio: draft<string | Unset>(null, "About page narrative"),
  location: draft<string | Unset>(null, 'Shown as "Based in X"'),
  timezone: draft<string | Unset>(null, "IANA zone, e.g. Europe/Berlin"),
  languages: draft<string[]>([], "Spoken languages"),
  availability: draft<{ status: Availability; asOf: string; note?: string } | Unset>(
    null,
    "Current availability + date it was last confirmed",
  ),
  engagementTypes: draft<EngagementType[]>([], "Engagement models offered"),
  responseTime: draft<string | Unset>(null, 'e.g. "two business days"'),
  cvFile: draft<string | Unset>(null, "Path to CV PDF in /public"),
  typicalStack: draft<string[]>([], "Technologies actually used in delivered work"),
  budgetRanges: draft<string[]>([], "Contact form budget options"),
  portrait: draft<{ src: string; alt: string } | Unset>(null, "Optional"),

  /**
   * Professional links (GitHub, LinkedIn, …). Each entry is verified individually.
   * Entries with invalid, non-https or placeholder URLs are hidden automatically
   * (src/lib/content/links.ts). Example:
   *   verified({ platform: "github", label: "GitHub", href: "https://github.com/<handle>" }),
   */
  links: [] as Field<ProfileLink>[],
  /** Employment history. Only verified entries ever render. */
  experience: [] as Field<ExperienceEntry>[],
  /** Education. Only verified entries ever render. */
  education: [] as Field<EducationEntry>[],
} as const;

export type Profile = typeof profile;
