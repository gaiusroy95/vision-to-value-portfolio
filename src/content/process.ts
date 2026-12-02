import { routes } from "@/config/navigation";
import { type Stage } from "@/types/content";

/**
 * The Vision-to-Value engineering methodology (ADR 0012).
 *
 * Five stages mapped onto the brand's four-level Fidelity Scale. Every
 * example points to a published, verified project and restates facts from
 * its record or decision record; a unit test checks the links. No ROI, no
 * durations, no promised outcomes.
 */

export type ProcessStageId = "vision" | "blueprint" | "build" | "launch" | "value";

export interface ProcessExample {
  /** Project slug (src/content/projects.ts), verified and completed. */
  project: string;
  title: string;
  text: string;
  /** Link to the case-study section that shows it. */
  href: string;
}

export interface ProcessStage {
  id: ProcessStageId;
  index: string;
  name: string;
  /** Fidelity Scale level used for the glyph. */
  fidelity: Stage;
  /** One line for the homepage and the stage tabs. */
  summary: string;
  /** What happens in this stage. */
  activities: string[];
  /** What you receive at the end of it. */
  deliverables: string[];
  /** Questions this stage answers. */
  decisions: string[];
  /** What must be true before moving on. */
  gate: string;
  /** Where to see it in a case study. */
  caseStudySection: string;
  examples: ProcessExample[];
}

const work = (slug: string, section: "context" | "approach" | "build" | "value") =>
  `${routes.work}/${slug}#${section}`;

export const processStages: readonly ProcessStage[] = [
  {
    id: "vision",
    index: "01",
    name: "Vision",
    fidelity: "F0",
    summary:
      "Understand the business problem, the users, the requirements and constraints, and what success will mean.",
    activities: [
      "Clarify the business problem and who has it.",
      "Map the users and the tasks they need to get done.",
      "Capture requirements and constraints: existing systems, budget, compliance, deadlines.",
      "Agree success criteria that can actually be checked later.",
    ],
    deliverables: [
      "A written problem statement",
      "Users and stakeholders",
      "Requirements and constraints",
      "Agreed success criteria",
    ],
    decisions: [
      "Which problem is worth solving first?",
      "Who are the primary users?",
      "What has to be true for this to count as a success?",
      "What is deliberately out of scope?",
    ],
    gate: "Moves on when the problem, the users and the success criteria are written down and agreed.",
    caseStudySection: "Context",
    examples: [
      {
        project: "cortex",
        title: "Cortex: traceability as the requirement",
        text: "The problem was framed as trust, not search: a knowledge assistant is only useful if every claim points to a passage someone can check. That requirement shaped everything after it.",
        href: work("cortex", "context"),
      },
      {
        project: "maison",
        title: "Maison: exact underneath",
        text: "The storefront's success criteria were written as rules: variants with their own prices and stock, a cart that never sells what isn't there, totals that add up to the cent.",
        href: work("maison", "context"),
      },
    ],
  },
  {
    id: "blueprint",
    index: "02",
    name: "Blueprint",
    fidelity: "F1",
    summary:
      "Design the architecture, the user experience, the data model, the integrations and the plan to build them.",
    activities: [
      "Choose an architecture and weigh the options against the constraints.",
      "Design the key user flows and the interface.",
      "Model the data and define the integration contracts.",
      "Plan the build in small, verifiable steps, with the risks named.",
    ],
    deliverables: [
      "Architecture overview and decision records",
      "User flows and interface design",
      "Data model and integration contracts",
      "Implementation plan and risk list",
    ],
    decisions: [
      "Build or reuse each component?",
      "Which trade-offs are acceptable: cost, speed, complexity?",
      "What is the smallest release that delivers value?",
    ],
    gate: "Moves on when the architecture and plan answer every requirement from Vision, and the trade-offs are recorded.",
    caseStudySection: "Approach",
    examples: [
      {
        project: "flowpilot",
        title: "FlowPilot: measure before choosing",
        text: "A graph library was measured at 86.8 KB of compressed JavaScript, more than the page's budget allowed, so the editor was built on a purpose-built SVG canvas, with the execution engine kept separate from it.",
        href: work("flowpilot", "approach"),
      },
      {
        project: "cortex",
        title: "Cortex: the trust boundary is designed in",
        text: "The browser sends only document ids; the server retrieves the text itself, so a client can't smuggle its own sources or instructions into the model's context.",
        href: work("cortex", "approach"),
      },
    ],
  },
  {
    id: "build",
    index: "03",
    name: "Build",
    fidelity: "F2",
    summary:
      "Develop the product for maintainability, quality and security, with tests that check what matters.",
    activities: [
      "Build in small increments that each leave the product working.",
      "Keep business logic in plain, framework-free modules that can be tested directly.",
      "Validate every input and keep secrets on the server.",
      "Review accessibility and performance continuously, not at the end.",
    ],
    deliverables: [
      "Working software in version control",
      "Unit, integration and end-to-end tests",
      "Security controls: validation, size and rate limits, secret handling",
      "Documentation for whoever maintains it next",
    ],
    decisions: [
      "Where does each rule live, and how is it tested?",
      "What can fail, and what should happen when it does?",
      "Is this simpler than it needs to be, or more complex?",
    ],
    gate: "Moves on when the planned scope works, its tests pass, and the code is ready for someone else to maintain.",
    caseStudySection: "Build",
    examples: [
      {
        project: "flowpilot",
        title: "FlowPilot: an engine tested without a browser",
        text: "Step executors are pure functions of configuration and data, so every demonstration scenario runs in unit tests and ends in its expected state, identically on every run.",
        href: work("flowpilot", "value"),
      },
      {
        project: "orbit",
        title: "Orbit: testing that the demo is useful",
        text: "Beyond checking the figures reconcile, a test fails if the sample data stops showing activity in enough months, so the dashboard always has something meaningful to show.",
        href: work("orbit", "build"),
      },
    ],
  },
  {
    id: "launch",
    index: "04",
    name: "Launch",
    fidelity: "F2",
    summary:
      "Validate functionality, performance and accessibility, and make sure the product is ready to deploy.",
    activities: [
      "Run the user flows end to end in real desktop and mobile browsers.",
      "Measure performance against agreed budgets.",
      "Check accessibility with automated scans and by keyboard.",
      "Prepare deployment: configuration, monitoring and a way back.",
    ],
    deliverables: [
      "Passing quality checks across the whole product",
      "Performance and accessibility results, each with its source",
      "Deployment checklist and configuration",
      "Notes for operating it: limits, monitoring, rollback",
    ],
    decisions: [
      "Is it ready to release, by the criteria agreed in Vision?",
      "What will be watched after launch?",
      "How is a bad release rolled back?",
    ],
    gate: "Moves on when every check passes on a production build, and the results are recorded.",
    caseStudySection: "Build and Value",
    examples: [
      {
        project: "maison",
        title: "Maison: found by automated checks, fixed before release",
        text: "An accessibility scan in the end-to-end tests found a store link smaller than the 24-pixel minimum target on phones; it was enlarged before the demonstration was published.",
        href: work("maison", "build"),
      },
      {
        project: "pulse",
        title: "Pulse: within budget, measured",
        text: "The page's first-load JavaScript was measured at 153 KB against a 180 KB budget, and a check for sideways scrolling now runs on every Lab page after one slipped through on phones.",
        href: work("pulse", "value"),
      },
    ],
  },
  {
    id: "value",
    index: "05",
    name: "Value",
    fidelity: "F3",
    summary:
      "Measure the outcome, gather feedback, improve the product and support it as it evolves.",
    activities: [
      "Measure results against the success criteria set in Vision.",
      "Gather feedback from the people using it.",
      "Prioritise improvements, and say plainly what it doesn't do.",
      "Support maintenance and the product's next stage.",
    ],
    deliverables: [
      "Measured results, each with its source",
      "A prioritised list of improvements",
      "Known limitations, written down",
      "A plan for maintenance and evolution",
    ],
    decisions: [
      "Did it meet the success criteria?",
      "What should be improved next, and what should stop?",
    ],
    gate: "Never really closes: results feed the next Vision.",
    caseStudySection: "Value",
    examples: [
      {
        project: "cortex",
        title: "Cortex: an honest evaluation",
        text: "Retrieval was scored on a held-out set of questions written after tuning and never used to adjust the engine; the in-sample score is reported separately and labelled as such.",
        href: work("cortex", "value"),
      },
      {
        project: "finora",
        title: "Finora: limitations stated plainly",
        text: "Like every case study here, it ends with what the product does not do: synthetic data only, budgets that reset on reload, fixed categories.",
        href: work("finora", "value"),
      },
    ],
  },
];

