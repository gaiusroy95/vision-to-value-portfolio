import { type ProjectCategory, type ProjectKind, type ProjectStatus } from "@/types/content";

/** Work section labels and copy (ADR 0006). Edit here, not in components. */

export const categories: readonly { id: ProjectCategory; label: string; description: string }[] = [
  { id: "ai", label: "AI", description: "Agents, retrieval and intelligent features." },
  {
    id: "automation",
    label: "Automation",
    description: "Workflows and integrations between systems.",
  },
  { id: "saas", label: "SaaS", description: "Multi-user products and platforms." },
  { id: "ecommerce", label: "E-commerce", description: "Storefronts and commerce systems." },
  { id: "mobile", label: "Mobile", description: "Applications for phones and tablets." },
  {
    id: "infrastructure",
    label: "Infrastructure",
    description: "Architecture, data, cloud and DevOps.",
  },
  {
    id: "interactive",
    label: "Interactive Experiences",
    description: "Expressive, interactive web experiences.",
  },
];

export const categoryLabel = (id: ProjectCategory) =>
  categories.find((category) => category.id === id)?.label ?? id;

export const kindLabels: Record<ProjectKind, string> = {
  demonstration: "Personal demonstration",
  commercial: "Commercial project",
  "open-source": "Open-source contribution",
};

export const statusLabels: Record<ProjectStatus, string> = {
  planned: "Planned",
  "in-progress": "Work in progress",
  completed: "Completed",
};

export const workCopy = {
  home: {
    eyebrow: "Selected work",
    title: "Ideas, resolved.",
    lede: "Case studies from the first question to the running system.",
    all: "All work",
  },
  page: {
    index: "01",
    eyebrow: "Work",
    title: "Ideas, resolved.",
    lede: "Selected projects, from the first question to the running system. Every case study states what kind of work it is and exactly what I contributed.",
    filterLabel: "Filter by category",
    all: "All",
    empty:
      "No completed projects are published here yet. Case studies appear only once the work is finished and every detail is verified.",
    emptyCategory: "No completed projects in this category yet.",
    inDevelopment: "In development",
    inDevelopmentTitle: "Still being built.",
    inDevelopmentLede:
      "Unfinished work, shown for transparency. Nothing here is presented as complete.",
    readCase: "Read the case study",
    previewNote: "Design plate · screenshots follow",
  },
  caseStudy: {
    back: "All work",
    stages: {
      F0: "Context",
      F1: "Approach",
      F2: "Build",
      F3: "Value",
    },
    labels: {
      type: "Type",
      status: "Status",
      year: "Year",
      role: "Role",
      team: "Team",
      categories: "Categories",
      stack: "Stack",
      links: "Links",
      problem: "The problem",
      users: "Who it's for",
      solution: "Solution overview",
      architecture: "Technical architecture",
      decisions: "Engineering decisions",
      tradeOff: "Trade-off",
      contribution: "My contribution",
      features: "Key features",
      challenges: "Challenges and solutions",
      challenge: "Challenge",
      solutionLabel: "Solution",
      media: "Screenshots and demonstrations",
      results: "Measured results",
      noResults: "No measured results are published for this project yet.",
      lessons: "Lessons learned",
      limitations: "Known limitations",
      specification: "Technical specification",
      lab: "Open the interactive demo",
      related: "Related projects",
      next: "Next project",
      previous: "Previous project",
      repo: "Source code on GitHub",
      live: "Live site",
      demo: "Demo video",
      source: "Source",
      wip: "Details may change, and no results are claimed until the work is complete.",
      planned: "A concept: nothing has been built yet.",
      cta: "Discuss a similar project",
    },
  },
} as const;
