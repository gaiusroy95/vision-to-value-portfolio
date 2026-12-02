/**
 * Routes & navigation (SITE_ARCHITECTURE.md §1, ADR 0003).
 *
 * Every route has a publication status:
 * - `live`    — complete and meets QUALITY_STANDARDS. In nav and sitemap.
 * - `preview` — an honest "in preparation" page exists. In nav, NOT in the
 *               sitemap, and `noindex`.
 * - `planned` — no page yet. Never linked anywhere.
 */
export const routes = {
  home: "/",
  work: "/work",
  expertise: "/expertise",
  lab: "/lab",
  about: "/about",
  contact: "/contact",
  approach: "/approach",
  colophon: "/colophon",
  notes: "/notes",
  privacy: "/privacy",
} as const;

export type RoutePath = (typeof routes)[keyof typeof routes];
export type RouteStatus = "live" | "preview" | "planned";

export interface NavItem {
  label: string;
  href: RoutePath;
  status: RouteStatus;
  /** Short line used in the mobile menu and footer index. */
  description?: string;
}

/** Primary navigation, in order (ADR 0003). */
export const primaryNav: readonly NavItem[] = [
  { label: "Home", href: routes.home, status: "preview", description: "From vision to value" },
  { label: "Work", href: routes.work, status: "preview", description: "Selected case studies" },
  {
    label: "Expertise",
    href: routes.expertise,
    status: "preview",
    description: "What I build",
  },
  { label: "Lab", href: routes.lab, status: "preview", description: "Working experiments" },
  { label: "About", href: routes.about, status: "preview", description: "How I work" },
  {
    label: "Contact",
    href: routes.contact,
    status: "preview",
    description: "Start a project",
  },
];

/** Secondary pages: footer only, once they exist. */
export const secondaryNav: readonly NavItem[] = [
  { label: "Approach", href: routes.approach, status: "planned" },
  { label: "Colophon", href: routes.colophon, status: "planned" },
  { label: "Notes", href: routes.notes, status: "planned" },
  { label: "Privacy", href: routes.privacy, status: "planned" },
];

/** Items that may be linked: live or preview. */
export const linkable = (items: readonly NavItem[]) =>
  items.filter((item) => item.status !== "planned");

/** Routes that belong in the sitemap: live only. */
export const liveRoutes: RoutePath[] = [...primaryNav, ...secondaryNav]
  .filter((item) => item.status === "live")
  .map((item) => item.href);

/** Active-state matching: exact for Home, prefix for sections (e.g. /work/slug). */
export function isActivePath(pathname: string, href: RoutePath): boolean {
  if (href === routes.home) return pathname === routes.home;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getRouteStatus(href: RoutePath): RouteStatus {
  return [...primaryNav, ...secondaryNav].find((item) => item.href === href)?.status ?? "planned";
}
