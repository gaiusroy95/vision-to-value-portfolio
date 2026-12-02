/** Cortex text utilities: shared tokenizer plus Cortex's own query expansions. */
import { createExpander } from "@/lib/search/text";

export { splitSentences, stem, tokenize } from "@/lib/search/text";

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

export const expandQuery = createExpander(EXPANSIONS);
