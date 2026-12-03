import { describe, expect, it } from "vitest";

import { Bm25Index } from "@/lib/search/bm25";
import { createExpander, splitSentences, stem, tokenize } from "@/lib/search/text";
import { cn } from "@/lib/utils/cn";
import { isInternalPath, withInternalLinks } from "@/lib/utils/safe-href";
import { seeded } from "@/lib/utils/seeded";

describe("cn", () => {
  it("joins truthy class names and skips the rest", () => {
    expect(cn("a", false, null, undefined, "b", "")).toBe("a b");
  });
});

describe("seeded random", () => {
  it("is deterministic per seed and stays in range", () => {
    const a = seeded(42);
    const b = seeded(42);
    const seq = Array.from({ length: 5 }, () => a.next());
    expect(Array.from({ length: 5 }, () => b.next())).toEqual(seq);
    expect(seeded(43).next()).not.toBe(seq[0]);
    const r = seeded(7);
    for (let i = 0; i < 200; i++) {
      const n = r.int(3, 6);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(6);
    }
  });
});

describe("search text", () => {
  it("stems common variants to the same term", () => {
    expect(stem("approval")).toBe(stem("approve"));
    expect(stem("days")).toBe("day");
    expect(stem("class")).toBe("class");
    // Regression: "-us" words and their plurals share a stem.
    expect(stem("status")).toBe(stem("statuses"));
    expect(stem("focus")).toBe(stem("focuses"));
    expect(stem("bonus")).toBe(stem("bonuses"));
  });

  it("drops stop words and single letters but keeps numbers", () => {
    expect(tokenize("What's the 429 status, and why?")).toEqual(["429", "status"]);
    expect(tokenize("")).toEqual([]);
  });

  it("splits sentences keeping punctuation", () => {
    expect(splitSentences("One. Two? Three")).toEqual(["One.", "Two?", "Three"]);
  });

  it("expands only mapped query words", () => {
    const expand = createExpander({ ai: "artificial intelligence" });
    expect(expand("AI tools")).toBe("AI tools artificial intelligence");
    expect(expand("tools")).toBe("tools");
  });
});

describe("BM25 index", () => {
  const passages = [
    { id: "refunds", heading: "Refund approval", text: "Agents approve refunds up to 250 euros." },
    { id: "laptops", heading: "Equipment", text: "Every employee receives a laptop." },
    { id: "refund-limit", heading: "Escalation", text: "Larger refunds need the support lead." },
  ];
  const index = new Bm25Index(passages);

  it("ranks the most relevant passage first and reports matched terms", () => {
    const [top] = index.search("who approves refunds");
    expect(top?.id).toBe("refunds");
    expect(top?.matchedTerms).toEqual(expect.arrayContaining([stem("refunds")]));
  });

  it("returns nothing for unrelated or empty queries", () => {
    expect(index.search("quantum chromodynamics")).toEqual([]);
    expect(index.search("   ")).toEqual([]);
  });

  it("honours filter and limit, deterministically", () => {
    // minScore 0: in a three-passage index the remaining match scores below
    // the default relevance threshold of 1.
    const filtered = index.search("refunds", {
      filter: (p) => p.id !== "refunds",
      minScore: 0,
    });
    expect(filtered.map((p) => p.id)).toEqual(["refund-limit"]);
    expect(index.search("refunds", { limit: 1, minScore: 0 })).toHaveLength(1);
    expect(index.search("refunds")).toEqual(index.search("refunds"));
  });
});

describe("internal link guard", () => {
  it("accepts site paths", () => {
    for (const ok of ["/", "/work/cortex", "/lab#pulse", "/contact?type=freelance"]) {
      expect(isInternalPath(ok), ok).toBe(true);
    }
  });

  it("rejects anything that can leave the site or run script", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example/path",
      "/\\evil.example",
      "\\\\evil.example",
      "javascript:alert(1)",
      " /work",
      "/work\nset-cookie",
      "",
      "work/cortex",
      "/".padEnd(600, "a"),
      42,
      null,
    ]) {
      expect(isInternalPath(bad), String(bad)).toBe(false);
    }
  });

  it("filters link lists from untrusted sources", () => {
    const items = withInternalLinks<{ href: string; labHref?: string }>([
      { href: "/work/cortex", labHref: "/lab/cortex" },
      { href: "//evil.example" },
      { href: "/work/orbit", labHref: "javascript:alert(1)" },
      "nope",
      null,
    ]);
    expect(items).toEqual([{ href: "/work/cortex", labHref: "/lab/cortex" }]);
    expect(withInternalLinks("not an array")).toEqual([]);
  });
});
