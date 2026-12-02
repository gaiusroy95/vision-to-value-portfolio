import { describe, expect, it } from "vitest";

import { documents } from "@/features/cortex/corpus";
import { composeExtractiveAnswer, NO_ANSWER, toSources } from "@/features/cortex/engine/answer";
import { auditCitations, parseCitations } from "@/features/cortex/engine/citations";
import { buildPassages, getIndex } from "@/features/cortex/engine/retrieve";
import { splitSentences, stem, tokenize } from "@/features/cortex/engine/text";

import { answerable, unanswerable } from "./eval-set";

describe("text", () => {
  it("tokenizes, removes stop words and stems", () => {
    expect(tokenize("How many days are the refunds approved?")).toEqual([
      "day",
      "refund",
      "approv",
    ]);
    expect(tokenize("class access")).toEqual(["class", "access"]);
  });

  it("keeps numbers and alphanumerics", () => {
    expect(tokenize("HTTP 429 for SEV1")).toEqual(["http", "429", "sev1"]);
  });

  it("does not over-stem short words", () => {
    expect(stem("days")).toBe("day");
    expect(stem("bus")).toBe("bus");
    expect(stem("passwords")).toBe("password");
  });

  it("splits sentences and keeps punctuation", () => {
    expect(splitSentences("One. Two? Three!")).toEqual(["One.", "Two?", "Three!"]);
  });
});

describe("passages", () => {
  it("creates one passage per section with stable, unique ids", () => {
    const passages = buildPassages();
    const sectionCount = documents.reduce((n, d) => n + d.sections.length, 0);
    expect(passages).toHaveLength(sectionCount);
    expect(new Set(passages.map((p) => p.id)).size).toBe(sectionCount);
  });
});

describe("retrieval", () => {
  const index = getIndex();

  it("is deterministic", () => {
    const a = index.search("refund approval limit");
    const b = index.search("refund approval limit");
    expect(a.map((r) => [r.id, r.score])).toEqual(b.map((r) => [r.id, r.score]));
  });

  it("only returns passages from selected documents", () => {
    const results = index.search("refund approval", { documentIds: ["handbook"] });
    expect(results.every((r) => r.documentId === "handbook")).toBe(true);
  });

  it("returns nothing for an empty or stop-word-only query", () => {
    expect(index.search("the and of")).toEqual([]);
  });

  it("returns nothing for questions outside the library", () => {
    for (const question of unanswerable) expect(index.search(question), question).toEqual([]);
  });

  it("finds the answering passage for the evaluation set", () => {
    let hitAt1 = 0;
    let hitAt3 = 0;
    let reciprocalRank = 0;
    const misses: string[] = [];
    for (const { question, expected } of answerable) {
      const ids = index.search(question, { limit: 4 }).map((r) => r.id);
      const rank = ids.indexOf(expected);
      if (rank === 0) hitAt1++;
      if (rank >= 0 && rank < 3) hitAt3++;
      if (rank >= 0) reciprocalRank += 1 / (rank + 1);
      else misses.push(`${question} → ${ids.join(", ") || "∅"}`);
    }
    const n = answerable.length;
    // Reported in the case study; printed so the numbers are traceable to a run.
    console.info(
      `[cortex eval] n=${n} hit@1=${hitAt1}/${n} hit@3=${hitAt3}/${n} MRR=${(reciprocalRank / n).toFixed(3)}`,
    );
    expect(misses, misses.join("\n")).toEqual([]);
    expect(hitAt3 / n).toBeGreaterThanOrEqual(0.95);
  });
});

describe("extractive answer (simulation)", () => {
  const index = getIndex();

  it("quotes only sentences that exist verbatim in the cited source", () => {
    for (const { question } of answerable) {
      const sources = toSources(index.search(question, { limit: 4 }));
      const { text, cited } = composeExtractiveAnswer(question, sources);
      for (const n of cited) {
        const source = sources.find((s) => s.n === n)!;
        const sentences = [...text.matchAll(/(.+?) \[(\d+)\]/g)]
          .filter((m) => Number(m[2]) === n)
          .map((m) => m[1]!.trim());
        for (const sentence of sentences) expect(source.text).toContain(sentence);
      }
      expect(auditCitations(text, sources.length).invalid).toEqual([]);
    }
  });

  it("answers the refund question with the refund passage", () => {
    const question = "Who can approve a refund of 400 euros?";
    const sources = toSources(index.search(question));
    const { text } = composeExtractiveAnswer(question, sources);
    expect(text).toContain("Larger refunds require approval from the support lead.");
  });

  it("says it cannot find an answer when nothing is retrieved", () => {
    expect(composeExtractiveAnswer("anything", [])).toEqual({ text: NO_ANSWER, cited: [] });
  });
});

describe("citations", () => {
  it("parses markers and flags numbers without a source", () => {
    const segments = parseCitations("A [1] B [3]", 2);
    expect(segments).toEqual([
      { type: "text", text: "A " },
      { type: "cite", n: 1, valid: true },
      { type: "text", text: " B " },
      { type: "cite", n: 3, valid: false },
    ]);
    expect(auditCitations("A [1][2] B [3] [1]", 2)).toEqual({ valid: [1, 2], invalid: [3] });
  });

  it("treats text without markers as a single segment", () => {
    expect(parseCitations("plain", 3)).toEqual([{ type: "text", text: "plain" }]);
  });
});

describe("retrieval — held-out set (reported metric)", () => {
  it("is measured on questions never used for tuning", async () => {
    const { heldOut } = await import("./eval-set");
    const index = getIndex();
    let hitAt1 = 0;
    let hitAt3 = 0;
    for (const { question, expected } of heldOut) {
      const rank = index
        .search(question, { limit: 4 })
        .map((r) => r.id)
        .indexOf(expected);
      if (rank === 0) hitAt1++;
      if (rank >= 0 && rank < 3) hitAt3++;
    }
    const n = heldOut.length;
    console.info(`[cortex held-out] n=${n} hit@1=${hitAt1}/${n} hit@3=${hitAt3}/${n}`);
    // A floor, not a target: the number itself is what gets reported.
    expect(hitAt3 / n).toBeGreaterThanOrEqual(0.7);
  });
});
