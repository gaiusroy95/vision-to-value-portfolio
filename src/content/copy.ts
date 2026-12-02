import { routes, type RoutePath } from "@/config/navigation";
import { type Availability } from "@/types/content";

/**
 * Shared interface copy (CONTENT_STRATEGY.md §2 voice rules apply).
 * Page-specific copy lives with each page's content module.
 */

export const availabilityCopy: Record<
  Availability,
  { label: string; tone: "live" | "warning" | "neutral" }
> = {
  open: { label: "Available for new projects", tone: "live" },
  limited: { label: "Limited availability", tone: "warning" },
  unavailable: { label: "Not taking new projects", tone: "neutral" },
};

export const footerCopy = {
  eyebrow: "Next step",
  statement: "Have an idea that's still in low resolution?",
  resolution: "Let's resolve it.",
  cta: "Start a project",
  emailLabel: "Or write directly",
  indexHeading: "Index",
  elsewhereHeading: "Elsewhere",
  backToTop: "Back to top",
} as const;

export const navCopy = {
  primaryLabel: "Primary",
  footerLabel: "Footer",
  menuOpen: "Menu",
  menuClose: "Close",
  menuDialogLabel: "Site menu",
  homeLabel: "From Vision to Value, home",
} as const;

/** Intro copy for pages that are still in preparation (DRAFT copy, CONTENT_STRATEGY §4). */
export const previewPageCopy: Partial<
  Record<RoutePath, { index: string; eyebrow: string; title: string; lede: string }>
> = {
  [routes.work]: {
    index: "01",
    eyebrow: "Work",
    title: "Ideas, resolved.",
    lede: "Selected projects, from the first question to the running system. Case studies are being prepared and will only include verified work.",
  },
  [routes.expertise]: {
    index: "02",
    eyebrow: "Expertise",
    title: "What I build.",
    lede: "Three areas, one goal: products that keep working after launch.",
  },
  [routes.lab]: {
    index: "03",
    eyebrow: "Lab",
    title: "Working proof.",
    lede: "Small products built to show how I think and build. The first experiments are in development.",
  },
  [routes.about]: {
    index: "04",
    eyebrow: "About",
    title: "How I work.",
    lede: "Working principles, background and the way projects run, published once every detail is verified.",
  },
  [routes.contact]: {
    index: "05",
    eyebrow: "Contact",
    title: "Have something in low resolution?",
    lede: "Tell me what you're trying to build. The project enquiry form is being built.",
  },
};
