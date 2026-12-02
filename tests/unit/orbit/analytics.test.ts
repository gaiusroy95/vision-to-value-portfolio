import { describe, expect, it } from "vitest";

import {
  accountSummary,
  analyze,
  applyFilter,
  DEFAULT_FILTER,
  lastMonths,
  NOTE_LIMIT,
  orbitReducer,
} from "@/features/orbit/engine/analytics";
import { createSampleData, STAGES, TODAY } from "@/features/orbit/engine/data";
import { seeded } from "@/lib/utils/seeded";

const data = createSampleData();

describe("sample data", () => {
  it("is deterministic and synthetic", () => {
    expect(createSampleData()).toEqual(data);
    expect(data.accounts).toHaveLength(24);
    expect(data.deals.length).toBeGreaterThanOrEqual(24);
    for (const account of data.accounts) {
      expect(account.contact.email).toMatch(/@example\.com$/);
    }
    expect(seeded(1).next()).toBe(seeded(1).next());
  });

  it("is useful for a demo: every stage is populated and the won chart is not empty", () => {
    for (const stage of STAGES) {
      expect(
        data.deals.some((d) => d.stage === stage.id),
        stage.id,
      ).toBe(true);
    }
    const months = analyze(data.deals).wonByMonth.filter((m) => m.value > 0);
    expect(months.length).toBeGreaterThanOrEqual(4);
  });

  it("keeps dates consistent: closed deals have a close date, open ones don't", () => {
    for (const deal of data.deals) {
      const closed = deal.stage === "won" || deal.stage === "lost";
      expect(deal.closedAt !== null, deal.id).toBe(closed);
      if (deal.closedAt) {
        expect(deal.closedAt <= TODAY).toBe(true);
        expect(deal.createdAt <= deal.closedAt).toBe(true);
      }
    }
  });
});

describe("analyze", () => {
  const result = analyze(data.deals);

  it("reconciles pipeline, forecast and stage totals with the raw deals", () => {
    const open = data.deals.filter((d) => !["won", "lost"].includes(d.stage));
    expect(result.openPipeline).toBe(open.reduce((s, d) => s + d.value, 0));
    expect(result.openDeals).toBe(open.length);
    expect(result.weightedForecast).toBeLessThanOrEqual(result.openPipeline);
    expect(result.byStage.reduce((s, b) => s + b.count, 0)).toBe(data.deals.length);
    expect(result.byStage.reduce((s, b) => s + b.value, 0)).toBe(
      data.deals.reduce((s, d) => s + d.value, 0),
    );
  });

  it("computes win rate over deals closed in the last 180 days", () => {
    expect(result.winRate).not.toBeNull();
    expect(result.winRate!).toBeGreaterThanOrEqual(0);
    expect(result.winRate!).toBeLessThanOrEqual(1);
    expect(analyze([]).winRate).toBeNull();
    expect(analyze([]).averageWon).toBeNull();
  });

  it("buckets won revenue into the last six calendar months", () => {
    expect(lastMonths(6).map((m) => m.key)).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    const inWindow = data.deals.filter(
      (d) => d.stage === "won" && d.closedAt && d.closedAt >= "2026-07-01",
    );
    expect(result.wonByMonth.reduce((s, m) => s + m.value, 0)).toBe(
      inWindow.reduce((s, d) => s + d.value, 0),
    );
  });
});

describe("applyFilter", () => {
  it("filters by owner and segment, and analytics follow the filter", () => {
    const mara = applyFilter(data, { ...DEFAULT_FILTER, owner: "Mara Lind" });
    expect(mara.accounts.length).toBeGreaterThan(0);
    expect(mara.accounts.every((a) => a.owner === "Mara Lind")).toBe(true);
    const ids = new Set(mara.accounts.map((a) => a.id));
    expect(mara.deals.every((d) => ids.has(d.accountId))).toBe(true);
    expect(analyze(mara.deals).openPipeline).toBeLessThanOrEqual(analyze(data.deals).openPipeline);
  });

  it("searches names, contacts and industries case-insensitively", () => {
    expect(
      applyFilter(data, { ...DEFAULT_FILTER, search: "KESTREL" }).accounts.map((a) => a.name),
    ).toEqual(["Kestrel Health"]);
    const contact = data.accounts[3]!.contact.name;
    expect(
      applyFilter(data, { ...DEFAULT_FILTER, search: contact }).accounts.length,
    ).toBeGreaterThan(0);
    expect(applyFilter(data, { ...DEFAULT_FILTER, search: "zzz" })).toEqual({
      accounts: [],
      deals: [],
    });
  });

  it("keeps only deals in the chosen stage and the accounts that have one", () => {
    const won = applyFilter(data, { ...DEFAULT_FILTER, stage: "won" });
    expect(won.deals.every((d) => d.stage === "won")).toBe(true);
    const withWon = new Set(won.deals.map((d) => d.accountId));
    expect(won.accounts.every((a) => withWon.has(a.id))).toBe(true);
  });
});

describe("orbitReducer", () => {
  const open = data.deals.find((d) => d.stage === "proposal")!;

  it("moves a deal to won, sets the close date, and analytics update", () => {
    const next = orbitReducer(data, { type: "moveDeal", dealId: open.id, stage: "won" });
    const moved = next.deals.find((d) => d.id === open.id)!;
    expect(moved).toMatchObject({ stage: "won", closedAt: TODAY });
    expect(analyze(next.deals).openPipeline).toBe(analyze(data.deals).openPipeline - open.value);
    expect(analyze(next.deals).wonByMonth.at(-1)!.value).toBe(
      analyze(data.deals).wonByMonth.at(-1)!.value + open.value,
    );
    // Reopening clears the close date.
    const reopened = orbitReducer(next, { type: "moveDeal", dealId: open.id, stage: "qualified" });
    expect(reopened.deals.find((d) => d.id === open.id)).toMatchObject({
      stage: "qualified",
      closedAt: null,
    });
  });

  it("does not mutate the input and ignores unknown deals or no-op moves", () => {
    const before = JSON.stringify(data);
    orbitReducer(data, { type: "moveDeal", dealId: open.id, stage: "lost" });
    expect(JSON.stringify(data)).toBe(before);
    expect(orbitReducer(data, { type: "moveDeal", dealId: "nope", stage: "won" })).toBe(data);
    expect(orbitReducer(data, { type: "moveDeal", dealId: open.id, stage: "proposal" })).toBe(data);
  });

  it("adds trimmed notes newest first and rejects empty or oversized ones", () => {
    const account = data.accounts[0]!;
    const next = orbitReducer(data, {
      type: "addNote",
      accountId: account.id,
      text: "  Sent pricing.  ",
      author: "You",
    });
    expect(next.accounts[0]!.notes[0]).toMatchObject({
      text: "Sent pricing.",
      author: "You",
      date: TODAY,
    });
    expect(
      orbitReducer(data, { type: "addNote", accountId: account.id, text: "   ", author: "You" }),
    ).toBe(data);
    expect(
      orbitReducer(data, {
        type: "addNote",
        accountId: account.id,
        text: "x".repeat(NOTE_LIMIT + 1),
        author: "You",
      }),
    ).toBe(data);
  });

  it("summarises an account for the table", () => {
    const account = data.accounts[0]!;
    const summary = accountSummary(account, data.deals);
    const own = data.deals.filter((d) => d.accountId === account.id);
    expect(summary.dealCount).toBe(own.length);
    expect(summary.openValue + summary.wonValue).toBeLessThanOrEqual(
      own.reduce((s, d) => s + d.value, 0),
    );
  });
});
