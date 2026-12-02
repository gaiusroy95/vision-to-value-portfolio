import { seeded } from "@/lib/utils/seeded";

/**
 * Finora engine: synthetic personal-finance data and the calculations behind
 * the app. Amounts are integer euro cents. Every merchant and employer is
 * invented. The sample "today" is fixed so figures never drift.
 */

export const AS_OF = "2026-11-20";
export const MONTHS = ["2026-09", "2026-10", "2026-11"] as const;
export type Month = (typeof MONTHS)[number];

export const CATEGORIES = [
  { id: "housing", label: "Housing", budget: 130_000 },
  { id: "groceries", label: "Groceries", budget: 42_000 },
  { id: "dining", label: "Dining out", budget: 18_000 },
  { id: "transport", label: "Transport", budget: 12_000 },
  { id: "shopping", label: "Shopping", budget: 20_000 },
  { id: "subscriptions", label: "Subscriptions", budget: 4_500 },
  { id: "health", label: "Health & fitness", budget: 8_000 },
  { id: "entertainment", label: "Entertainment", budget: 9_000 },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];
export type Budgets = Record<CategoryId, number>;

export const DEFAULT_BUDGETS = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.budget]),
) as Budgets;

export const categoryLabel = (id: CategoryId | "income") =>
  id === "income" ? "Income" : (CATEGORIES.find((c) => c.id === id)?.label ?? id);

export interface Transaction {
  id: string;
  date: string;
  merchant: string;
  category: CategoryId | "income";
  /** Positive = money in, negative = money out (cents). */
  amount: number;
}

const days = (month: string) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
export const daysInMonth = days;

const MERCHANTS: Record<Exclude<CategoryId, "housing" | "subscriptions">, string[]> = {
  groceries: ["Verde Market", "Corner Grocer", "Bakker & Zn", "Fresh Lane"],
  dining: ["Café Mira", "Noodle Bar 21", "Pizzeria Lume", "Taqueria Sol"],
  transport: ["City Bikes", "Night Taxi Co.", "Railway kiosk"],
  shopping: ["Hollow Books", "Atelier Nord", "Fieldwork Outdoor", "Homeware Hub"],
  health: ["Linden Pharmacy", "Physio Point"],
  entertainment: ["Lantern Cinema", "Rooftop Sessions", "Arcade 54"],
};

/** Generate the sample ledger. Deterministic: same output every call. */
export function createTransactions(seed = 2611): Transaction[] {
  const rnd = seeded(seed);
  const list: Transaction[] = [];
  const add = (date: string, merchant: string, category: Transaction["category"], amount: number) =>
    list.push({ id: `t-${list.length + 1}`, date, merchant, category, amount });

  for (const month of MONTHS) {
    const last = month === "2026-11" ? Number(AS_OF.slice(8)) : days(month);
    const d = (day: number) => `${month}-${String(day).padStart(2, "0")}`;
    add(d(1), "Westgracht Lettings", "housing", -115_000);
    add(d(2), "Metro monthly pass", "transport", -8_900);
    if (last >= 4) add(d(4), "Lumen Energy", "housing", -rnd.int(8_600, 11_200));
    if (last >= 5) add(d(5), "Soundwave Music", "subscriptions", -1_099);
    if (last >= 7) add(d(7), "Northside Gym", "health", -3_400);
    if (last >= 12) add(d(12), "Streamly", "subscriptions", -1_399);
    if (last >= 19) add(d(19), "CloudBox storage", "subscriptions", -299);
    if (last >= 25) add(d(25), "Halden Studio payroll", "income", 324_000);

    for (let day = 1; day <= last; day++) {
      if (rnd.chance(0.42))
        add(d(day), rnd.pick(MERCHANTS.groceries), "groceries", -rnd.int(1_800, 7_400));
      // October runs hot on dining out, so one month shows an overspend.
      if (rnd.chance(month === "2026-10" ? 0.34 : 0.2)) {
        add(d(day), rnd.pick(MERCHANTS.dining), "dining", -rnd.int(1_200, 5_800));
      }
      if (rnd.chance(0.08))
        add(d(day), rnd.pick(MERCHANTS.transport), "transport", -rnd.int(600, 2_400));
      if (rnd.chance(0.07))
        add(d(day), rnd.pick(MERCHANTS.shopping), "shopping", -rnd.int(2_000, 9_000));
      if (rnd.chance(0.05))
        add(d(day), rnd.pick(MERCHANTS.entertainment), "entertainment", -rnd.int(1_200, 6_500));
      if (rnd.chance(0.03)) add(d(day), rnd.pick(MERCHANTS.health), "health", -rnd.int(800, 3_500));
    }
  }
  if (Number(AS_OF.slice(8)) >= 14) add("2026-10-14", "Fieldwork Outdoor", "shopping", -18_900);
  return list.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

/* ── Summaries ───────────────────────────────────────────────────────── */

export const inMonth = (t: Transaction, month: string) => t.date.startsWith(month);

export function summarizeMonth(transactions: readonly Transaction[], month: string) {
  const rows = transactions.filter((t) => inMonth(t, month));
  const income = rows.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const spending = -rows.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0);
  return { income, spending, net: income - spending, count: rows.length };
}

