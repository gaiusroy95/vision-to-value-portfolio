/**
 * Routes & navigation (SITE_ARCHITECTURE.md §1).
 *
 * `ready` flips to true only when the page exists and meets
 * QUALITY_STANDARDS — navigation never links to unbuilt pages.
 */
export const routes = {
  home: "/",
  work: "/work",
  lab: "/lab",
  capabilities: "/capabilities",
  approach: "/approach",
  about: "/about",
  contact: "/contact",
  colophon: "/colophon",
  notes: "/notes",
  privacy: "/privacy",
} as const;

export type RoutePath = (typeof routes)[keyof typeof routes];

export interface NavItem {
  label: string;
  href: RoutePath;
  ready: boolean;
}

/** Primary navigation — max 5 items + the Contact CTA. */
export const primaryNav: readonly NavItem[] = [
  { label: "Work", href: routes.work, ready: false },
  { label: "Lab", href: routes.lab, ready: false },
  { label: "Capabilities", href: routes.capabilities, ready: false },
  { label: "Approach", href: routes.approach, ready: false },
  { label: "About", href: routes.about, ready: false },
];

export const primaryCta: NavItem = { label: "Start a project", href: routes.contact, ready: false };

export const footerNav: readonly NavItem[] = [
  ...primaryNav,
  { label: "Contact", href: routes.contact, ready: false },
  { label: "Colophon", href: routes.colophon, ready: false },
  { label: "Privacy", href: routes.privacy, ready: false },
];

export const onlyReady = (items: readonly NavItem[]) => items.filter((item) => item.ready);

/** Every routable page that is live — feeds the sitemap. */
export const liveRoutes: RoutePath[] = [
  routes.home,
  ...onlyReady(footerNav).map((item) => item.href),
];
