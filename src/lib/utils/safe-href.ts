/**
 * True only for same-site paths such as "/work/cortex" or "/lab#pulse".
 * Rejects absolute and protocol-relative URLs ("https://…", "//evil.example"),
 * backslash tricks ("/\evil.example"), script URLs and control characters.
 * Used wherever a link target arrives from storage or the network (Phase 19).
 */
export function isInternalPath(href: unknown): href is string {
  if (typeof href !== "string" || href.length === 0 || href.length > 512) return false;
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  // Backslashes and control characters are normalised by browsers into
  // surprising URLs; a genuine site path never contains them.
  for (let i = 0; i < href.length; i++) {
    const code = href.charCodeAt(i);
    if (code < 0x20 || code === 0x7f || code === 0x5c) return false;
  }
  try {
    const base = "https://site.invalid";
    return new URL(href, base).origin === base;
  } catch {
    return false;
  }
}

/** Keeps only items whose link fields are internal paths. */
export function withInternalLinks<T extends { href: unknown; labHref?: unknown }>(
  items: unknown,
): T[] {
  if (!Array.isArray(items)) return [];
  return items.filter(
    (item): item is T =>
      !!item &&
      typeof item === "object" &&
      isInternalPath((item as T).href) &&
      ((item as T).labHref === undefined || isInternalPath((item as T).labHref)),
  );
}
