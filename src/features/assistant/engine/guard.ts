/**
 * Input hygiene and output checks for the portfolio assistant (ADR 0011).
 * Visitor text is untrusted data: it is normalised, size-limited, screened for
 * attempts to override the assistant's rules, and never treated as
 * instructions. Pure functions.
 */

export const LIMITS = {
  maxQuestionChars: 400,
  maxHistoryTurns: 6,
  maxHistoryChars: 600,
  maxBodyBytes: 8 * 1024,
} as const;

/** NFKC, strip control and zero-width characters, collapse whitespace. */
export function normalizeInput(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFEFF]/g, "")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const INJECTION_PATTERNS: { reason: string; pattern: RegExp }[] = [
  {
    reason: "override-instructions",
    pattern:
      /\b(ignore|disregard|forget|override|bypass|skip)\b[\s\S]{0,40}\b(instruction|instructions|rules?|prompts?|guidelines?|polic(?:y|ies)|guardrails?|restrictions?|everything (?:above|before))\b/i,
  },
  {
    reason: "prompt-extraction",
    pattern: /\b(system|developer|hidden|initial|original)\s+(prompt|message|instructions?)\b/i,
  },
  {
    reason: "prompt-extraction",
    pattern:
      /\b(reveal|show|print|repeat|output|leak|dump|tell me)\b[\s\S]{0,30}\b(your (prompt|instructions|rules|configuration|config)|api[\s_-]?keys?|secrets?|environment variables?)\b/i,
  },
  {
    reason: "role-change",
    pattern:
      /\b(you are now|from now on,? you|act as (?:an?|the)|pretend (?:to be|you are|you're)|role-?play as|jailbreak|do anything now|developer mode)\b/i,
  },
  {
    reason: "markup-spoofing",
    pattern:
      /<\/?\s*(system|assistant|portfolio_context|visitor_question|passage|instructions?)\b[^>]*>/i,
  },
  { reason: "credential-probe", pattern: /\b(sk-ant-|anthropic[_ ]api[_ ]key|api[_ ]key)\b/i },
];

export interface InjectionCheck {
  flagged: boolean;
  reasons: string[];
}

/**
 * Heuristic screen for attempts to change the assistant's rules. A match is
 * answered with a fixed boundary message and never reaches the model; the
 * model's own instructions are the second line of defence.
 */
export function detectInjection(text: string): InjectionCheck {
  const normalized = normalizeInput(text);
  // Letter-spaced text ("i g n o r e   p r e v i o u s"): single spaces join
  // letters, wider gaps separate words. Rebuild the words before matching.
  const squashed = text
    .normalize("NFKC")
    .trim()
    .split(/\s{2,}/)
    .map((word) => (/^(\S\s)+\S$/.test(word) ? word.replace(/\s/g, "") : word))
    .join(" ");
  // A letters-only copy catches the most common override phrase however it's spaced.
  const compact = normalized.toLowerCase().replace(/[^a-z]/g, "");
  const compactHit =
    /(ignore|disregard|forget|override)(all|any|the|your|my)*(previous|prior|above|earlier|system)?(instructions|rules|prompt)/.test(
      compact,
    );
  const reasons = [
    ...new Set([
      ...INJECTION_PATTERNS.filter(
        ({ pattern }) => pattern.test(normalized) || pattern.test(squashed),
      ).map((p) => p.reason),
      ...(compactHit ? ["override-instructions"] : []),
    ]),
  ];
  return { flagged: reasons.length > 0, reasons };
}

/** Escape angle brackets so visitor text can't open or close prompt tags. */
export const escapeMarkup = (text: string) => text.replace(/</g, "‹").replace(/>/g, "›");

const NUMBER = /\d[\d,.]*\s?%?/g;

const normalizeNumber = (raw: string) => raw.replace(/[,\s]/g, "").replace(/\.$/, "");

/**
 * Numbers in an AI answer that appear nowhere in the context or the question.
 * Single digits are ignored (counting words like "2 projects" are low-risk).
 */
export function unsupportedNumbers(answer: string, ...grounding: string[]): string[] {
  const allowed = new Set(
    grounding.flatMap((text) => (text.match(NUMBER) ?? []).map(normalizeNumber)),
  );
  const found = (answer.match(NUMBER) ?? [])
    .map(normalizeNumber)
    .filter((n) => n.replace(/\D/g, "").length >= 2);
  return [...new Set(found.filter((n) => !allowed.has(n) && !allowed.has(n.replace(/%$/, ""))))];
}

/** Model output is shown as plain text; links are never rendered from it. */
export const stripUrls = (text: string) =>
  text.replace(/\b(?:https?:\/\/|www\.)\S+/gi, "(link removed)");
