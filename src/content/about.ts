import { routes } from "@/config/navigation";

/**
 * About page and homepage introduction copy (Phase 14). Everything here is
 * either owner-provided (identity, philosophy) or a description of practices
 * that can be checked in this portfolio. Personal facts live in profile.ts.
 */
export const aboutCopy = {
  eyebrow: "About",
  home: {
    eyebrow: "About",
    /** Used when no verified short bio exists. Every clause is checkable. */
    fallbackIntro: (identity: string, projectCount: number) =>
      `I'm a ${identity}. This site is the evidence: ${projectCount} working demonstrations, each documented from the first question to the measured result.`,
    more: "More about me",
    work: "See the work",
  },
  philosophy: {
    title: "Engineering philosophy",
    inPractice:
      "In practice, that means the problem is written down before the code, decisions are recorded with their trade-offs, quality is tested rather than assumed, and results are reported only when they were measured.",
    link: { label: "How the work is done", href: routes.approach },
  },
  strengths: {
    title: "Technical strengths",
    lede: "Shown, not listed: each strength links to working software that demonstrates it.",
    technologies: "Technologies used in the published projects",
    caseStudy: "Case study",
    demo: "Try it",
  },
  approach: {
    title: "How I approach problems",
    lede: "Five stages, each with deliverables and a check before the next.",
    link: "The full approach",
  },
  experience: {
    title: "Experience",
    education: "Education",
    present: "Present",
    kinds: {
      employment: "Employed",
      freelance: "Freelance",
      contract: "Contract",
      founder: "Founder",
      internship: "Internship",
      volunteer: "Volunteer",
    },
    devEmpty:
      "No experience entries yet. Add verified entries to `experience` in src/content/profile.ts; this section stays hidden in production until then.",
  },
  principles: {
    title: "Working principles",
    lede: "Practices you can check in the case studies, the Lab and this site's code.",
  },
  collaboration: { title: "Communication and collaboration" },
  direction: { title: "What I'm looking for next" },
  availability: {
    title: "Availability",
    responseTime: "Usual response time",
    engagement: "Ways of working together",
  },
  contact: {
    title: "Let's talk about your idea.",
    cta: "Get in touch",
    resume: "Download résumé",
  },
} as const;
