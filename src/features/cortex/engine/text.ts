/** Text utilities for retrieval. Pure and deterministic. */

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
  if (word.length <= 3 || word.endsWith("ss")) return word;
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
    text
      .toLowerCase()
      .normalize("NFKD")
      .match(/[a-z0-9]+/g) ?? []
  )
    .filter((word) => !STOPWORDS.has(word))
    .map(stem);
}

/** Split a passage into sentences, keeping the terminal punctuation. */
export function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/**
 * Query expansion for common workplace acronyms and synonyms, applied to the
 * question only. Small and explicit on purpose: every entry is a general
 * equivalence, not a shortcut to a particular passage.
 */
const EXPANSIONS: Record<string, string> = {
  mfa: "multi factor authentication",
  "2fa": "multi factor authentication",
  wfh: "work remotely remote",
  pto: "annual leave",
  vacation: "annual leave",
  holiday: "annual leave",
  outage: "incident unavailable",
  sla: "response targets",
};

export function expandQuery(query: string): string {
  const extra = (query.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .map((word) => EXPANSIONS[word])
    .filter(Boolean);
  return extra.length > 0 ? `${query} ${extra.join(" ")}` : query;
}
