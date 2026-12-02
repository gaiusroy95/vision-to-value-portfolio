import { type CortexDocument, type DocumentId, documents } from "@/features/cortex/corpus";
import { expandQuery } from "@/features/cortex/engine/text";
import { Bm25Index as GenericBm25 } from "@/lib/search/bm25";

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

/**
 * Okapi BM25 over passages. Headings are indexed together with the body
 * (weighted twice) because they summarise what a section is about.
 */
/** Cortex's index: the shared BM25 with Cortex's synonyms and a document filter. */
export class Bm25Index extends GenericBm25<Passage> {
  constructor(passages: readonly Passage[]) {
    super(passages, expandQuery);
  }

  override search(
    query: string,
    options: { documentIds?: readonly DocumentId[]; limit?: number; minScore?: number } = {},
  ): RetrievedPassage[] {
    const { documentIds, ...rest } = options;
    const allowed = documentIds ? new Set(documentIds) : undefined;
    return super.search(query, {
      ...rest,
      filter: allowed ? (passage) => allowed.has(passage.documentId) : undefined,
    });
  }
}

let defaultIndex: Bm25Index | undefined;

/** Shared index over the bundled sample library. */
export function getIndex(): Bm25Index {
  defaultIndex ??= new Bm25Index(buildPassages());
  return defaultIndex;
}

export const getPassage = (id: string) => buildPassages().find((passage) => passage.id === id);
