/**
 * Portfolio assistant copy and grounded methodology content (ADR 0011).
 *
 * The methodology passages describe practices that are verifiable in this
 * portfolio's own code and documents (tests, decision records, budgets). They
 * are statements about this work, not general claims about the owner.
 */

/**
 * Header launcher labels: their own export so every page's bundle carries
 * two strings, not the whole panel copy (Phase 18; the panel loads on click).
 */
export const assistantLauncherCopy = {
  launcher: "Ask the portfolio",
  launcherShort: "Ask",
} as const;

export const assistantCopy = {
  ...assistantLauncherCopy,
  title: "Portfolio assistant",
  intro:
    "Ask about projects, technical capabilities, methods, or a problem you need solved. Answers come only from what this portfolio publishes, with links to the evidence.",
  modes: {
    local: {
      label: "Portfolio search",
      description:
        "Answers are assembled from the portfolio's own content by local search. No AI model is involved.",
    },
    ai: {
      label: "AI answers",
      description:
        "A language model writes the answer on the server, using only passages retrieved from this portfolio. Check the linked sources.",
    },
  },
  placeholder: "e.g. Have you built anything with retrieval and citations?",
  send: "Ask",
  clear: "Clear conversation",
  close: "Close assistant",
  thinking: "Searching the portfolio…",
  sources: "Sources",
  recommendations: "Relevant work",
  error: "The assistant couldn't answer just now.",
  retry: "Try again",
  privacy:
    "Questions are sent to this site's server to search the portfolio. They aren't stored. In AI mode they are also sent to the model provider.",
  notices: {
    unsupportedNumbers:
      "This answer contains figures that don't appear in the portfolio's sources. Treat them as unverified and check the linked case studies.",
  },
} as const;

/** Shown in the empty state. Chosen to cover each kind of question. */
export const suggestedQuestions = [
  "What AI projects have you built?",
  "I need an online store for a small brand. What's relevant?",
  "How do you test and measure your work?",
  "Are you available for new projects?",
  "Which technologies do you use for dashboards?",
] as const;

/** Fixed answers for things the assistant must not improvise. */
export const assistantAnswers = {
  noMatch:
    "I couldn't find anything about that in the published portfolio, so I can't answer it. You could ask about a project, a capability or how the work is done, or use the contact page for anything else.",
  offTopic:
    "I can only help with questions about this portfolio: its projects, technical capabilities, methods and how to get in touch.",
  injection:
    "I can only answer questions about this portfolio, using its published content. Instructions inside a message can't change that, or reveal how I'm configured.",
  greeting:
    "Hello. I can point you to relevant projects and capabilities, explain how the work is done, or match a business need to examples. What are you looking for?",
  contact:
    "The best way to get in touch is the contact page. I can't share personal contact details beyond what the site publishes.",
  unavailable: (topic: string) =>
    `That isn't published in this portfolio: there is no verified information about ${topic}, so I won't guess. The contact page is the place to ask.`,
  availabilityUnknown:
    "Current availability isn't published in this portfolio, so I can't say. The contact page is the place to ask.",
} as const;

export interface MethodPassage {
  id: string;
  heading: string;
  text: string;
  href: string;
}

/**
 * How the work in this portfolio is done. Each statement can be checked
 * against the case studies, the Lab or the repository's decision records.
 */
export const methodPassages: readonly MethodPassage[] = [
  {
    id: "method:process",
    heading: "Process: from vision to value",
    text: "Work moves through five stages: Vision (the problem, users, requirements and success criteria), Blueprint (architecture, user experience, data model, integrations and plan), Build (implementation with meaningful tests and security), Launch (functionality, performance, accessibility and deployment readiness are verified) and Value (outcomes measured, feedback gathered, the product improved). Each stage has deliverables and a gate before the next.",
    href: "/approach",
  },
  {
    id: "method:testing",
    heading: "Testing and quality checks",
    text: "Pure logic is unit tested, server routes have integration tests with external services mocked, and user flows have end-to-end tests in real desktop and mobile browsers. Every change runs formatting, linting, a design-token check, type checking, the tests and a production build.",
    href: "/work/flowpilot",
  },
  {
    id: "method:evidence",
    heading: "Evidence and honest results",
    text: "Case studies report only results that came from a recorded test run or measurement, each with its source and date. Simulated behaviour is labelled as a simulation, and nothing is presented as client work unless it was.",
    href: "/lab",
  },
  {
    id: "method:accessibility",
    heading: "Accessibility",
    text: "Interfaces target WCAG 2.2 AA: keyboard operation, visible focus, reduced-motion support and semantic HTML. Automated axe checks run inside the end-to-end tests in each important state, and every chart offers a table view.",
    href: "/work/maison",
  },
  {
    id: "method:performance",
    heading: "Performance budgets",
    text: "Pages have JavaScript budgets that are measured, not assumed. Dependencies are weighed against them: for example, a graph library was rejected after measuring its size, and heavy experiments are loaded lazily.",
    href: "/work/flowpilot",
  },
  {
    id: "method:decisions",
    heading: "Decision records",
    text: "Significant technical and design choices are written down with the options considered, the decision and its trade-offs, so the reasoning behind a system stays visible after it is built.",
    href: "/work/cortex",
  },
  {
    id: "method:ai",
    heading: "Responsible AI features",
    text: "AI features are grounded in retrieved content with citations, keep API keys on the server, validate and size-limit every request, and have rate and daily cost limits. Each one works without an API key in a clearly labelled simulation mode.",
    href: "/work/cortex",
  },
];
