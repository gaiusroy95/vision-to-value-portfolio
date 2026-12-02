import { profile } from "@/content/profile";
import { resolveField } from "@/lib/content/fields";
import { type Field, type ProfileLink } from "@/types/content";

/** Hostnames that indicate an unfinished example rather than a real profile. */
const PLACEHOLDER_HOSTS = new Set(["example.com", "example.org", "example.net", "localhost"]);
const PLACEHOLDER_PATTERN = /(your[-_]?(name|handle|username|profile)|<[^>]*>|username|changeme)/i;

/**
 * A destination is valid only if it is an absolute https:// URL with a real
 * hostname and no obvious placeholder text.
 */
export function isValidDestination(href: string): boolean {
  if (PLACEHOLDER_PATTERN.test(href)) return false;
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  const host = url.hostname.replace(/^www\./, "");
  if (!host.includes(".") || PLACEHOLDER_HOSTS.has(host)) return false;
  return true;
}

export interface ResolvedLink extends ProfileLink {
  isDraft: boolean;
}

/**
 * Professional links ready to render. Hides drafts in production, invalid or
 * placeholder URLs, empty labels and duplicates.
 */
export function resolveProfessionalLinks(
  links: readonly Field<ProfileLink>[] = profile.links,
): ResolvedLink[] {
  const seen = new Set<string>();
  const result: ResolvedLink[] = [];
  for (const field of links) {
    const resolved = resolveField(field);
    if (!resolved.visible) continue;
    const link = resolved.value;
    const key = link.href.replace(/\/+$/, "").toLowerCase();
    if (!link.label.trim() || !isValidDestination(link.href) || seen.has(key)) continue;
    seen.add(key);
    result.push({ ...link, isDraft: resolved.isDraft });
  }
  return result;
}

/** Valid mailto: href for a configured email, or undefined. */
export function toMailto(email: string | undefined): string | undefined {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return undefined;
  return `mailto:${email}`;
}
