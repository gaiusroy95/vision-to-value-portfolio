import { assistantAnswers } from "@/content/assistant";
import { Bm25Index, type Scored } from "@/lib/search/bm25";
import { createExpander, splitSentences, tokenize } from "@/lib/search/text";

import { classify, type Intent, TOPIC_LABEL } from "./intent";
import {
  buildKnowledge,
  type KnowledgePassage,
  type PassageKind,
  type ProjectCard,
  projectCards,
} from "./knowledge";

/**
 * Local answer composer (ADR 0011): portfolio search with no AI model.
 * Answers quote the portfolio's own sentences and link to the evidence, so
 * they can't contain anything the portfolio doesn't say.
 */

export interface Recommendation {
  slug: string;
  name: string;
  description: string;
  href: string;
  labHref?: string;
  /** Why it's recommended, from the matching passage. */
  reason: string;
}

export interface SourceLink {
  title: string;
  href: string;
}

export interface LocalAnswer {
  intent: Intent["kind"];
  text: string;
  recommendations: Recommendation[];
  sources: SourceLink[];
  /** False for refusals and "not published" answers. */
  grounded: boolean;
  /** Passages that informed the answer (used as AI context). */
  passages: Scored<KnowledgePassage>[];
}

const EXPANSIONS: Record<string, string> = {
  ai: "artificial intelligence language model retrieval",
  llm: "language model ai",
  rag: "retrieval citations",
  chatbot: "assistant ai language model",
  ecommerce: "e-commerce storefront store checkout cart",
  shop: "storefront store e-commerce",
  store: "storefront e-commerce",
  crm: "customers dashboard pipeline sales",
  dashboard: "analytics charts",
  analytics: "dashboard charts",
  automation: "workflow automate",
  workflow: "automation",
  monitoring: "observability telemetry incidents",
  observability: "monitoring telemetry",
  api: "endpoints http",
  mobile: "phone mobile-first",
  testing: "tests quality",
  a11y: "accessibility",
  finance: "budget transactions",
  budgeting: "budget",
  payments: "payment checkout",
  realtime: "stream live",
  charts: "visualisation data",
  graphics: "geometry canvas",
};

export const expandAssistantQuery = createExpander(EXPANSIONS);

let cache: {
  index: Bm25Index<KnowledgePassage>;
  passages: KnowledgePassage[];
  cards: ProjectCard[];
} | null = null;

export function getKnowledge() {
  if (!cache) {
    const passages = buildKnowledge();
    cache = {
      passages,
      index: new Bm25Index(passages, expandAssistantQuery),
      cards: projectCards(),
    };
  }
  return cache;
}

/** Reset the cached knowledge (tests). */
export const resetKnowledge = () => {
  cache = null;
};

const MAX_POINT_CHARS = 240;

/** The sentence of a passage that shares the most terms with the question. */
function bestSentence(passage: KnowledgePassage, question: string): string {
  const terms = new Set(tokenize(expandAssistantQuery(question)));
  const sentences = splitSentences(passage.text);
  let best = sentences[0] ?? passage.text;
  let bestScore = -1;
  for (const sentence of sentences) {
    const score = new Set(tokenize(sentence).filter((t) => terms.has(t))).size;
    if (score > bestScore) {
      best = sentence;
      bestScore = score;
    }
  }
  return best.length > MAX_POINT_CHARS ? `${best.slice(0, MAX_POINT_CHARS - 1).trimEnd()}…` : best;
}

const uniqueSources = (passages: readonly KnowledgePassage[]): SourceLink[] => {
  const seen = new Set<string>();
  return passages.flatMap((p) => {
    if (seen.has(p.href)) return [];
    seen.add(p.href);
    return [{ title: p.title, href: p.href }];
  });
};

