import { type RetrievedPassage } from "@/features/cortex/engine/retrieve";
import { splitSentences, tokenize } from "@/features/cortex/engine/text";

/** A numbered source as shown to the reader and (in live mode) to the model. */
export interface Source {
  /** 1-based citation number, as written in the answer: [1], [2]… */
  n: number;
  passageId: string;
  documentTitle: string;
  heading: string;
  /** The exact retrieved passage text. Citations always point here. */
  text: string;
  score: number;
  matchedTerms: string[];
}

export const NO_ANSWER =
  "I couldn't find this in the selected documents. Try selecting more documents or rephrasing the question.";

export const toSources = (passages: readonly RetrievedPassage[]): Source[] =>
  passages.map((passage, i) => ({
    n: i + 1,
    passageId: passage.id,
    documentTitle: passage.documentTitle,
    heading: passage.heading,
    text: passage.text,
    score: Math.round(passage.score * 100) / 100,
    matchedTerms: passage.matchedTerms,
  }));

/**
 * SIMULATION: compose an answer without a language model.
 *
 * 1. Keep only sources scoring at least half of the best source, so a weak
 *    lexical match (a shared number, a common word) doesn't become an answer.
 * 2. From each kept source, take up to two sentences that share at least two
 *    query terms (or the single best sentence if none do).
 * 3. Quote them verbatim, in source order, each with its citation number.
 *
 * Every sentence is copied from the cited passage, so citations are correct
 * by construction. Deterministic: same question + documents → same answer.
 */
export function composeExtractiveAnswer(
  question: string,
  sources: readonly Source[],
  maxSentences = 3,
): { text: string; cited: number[] } {
  const terms = new Set(tokenize(question));
  const topScore = Math.max(0, ...sources.map((source) => source.score));
  const picks: { n: number; order: number; sentence: string; overlap: number }[] = [];

  for (const source of sources) {
    if (source.score < topScore * 0.5) continue;
    const scored = splitSentences(source.text)
      .map((sentence, order) => ({
        sentence,
        order,
        // Distinct query terms, so repeating one word doesn't outrank a better sentence.
        overlap: new Set(tokenize(sentence).filter((term) => terms.has(term))).size,
      }))
      .filter((candidate) => candidate.overlap > 0);
    const strong = scored.filter((candidate) => candidate.overlap >= 2);
    const chosen = (strong.length > 0 ? strong : scored)
      .sort((a, b) => b.overlap - a.overlap || a.order - b.order)
      .slice(0, strong.length > 0 ? 2 : 1);
    for (const candidate of chosen) picks.push({ n: source.n, ...candidate });
  }

  // Strongest sentences first, then present them in source and reading order.
  const chosen = picks
    .sort((a, b) => b.overlap - a.overlap || a.n - b.n || a.order - b.order)
    .slice(0, maxSentences)
    .sort((a, b) => a.n - b.n || a.order - b.order);

  if (chosen.length === 0) return { text: NO_ANSWER, cited: [] };

  const text = chosen.map(({ n, sentence }) => `${sentence} [${n}]`).join(" ");
  return { text, cited: [...new Set(chosen.map(({ n }) => n))] };
}
