/** Citation markers like [1] or [2][3] inside answer text. */

export type AnswerSegment =
  { type: "text"; text: string } | { type: "cite"; n: number; valid: boolean };

const MARKER = /\[(\d{1,2})\]/g;

/** Split an answer into text and citation segments; markers outside 1..sourceCount are invalid. */
export function parseCitations(text: string, sourceCount: number): AnswerSegment[] {
  const segments: AnswerSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(MARKER)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ type: "text", text: text.slice(last, index) });
    const n = Number(match[1]);
    segments.push({ type: "cite", n, valid: n >= 1 && n <= sourceCount });
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ type: "text", text: text.slice(last) });
  return segments;
}

/** Which citation numbers were used, and which point at no retrieved source. */
export function auditCitations(text: string, sourceCount: number) {
  const valid = new Set<number>();
  const invalid = new Set<number>();
  for (const segment of parseCitations(text, sourceCount)) {
    if (segment.type === "cite") (segment.valid ? valid : invalid).add(segment.n);
  }
  return { valid: [...valid].sort((a, b) => a - b), invalid: [...invalid].sort((a, b) => a - b) };
}