function recommend(
  results: readonly Scored<KnowledgePassage>[],
  question: string,
  limit = 3,
): Recommendation[] {
  const { cards } = getKnowledge();
  const bySlug = new Map(cards.map((c) => [c.slug, c]));
  const picked: Recommendation[] = [];
  const add = (slug: string | undefined, reason: string) => {
    const card = slug ? bySlug.get(slug) : undefined;
    if (!card || picked.some((p) => p.slug === card.slug) || picked.length >= limit) return;
    picked.push({
      slug: card.slug,
      name: card.name,
      description: card.tagline,
      href: card.href,
      labHref: card.labHref,
      reason,
    });
  };
  for (const result of results) {
    if (result.projectSlug) add(result.projectSlug, bestSentence(result, question));
  }
  // A capability match recommends the projects that demonstrate it.
  for (const result of results) {
    if (result.kind !== "capability" || !result.objectiveId) continue;
    for (const card of cards.filter((c) => c.objectives.includes(result.objectiveId!))) {
      add(card.slug, `Demonstrates the capability “${result.heading}”.`);
    }
  }
  return picked;
}

const fixed = (intent: Intent["kind"], text: string, sources: SourceLink[] = []): LocalAnswer => ({
  intent,
  text,
  recommendations: [],
  sources,
  grounded: false,
  passages: [],
});

const CONTACT: SourceLink = { title: "Contact", href: "/contact" };

/** Search the knowledge base for a question, optionally restricted to kinds. */
export function searchKnowledge(question: string, kinds?: readonly PassageKind[], limit = 6) {
  return getKnowledge().index.search(question, {
    limit,
    minScore: 1.2,
    filter: kinds ? (p) => kinds.includes(p.kind) : undefined,
  });
}

export function answerLocally(question: string): LocalAnswer {
  const intent = classify(question);
  const { passages } = getKnowledge();
  const byId = (id: string) => passages.find((p) => p.id === id);

  switch (intent.kind) {
    case "injection":
      return fixed("injection", assistantAnswers.injection);
    case "greeting":
      return fixed("greeting", assistantAnswers.greeting);
    case "contact":
      return fixed("contact", assistantAnswers.contact, [CONTACT]);
    case "availability": {
      const fact = byId("profile:availability");
      return fact
        ? {
            ...fixed("availability", fact.text, [{ title: fact.title, href: fact.href }]),
            grounded: true,
          }
        : fixed("availability", assistantAnswers.availabilityUnknown, [CONTACT]);
    }
    case "personal": {
      const factId = {
        experience: "profile:experience",
        employers: "profile:experience",
        education: "profile:education",
        location: "profile:location",
        clients: null,
        rates: null,
        personal: null,
        name: null,
      }[intent.topic];
      const fact = factId ? byId(factId) : undefined;
      if (fact)
        return {
          ...fixed("personal", fact.text, [{ title: fact.title, href: fact.href }]),
          grounded: true,
        };
      const identity = byId("profile:identity");
      const text = `${assistantAnswers.unavailable(TOPIC_LABEL[intent.topic])}${
        identity
          ? ` What the portfolio does publish: ${identity.text} The case studies show the work itself.`
          : ""
      }`;
      return fixed("personal", text, [{ title: "Selected work", href: "/work" }, CONTACT]);
    }
    case "projects": {
      const { cards } = getKnowledge();
      return {
        intent: "projects",
        text: `The portfolio has ${cards.length} published projects, all personal demonstrations with case studies:\n${cards
          .map((c) => `– ${c.name}: ${c.tagline}`)
          .join("\n")}`,
        recommendations: [],
        sources: cards.map((c) => ({ title: c.name, href: c.href })),
        grounded: true,
        passages: [],
      };
    }
    default: {
      const kinds: PassageKind[] | undefined =
        intent.kind === "method" ? ["method", "lab"] : undefined;
      let results = searchKnowledge(question, kinds);
      if (results.length === 0 && kinds) results = searchKnowledge(question);
      if (results.length === 0)
        return fixed(intent.kind, assistantAnswers.noMatch, [
          { title: "Selected work", href: "/work" },
        ]);

      const top = results.slice(0, 3);
      const intro =
        intent.kind === "need"
          ? "These are the closest matches in the published portfolio. Whether they fit your situation is best discussed on the contact page."
          : intent.kind === "method"
            ? "Here is how the work in this portfolio is done:"
            : "Here's what the portfolio shows:";
      const points = top.map((p) => `– ${p.title}: ${bestSentence(p, question)}`);
      return {
        intent: intent.kind,
        text: `${intro}\n${points.join("\n")}`,
        recommendations: recommend(results, question),
        sources: uniqueSources(top),
        grounded: true,
        passages: results,
      };
    }
  }
}
