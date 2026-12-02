import { describe, expect, it } from "vitest";

import {
  AS_OF,
  budgetState,
  budgetStatus,
  createTransactions,
  DEFAULT_BUDGETS,
  DEFAULT_TX_FILTER,
  filterTransactions,
  formatEuro,
  MONTHS,
  spendingPace,
  summarizeMonth,
  updateBudget,
} from "@/features/finora/engine/finance";

const ledger = createTransactions();

describe("sample ledger", () => {
  it("is deterministic, covers three months and stops at the sample date", () => {
    expect(createTransactions()).toEqual(ledger);
    for (const month of MONTHS) expect(ledger.some((t) => t.date.startsWith(month))).toBe(true);
    expect(ledger.every((t) => t.date <= AS_OF)).toBe(true);
    expect(new Set(ledger.map((t) => t.id)).size).toBe(ledger.length);
    expect(ledger.every((t) => Number.isInteger(t.amount) && t.amount !== 0)).toBe(true);
  });

  it("shows something worth looking at: one month overspends on dining out", () => {
    const october = budgetStatus(ledger, DEFAULT_BUDGETS, "2026-10");
    expect(october.rows.find((r) => r.category === "dining")?.state).toBe("over");
  });
});

describe("summaries and budgets", () => {
  it("reconciles income, spending and net with the raw transactions", () => {
    const summary = summarizeMonth(ledger, "2026-09");
    const rows = ledger.filter((t) => t.date.startsWith("2026-09"));
    expect(summary.income - summary.spending).toBe(rows.reduce((s, t) => s + t.amount, 0));
    expect(summary.income).toBe(324_000); // one salary
    expect(summary.count).toBe(rows.length);
  });

  it("sums budget rows to the month's spending", () => {
    for (const month of MONTHS) {
      const status = budgetStatus(ledger, DEFAULT_BUDGETS, month);
      expect(status.spent).toBe(summarizeMonth(ledger, month).spending);
      expect(status.budget).toBe(Object.values(DEFAULT_BUDGETS).reduce((s, b) => s + b, 0));
      expect(status.remaining).toBe(status.budget - status.spent);
    }
  });

  it("classifies budget states, including a zero budget", () => {
    expect(budgetState(8_000, 10_000)).toBe("ok");
    expect(budgetState(8_500, 10_000)).toBe("warning");
    expect(budgetState(10_000, 10_000)).toBe("warning");
    expect(budgetState(10_001, 10_000)).toBe("over");
    expect(budgetState(0, 0)).toBe("ok");
    expect(budgetState(1, 0)).toBe("over");
    const zero = budgetStatus(ledger, { ...DEFAULT_BUDGETS, dining: 0 }, "2026-09");
    expect(zero.rows.find((r) => r.category === "dining")?.ratio).toBe(Number.POSITIVE_INFINITY);
  });
});

describe("spendingPace", () => {
  it("accumulates spending day by day and ends at the month total", () => {
    const pace = spendingPace(ledger, DEFAULT_BUDGETS, "2026-09");
    expect(pace.days).toBe(30);
    expect(pace.actual).toHaveLength(30);
    expect(pace.actual.at(-1)).toBe(summarizeMonth(ledger, "2026-09").spending);
    for (let i = 1; i < pace.actual.length; i++) {
      expect(pace.actual[i]!).toBeGreaterThanOrEqual(pace.actual[i - 1]!);
    }
    expect(pace.pace.at(-1)).toBe(pace.totalBudget);
  });

  it("stops actual values at the sample date in the current month", () => {
    const pace = spendingPace(ledger, DEFAULT_BUDGETS, "2026-11");
    expect(pace.lastDay).toBe(20);
    expect(pace.actual).toHaveLength(20);
    expect(pace.pace).toHaveLength(30);
  });
});

describe("filterTransactions", () => {
  it("filters by month, category, direction and merchant, newest first", () => {
    const november = filterTransactions(ledger, DEFAULT_TX_FILTER);
    expect(november.every((t) => t.date.startsWith("2026-11"))).toBe(true);
    expect([...november].map((t) => t.date)).toEqual(
      [...november]
        .map((t) => t.date)
        .sort()
        .reverse(),
    );

    const income = filterTransactions(ledger, { ...DEFAULT_TX_FILTER, month: "all", type: "in" });
    expect(income.length).toBe(2); // salary on the 25th of Sep and Oct
    expect(income.every((t) => t.category === "income")).toBe(true);

    const groceries = filterTransactions(ledger, {
      ...DEFAULT_TX_FILTER,
      category: "groceries",
      search: "verde",
    });
    expect(
      groceries.every((t) => t.category === "groceries" && t.merchant === "Verde Market"),
    ).toBe(true);
    expect(filterTransactions(ledger, { ...DEFAULT_TX_FILTER, search: "zzz" })).toEqual([]);
  });
});

describe("updateBudget", () => {
  it("accepts whole and decimal euros, including a comma", () => {
    expect(updateBudget(DEFAULT_BUDGETS, "dining", "250")).toMatchObject({
      ok: true,
      budgets: { dining: 25_000 },
    });
    expect(updateBudget(DEFAULT_BUDGETS, "dining", "99,5")).toMatchObject({
      ok: true,
      budgets: { dining: 9_950 },
    });
    expect(updateBudget(DEFAULT_BUDGETS, "dining", "0")).toMatchObject({
      ok: true,
      budgets: { dining: 0 },
    });
  });

  it("rejects negative, malformed and oversized amounts without changing budgets", () => {
    for (const input of ["-5", "abc", "", "12.345", "1e5", "10000.01"]) {
      expect(updateBudget(DEFAULT_BUDGETS, "dining", input).ok, input).toBe(false);
    }
    expect(DEFAULT_BUDGETS.dining).toBe(18_000);
  });

  it("formats euros with a true minus sign", () => {
    expect(formatEuro(-1234)).toBe("−€12.34");
    expect(formatEuro(324_000, { sign: true })).toBe("+€3,240.00");
  });
});