export const processCopy = {
  home: {
    eyebrow: "How I work",
    title: "From vision to value, in five stages.",
    lede: "Every project moves through the same stages, each with clear deliverables and a check before the next. Select a stage to see the work resolve.",
    cta: "See the full approach",
  },
  page: {
    eyebrow: "Approach",
    idea: "From vision.",
    outcome: "To value.",
    lede: "Five stages, each with deliverables you can see and a gate you can check. The examples come from the demonstration projects in this portfolio; they show how the work is done, not results promised for yours.",
    stagesTitle: "The five stages",
    challengesTitle: "Start from your challenge",
    challengesLede:
      "Choose a problem that sounds like yours to see the relevant capability, how it's usually approached, and examples from the portfolio.",
    principlesTitle: "Working principles",
    principlesLede:
      "Practices you can verify in the case studies, the Lab and this site's own code.",
  },
  explorer: {
    tabsLabel: "Engineering stages",
    activities: "What happens",
    deliverables: "What you receive",
    decisions: "Decisions made here",
    gate: "Before moving on",
    examples: "In practice",
    examplesNote: "From the portfolio's demonstration projects.",
    caseStudy: "In the case studies:",
  },
  challenges: {
    label: "Business challenges",
    capability: "Relevant capability",
    approaches: "How it's usually approached",
    deliverables: "What you'd receive",
    examples: "Examples from the portfolio",
    noExamples: "There's no published example for this challenge yet.",
    caveat:
      "These are demonstration projects. They show the engineering approach; what fits your situation depends on your context and is best discussed directly.",
    cta: "Discuss this challenge",
  },
  visual: {
    label: (stage: string) => `Visualisation of the ${stage} stage`,
    descriptions: {
      vision: "Loose, scattered points: the problem is still taking shape.",
      blueprint: "The points snap to a grid and connect: structure appears.",
      build: "The points become outlined modules arranged in rows.",
      launch: "The modules fill in and line up on a checked baseline.",
      value: "Everything resolves into a compact form ending in a single solid value square.",
    } satisfies Record<ProcessStageId, string>,
  },
} as const;

export const getStage = (id: ProcessStageId) => processStages.find((s) => s.id === id)!;
