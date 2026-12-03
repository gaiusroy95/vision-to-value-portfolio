/** Text utilities for lexical retrieval (shared: Cortex, portfolio assistant). Pure and deterministic. */

const STOPWORDS = new Set(
  `a about above after again against all am an and any are as at be because been before being below
  between both but by can could did do does doing down during each few for from further had has have
  having he her here hers him his how i if in into is it its itself just me more most my no nor not
  of off on once only or other our ours out over own same she should so some such than that the their
  them then there these they this those through to too under until up very was we were what when where
  which while who whom why will with would you your yours many much may must`.split(/\s+/),
);

/** Very light stemming: enough to match "approve"/"approval", "days"/"day", "reported"/"report", "require"/"required". */
export function stem(word: string): string {
  // "-ss" and "-us" words aren't plurals: stripping their "s" made "status"
  // → "statu" while "statuses" → "status", so the two never matched (QA,
  // Phase 19). Their plurals ("-uses") still reduce to the same stem.
  if (word.length <= 3 || word.endsWith("ss") || word.endsWith("us")) return word;
  for (const suffix of [
    "ations",
    "ation",
    "ingly",
    "ings",
    "ing",
    "edly",
    "ed",
    "ies",
    "es",
    "al",
    "s",
    "e",
  ]) {
    if (word.endsWith(suffix) && word.length - suffix.length >= 3) {
      const base = word.slice(0, -suffix.length);
      return suffix === "ies" ? `${base}y` : base;
    }
  }
  return word;
}

/** Lowercased, stop-word-free, stemmed terms. Numbers are kept (e.g. "429", "sev1"). */
export function tokenize(text: string): string[] {
  return (
    (
      text
        .toLowerCase()
        .normalize("NFKD")
        .match(/[a-z0-9]+/g) ?? []
    )
      // Single letters ("s" from "what's", "t" from "don't") match everything; digits stay.
      .filter((word) => !STOPWORDS.has(word) && (word.length > 1 || /\d/.test(word)))
      .map(stem)
  );
}

/** Split a passage into sentences, keeping the terminal punctuation. */
export function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/** Build a query expander from an explicit synonym map (applied to queries only). */
export function createExpander(expansions: Record<string, string>) {
  return (query: string): string => {
    const extra = (query.toLowerCase().match(/[a-z0-9]+/g) ?? [])
      .map((word) => expansions[word])
      .filter(Boolean);
    return extra.length > 0 ? `${query} ${extra.join(" ")}` : query;
  };
}