export type BudgetState = "ok" | "warning" | "over";

export interface BudgetRow {
  category: CategoryId;
  label: string;
  spent: number;
  budget: number;
  /** spent ÷ budget; Infinity when spending against a zero budget. */
  ratio: number;
  remaining: number;
  state: BudgetState;
}

export const budgetState = (spent: number, budget: number): BudgetState => {
  if (budget === 0) return spent > 0 ? "over" : "ok";
  const ratio = spent / budget;
  return ratio > 1 ? "over" : ratio >= 0.85 ? "warning" : "ok";
};

export function budgetStatus(
  transactions: readonly Transaction[],
  budgets: Budgets,
  month: string,
) {
  const rows: BudgetRow[] = CATEGORIES.map(({ id, label }) => {
    const spent = -transactions
      .filter((t) => inMonth(t, month) && t.category === id)
      .reduce((s, t) => s + t.amount, 0);
    const budget = budgets[id];
    return {
      category: id,
      label,
      spent,
      budget,
      ratio: budget === 0 ? (spent > 0 ? Number.POSITIVE_INFINITY : 0) : spent / budget,
      remaining: budget - spent,
      state: budgetState(spent, budget),
    };
  });
  const spent = rows.reduce((s, r) => s + r.spent, 0);
  const budget = rows.reduce((s, r) => s + r.budget, 0);
  return { rows, spent, budget, remaining: budget - spent, state: budgetState(spent, budget) };
}

/**
 * Cumulative spending per day of the month, and the even "pace" at which the
 * total budget would be used up exactly on the last day. Actual values stop
 * at the sample date in the current month.
 */
export function spendingPace(
  transactions: readonly Transaction[],
  budgets: Budgets,
  month: string,
  asOf = AS_OF,
) {
  const total = days(month);
  const lastDay = asOf.startsWith(month) ? Number(asOf.slice(8)) : total;
  const totalBudget = Object.values(budgets).reduce((s, b) => s + b, 0);
  const actual: number[] = [];
  let running = 0;
  for (let day = 1; day <= lastDay; day++) {
    const date = `${month}-${String(day).padStart(2, "0")}`;
    running -= transactions
      .filter((t) => t.date === date && t.amount < 0)
      .reduce((s, t) => s + t.amount, 0);
    actual.push(running);
  }
  const pace = Array.from({ length: total }, (_, i) => Math.round((totalBudget * (i + 1)) / total));
  return { days: total, lastDay, actual, pace, totalBudget };
}

/* ── Filtering ───────────────────────────────────────────────────────── */

export interface TransactionFilter {
  month: string | "all";
  category: CategoryId | "income" | "all";
  type: "all" | "in" | "out";
  search: string;
}

export const DEFAULT_TX_FILTER: TransactionFilter = {
  month: "2026-11",
  category: "all",
  type: "all",
  search: "",
};

export function filterTransactions(
  transactions: readonly Transaction[],
  filter: TransactionFilter,
) {
  const query = filter.search.trim().toLowerCase();
  return transactions
    .filter(
      (t) =>
        (filter.month === "all" || inMonth(t, filter.month)) &&
        (filter.category === "all" || t.category === filter.category) &&
        (filter.type === "all" || (filter.type === "in" ? t.amount > 0 : t.amount < 0)) &&
        (!query || t.merchant.toLowerCase().includes(query)),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

/* ── Budget management ───────────────────────────────────────────────── */

export const MAX_BUDGET = 1_000_000; // €10,000 per category

export type BudgetUpdate = { ok: true; budgets: Budgets } | { ok: false; error: string };

/** Validate a budget typed in euros ("250", "250.50") and apply it. */
export function updateBudget(budgets: Budgets, category: CategoryId, input: string): BudgetUpdate {
  const text = input.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return { ok: false, error: "Enter an amount in euros, like 250 or 250.50." };
  }
  const cents = Math.round(Number(text) * 100);
  if (cents > MAX_BUDGET) return { ok: false, error: "Budgets are limited to €10,000." };
  return { ok: true, budgets: { ...budgets, [category]: cents } };
}

export const formatEuro = (cents: number, options: { sign?: boolean; whole?: boolean } = {}) => {
  const formatted = new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: options.whole ? 0 : 2,
    maximumFractionDigits: options.whole ? 0 : 2,
  }).format(Math.abs(cents) / 100);
  if (cents < 0) return `−${formatted}`;
  return options.sign && cents > 0 ? `+${formatted}` : formatted;
};

const MONTH_LABEL = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
export const monthLabel = (month: string) => MONTH_LABEL.format(new Date(`${month}-01T00:00:00Z`));
const DAY_LABEL = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
export const dayLabel = (date: string) => DAY_LABEL.format(new Date(`${date}T00:00:00Z`));
