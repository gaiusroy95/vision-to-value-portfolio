import { type CortexDocument, type DocumentId, documents } from "@/features/cortex/corpus";
import { expandQuery, tokenize } from "@/features/cortex/engine/text";

/** One retrievable passage = one document section. */
export interface Passage {
  /** Stable id, e.g. "security#reporting-a-security-incident". */
  id: string;
  documentId: DocumentId;
  documentTitle: string;
  heading: string;
  text: string;
}

export interface RetrievedPassage extends Passage {
  /** BM25 score (higher is more relevant). */
  score: number;
  /** Query terms (stemmed) found in the passage. */
  matchedTerms: string[];
}

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function buildPassages(library: readonly CortexDocument[] = documents): Passage[] {
  return library.flatMap((document) =>
    document.sections.map((section) => ({
      id: `${document.id}#${slug(section.heading)}`,
      documentId: document.id,
      documentTitle: document.title,
      heading: section.heading,
      text: section.body,
    })),
  );
}

interface IndexedPassage {
  passage: Passage;
  termFrequency: Map<string, number>;
  length: number;
}

/**
 * Okapi BM25 over passages. Headings are indexed together with the body
 * (weighted twice) because they summarise what a section is about.
 */
export class Bm25Index {
  private readonly items: IndexedPassage[];
  private readonly documentFrequency = new Map<string, number>();
  private readonly averageLength: number;

  constructor(
    passages: readonly Passage[],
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

  private idf(term: string): number {
    const n = this.items.length;
    const df = this.documentFrequency.get(term) ?? 0;
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }

  search(
    query: string,
    options: { documentIds?: readonly DocumentId[]; limit?: number; minScore?: number } = {},
  ): RetrievedPassage[] {
    const { documentIds, limit = 4, minScore = 1 } = options;
    const terms = [...new Set(tokenize(expandQuery(query)))];
    if (terms.length === 0) return [];
    const allowed = documentIds ? new Set(documentIds) : undefined;

    return (
      this.items
        .filter((item) => !allowed || allowed.has(item.passage.documentId))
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
        .filter((result) => result.score >= minScore)
        // Stable, deterministic order: score, then id.
        .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
        .slice(0, limit)
    );
  }
}

let defaultIndex: Bm25Index | undefined;

/** Shared index over the bundled sample library. */
export function getIndex(): Bm25Index {
  defaultIndex ??= new Bm25Index(buildPassages());
  return defaultIndex;
}

export const getPassage = (id: string) => buildPassages().find((passage) => passage.id === id);
