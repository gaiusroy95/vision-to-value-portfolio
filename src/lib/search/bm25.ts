import { tokenize } from "@/lib/search/text";

/** Anything with an id, a heading (weighted ×2) and text can be indexed. */
export interface Indexable {
  id: string;
  heading: string;
  text: string;
}

export type Scored<P> = P & {
  /** BM25 score (higher is more relevant). */
  score: number;
  /** Query terms (stemmed) found in the passage. */
  matchedTerms: string[];
};

interface IndexedItem<P> {
  passage: P;
  termFrequency: Map<string, number>;
  length: number;
}

export interface SearchOptions<P> {
  filter?: (passage: P) => boolean;
  limit?: number;
  minScore?: number;
}

/**
 * Okapi BM25 over in-memory passages, with a deterministic tie-break.
 * Shared by Cortex and the portfolio assistant; each supplies its own
 * query expansion (a small explicit synonym map).
 */
export class Bm25Index<P extends Indexable> {
  private readonly items: IndexedItem<P>[];
  private readonly documentFrequency = new Map<string, number>();
  private readonly averageLength: number;

  constructor(
    passages: readonly P[],
    private readonly expand: (query: string) => string = (q) => q,
    private readonly k1 = 1.2,
    private readonly b = 0.75,
  ) {
    this.items = passages.map((passage) => {
      const terms = [
        ...tokenize(passage.heading),
        ...tokenize(passage.heading),
        ...tokenize(passage.text),
      ];
      const termFrequency = new Map<string, number>();
      for (const term of terms) termFrequency.set(term, (termFrequency.get(term) ?? 0) + 1);
      for (const term of termFrequency.keys()) {
        this.documentFrequency.set(term, (this.documentFrequency.get(term) ?? 0) + 1);
      }
      return { passage, termFrequency, length: terms.length };
    });
    this.averageLength =
      this.items.reduce((sum, item) => sum + item.length, 0) / Math.max(1, this.items.length);
  }

  get size() {
    return this.items.length;
  }

  private idf(term: string): number {
    const n = this.items.length;
    const df = this.documentFrequency.get(term) ?? 0;
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }

  search(query: string, { filter, limit = 4, minScore = 1 }: SearchOptions<P> = {}): Scored<P>[] {
    const terms = [...new Set(tokenize(this.expand(query)))];
    if (terms.length === 0) return [];
    return (
      this.items
        .filter((item) => !filter || filter(item.passage))
        .map((item) => {
          let score = 0;
          const matchedTerms: string[] = [];
          for (const term of terms) {
            const tf = item.termFrequency.get(term);
            if (!tf) continue;
            matchedTerms.push(term);
            const norm = tf + this.k1 * (1 - this.b + (this.b * item.length) / this.averageLength);
            score += this.idf(term) * ((tf * (this.k1 + 1)) / norm);
          }
          return { ...item.passage, score, matchedTerms };
        })
        // A passage that shares no term with the query is never a result, even
        // with minScore 0 (it previously came back with score 0; QA Phase 19).
        .filter((result) => result.matchedTerms.length > 0 && result.score >= minScore)
        .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
        .slice(0, limit)
    );
  }
}
