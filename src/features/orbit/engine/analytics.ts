import {
  type Account,
  addDays,
  type Deal,
  type Note,
  OPEN_STAGES,
  type OrbitData,
  type Owner,
  type Segment,
  STAGES,
  type StageId,
  stageOf,
  TODAY,
} from "./data";

/* ── Filtering ───────────────────────────────────────────────────────── */

export interface OrbitFilter {
  search: string;
  owner: Owner | "all";
  segment: Segment | "all";
  stage: StageId | "all";
}

export const DEFAULT_FILTER: OrbitFilter = {
  search: "",
  owner: "all",
  segment: "all",
  stage: "all",
};

/**
 * Accounts matching owner, segment and search (name, contact, industry), and
 * their deals. A stage filter keeps only deals in that stage, and only the
 * accounts that have one.
 */
export function applyFilter(data: OrbitData, filter: OrbitFilter): OrbitData {
  const query = filter.search.trim().toLowerCase();
  let accounts = data.accounts.filter(
    (a) =>
      (filter.owner === "all" || a.owner === filter.owner) &&
      (filter.segment === "all" || a.segment === filter.segment) &&
      (!query ||
        a.name.toLowerCase().includes(query) ||
        a.contact.name.toLowerCase().includes(query) ||
        a.industry.toLowerCase().includes(query)),
  );
  const ids = new Set(accounts.map((a) => a.id));
  const deals = data.deals.filter(
    (d) => ids.has(d.accountId) && (filter.stage === "all" || d.stage === filter.stage),
  );
  if (filter.stage !== "all") {
    const withDeal = new Set(deals.map((d) => d.accountId));
    accounts = accounts.filter((a) => withDeal.has(a.id));
  }
  return { accounts, deals };
}

/* ── Analytics ───────────────────────────────────────────────────────── */

export interface Analytics {
  openPipeline: number;
  openDeals: number;
  weightedForecast: number;
  /** Won ÷ (won + lost), deals closed in the last 180 days; null if none closed. */
  winRate: number | null;
  closedDeals: number;
  wonLast180: number;
  averageWon: number | null;
  byStage: { stage: StageId; label: string; count: number; value: number }[];
  /** Won value per calendar month, last 6 months including the current one. */
  wonByMonth: { month: string; label: string; value: number; count: number }[];
}

const monthKey = (isoDate: string) => isoDate.slice(0, 7);
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

export function lastMonths(count: number, today = TODAY): { key: string; label: string }[] {
  const [y, m] = today.split("-").map(Number) as [number, number];
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1 - (count - 1 - i), 1));
    return { key: date.toISOString().slice(0, 7), label: MONTH.format(date) };
  });
}

export function analyze(deals: readonly Deal[], today = TODAY): Analytics {
  const open = deals.filter((d) => (OPEN_STAGES as string[]).includes(d.stage));
  const since = addDays(today, -180);
  const closed = deals.filter((d) => d.closedAt && d.closedAt >= since && d.closedAt <= today);
  const won = closed.filter((d) => d.stage === "won");
  const months = lastMonths(6, today);
  return {
    openPipeline: open.reduce((s, d) => s + d.value, 0),
    openDeals: open.length,
    weightedForecast: Math.round(
      open.reduce((s, d) => s + d.value * stageOf(d.stage).probability, 0),
    ),
    winRate: closed.length ? won.length / closed.length : null,
    closedDeals: closed.length,
    wonLast180: won.reduce((s, d) => s + d.value, 0),
    averageWon: won.length ? Math.round(won.reduce((s, d) => s + d.value, 0) / won.length) : null,
    byStage: STAGES.map((stage) => {
      const inStage = deals.filter((d) => d.stage === stage.id);
      return {
        stage: stage.id,
        label: stage.label,
        count: inStage.length,
        value: inStage.reduce((s, d) => s + d.value, 0),
      };
    }),
    wonByMonth: months.map(({ key, label }) => {
      const inMonth = deals.filter(
        (d) => d.stage === "won" && d.closedAt && monthKey(d.closedAt) === key,
      );
      return {
        month: key,
        label,
        value: inMonth.reduce((s, d) => s + d.value, 0),
        count: inMonth.length,
      };
    }),
  };
}

/** Per-account summary for the table. */
export function accountSummary(account: Account, deals: readonly Deal[]) {
  const own = deals.filter((d) => d.accountId === account.id);
  const open = own.filter((d) => (OPEN_STAGES as string[]).includes(d.stage));
  const furthest = [...own].sort(
    (a, b) => STAGES.findIndex((s) => s.id === b.stage) - STAGES.findIndex((s) => s.id === a.stage),
  );
  const leading = open.sort((a, b) => b.value - a.value)[0] ?? furthest[0] ?? null;
  return {
    openValue: open.reduce((s, d) => s + d.value, 0),
    wonValue: own.filter((d) => d.stage === "won").reduce((s, d) => s + d.value, 0),
    dealCount: own.length,
    leadStage: leading?.stage ?? null,
  };
}

/* ── Local state updates ─────────────────────────────────────────────── */

export type OrbitAction =
  | { type: "moveDeal"; dealId: string; stage: StageId; today?: string }
  | { type: "addNote"; accountId: string; text: string; author: string; today?: string }
  | { type: "reset"; data: OrbitData };

export const NOTE_LIMIT = 500;

export function orbitReducer(data: OrbitData, action: OrbitAction): OrbitData {
  switch (action.type) {
    case "moveDeal": {
      const deal = data.deals.find((d) => d.id === action.dealId);
      if (!deal || deal.stage === action.stage) return data;
      const closing = !stageOf(action.stage).open;
      const today = action.today ?? TODAY;
      return {
        ...data,
        deals: data.deals.map((d) =>
          d.id === action.dealId
            ? {
                ...d,
                stage: action.stage,
                closedAt: closing ? today : null,
                expectedClose: closing ? today : d.closedAt ? addDays(today, 30) : d.expectedClose,
              }
            : d,
        ),
      };
    }
    case "addNote": {
      const text = action.text.trim();
      const account = data.accounts.find((a) => a.id === action.accountId);
      if (!account || !text || text.length > NOTE_LIMIT) return data;
      const note: Note = {
        id: `${account.id}-n${account.notes.length + 1}`,
        date: action.today ?? TODAY,
        author: action.author,
        text,
      };
      return {
        ...data,
        accounts: data.accounts.map((a) =>
          a.id === account.id ? { ...a, notes: [note, ...a.notes] } : a,
        ),
      };
    }
    case "reset":
      return action.data;
  }
}
