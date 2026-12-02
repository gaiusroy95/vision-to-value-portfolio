"use client";

import { type FormEvent, useId, useMemo, useState } from "react";

import { BarList } from "@/components/charts/BarList";
import { ChartFrame, LegendKey } from "@/components/charts/ChartFrame";
import { LineChart } from "@/components/charts/LineChart";
import { Meter } from "@/components/charts/Meter";
import { cn } from "@/lib/utils/cn";

import {
  AS_OF,
  type BudgetRow,
  type Budgets,
  budgetStatus,
  CATEGORIES,
  type CategoryId,
  categoryLabel,
  createTransactions,
  dayLabel,
  DEFAULT_BUDGETS,
  filterTransactions,
  formatEuro,
  type Month,
  monthLabel,
  MONTHS,
  spendingPace,
  summarizeMonth,
  type Transaction,
  type TransactionFilter,
  updateBudget,
} from "./engine/finance";

type Tab = "overview" | "transactions" | "budgets";

const card = "flex flex-col gap-4 rounded-3 border border-border bg-surface-1 p-4";
const control =
  "min-h-11 w-full rounded-2 border border-border-control bg-bg px-3 py-2 text-body-s text-fg placeholder:text-fg-subtle";
const textButton =
  "min-h-11 px-1 text-body-s text-accent-signal underline-offset-4 transition-feedback is-hover:underline";

/**
 * Finora — mobile-first personal finance demonstration. A phone-width app on
 * every screen size; all data is synthetic and every change stays in the page.
 */
export function FinoraApp() {
  const transactions = useMemo(() => createTransactions(), []);
  const [month, setMonth] = useState<Month>("2026-11");
  const [tab, setTab] = useState<Tab>("overview");
  const [budgets, setBudgets] = useState<Budgets>(DEFAULT_BUDGETS);
  const [filter, setFilter] = useState<Omit<TransactionFilter, "month">>({
    category: "all",
    type: "all",
    search: "",
  });
  const [announcement, setAnnouncement] = useState("");

  const index = MONTHS.indexOf(month);
  const status = budgetStatus(transactions, budgets, month);

  const changeMonth = (next: Month) => {
    setMonth(next);
    setAnnouncement(`Showing ${monthLabel(next)}.`);
  };

  return (
    <div
      data-product="finora"
      className="mx-auto flex w-full max-w-figure flex-col overflow-hidden rounded-3 border border-border font-sans"
    >
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <span className="font-product text-heading-m font-medium text-fg">Finora</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            disabled={index === 0}
            onClick={() => changeMonth(MONTHS[index - 1]!)}
            className="flex size-11 items-center justify-center rounded-2 text-fg transition-feedback is-hover:bg-surface-2 is-disabled:opacity-30"
          >
            ‹
          </button>
          <span
            className="min-w-32 text-center font-product text-body-s text-fg"
            aria-live="polite"
          >
            {monthLabel(month)}
          </span>
          <button
            type="button"
            aria-label="Next month"
            disabled={index === MONTHS.length - 1}
            onClick={() => changeMonth(MONTHS[index + 1]!)}
            className="flex size-11 items-center justify-center rounded-2 text-fg transition-feedback is-hover:bg-surface-2 is-disabled:opacity-30"
          >
            ›
          </button>
        </div>
      </header>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="flex flex-col gap-4 p-4">
        {tab === "overview" && (
          <Overview
            transactions={transactions}
            month={month}
            budgets={budgets}
            status={status}
            onSeeAll={() => setTab("transactions")}
          />
        )}
        {tab === "transactions" && (
          <Transactions
            transactions={transactions}
            month={month}
            filter={filter}
            onFilter={setFilter}
          />
        )}
        {tab === "budgets" && (
          <BudgetsView
            status={status}
            month={month}
            budgets={budgets}
            onSave={(next, label) => {
              setBudgets(next);
              setAnnouncement(`${label} budget saved.`);
            }}
            onReset={() => {
              setBudgets(DEFAULT_BUDGETS);
              setAnnouncement("Budgets reset to the sample values.");
            }}
          />
        )}
      </div>

      <nav
        aria-label="Finora sections"
        className="sticky bottom-0 border-t border-border bg-surface-1"
      >
        <ul role="list" className="grid grid-cols-3">
          {(
            [
              ["overview", "Overview"],
              ["transactions", "Transactions"],
              ["budgets", "Budgets"],
            ] as const
          ).map(([id, label]) => (
            <li key={id}>
              <button
                type="button"
                aria-current={tab === id ? "page" : undefined}
                onClick={() => setTab(id)}
                className={cn(
                  "flex min-h-14 w-full flex-col items-center justify-center gap-1 text-body-s transition-feedback",
                  tab === id ? "text-fg" : "text-fg-subtle is-hover:text-fg",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("h-0.5 w-6 rounded-2 bg-accent-value", tab !== id && "opacity-0")}
                />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/* ── Overview ────────────────────────────────────────────────────────── */

function Overview({
  transactions,
  month,
  budgets,
  status,
  onSeeAll,
}: {
  transactions: Transaction[];
  month: Month;
  budgets: Budgets;
  status: ReturnType<typeof budgetStatus>;
  onSeeAll: () => void;
}) {
  const summary = summarizeMonth(transactions, month);
  const pace = spendingPace(transactions, budgets, month);
  const partial = pace.lastDay < pace.days;
  const expectedNow = pace.pace[pace.lastDay - 1] ?? 0;
  const ahead = (pace.actual.at(-1) ?? 0) - expectedNow;
  const recent = filterTransactions(transactions, {
    month,
    category: "all",
    type: "all",
    search: "",
  }).slice(0, 5);
  const byCategory = [...status.rows].sort((a, b) => b.spent - a.spent);

  return (
    <>
      <section aria-labelledby="finora-spent" className={card}>
        <h2 id="finora-spent" className="text-body-s text-fg-muted">
          Spent in {monthLabel(month)}
          {partial ? `, to ${dayLabel(AS_OF)}` : ""}
        </h2>
        <p className="font-product text-display-m text-fg tabular-nums">
          {formatEuro(status.spent)}
        </p>
        <Meter
          ratio={status.budget ? status.spent / status.budget : 0}
          label="Monthly budget used"
        />
        <p className="text-body-s text-fg-muted">
          {status.remaining >= 0
            ? `${formatEuro(status.remaining)} left of ${formatEuro(status.budget, { whole: true })}`
            : `${formatEuro(-status.remaining)} over a ${formatEuro(status.budget, { whole: true })} budget`}
          {partial ? ` · day ${pace.lastDay} of ${pace.days}` : ""}
        </p>
        <dl className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-body-s">
          <div>
            <dt className="text-fg-subtle">Money in</dt>
            <dd className="font-product text-body text-fg tabular-nums">
              {formatEuro(summary.income)}
            </dd>
          </div>
          <div>
            <dt className="text-fg-subtle">Net</dt>
            <dd className="font-product text-body text-fg tabular-nums">
              {formatEuro(summary.net, { sign: true })}
            </dd>
          </div>
        </dl>
      </section>

      <section className={card} aria-label="Spending against budget pace">
        <ChartFrame
          title="Spending vs budget pace"
          description={
            partial
              ? `${formatEuro(Math.abs(ahead), { whole: true })} ${ahead > 0 ? "ahead of" : "behind"} an even pace on day ${pace.lastDay}.`
              : `Month ended ${(pace.actual.at(-1) ?? 0) > pace.totalBudget ? "over" : "within"} budget.`
          }
          legend={
            <>
              <LegendKey label="Spent so far" swatch="chart-1" />
              <LegendKey label="Even budget pace" swatch="chart-2" />
            </>
          }
          rows={pace.pace.map((p, i) => ({ day: i + 1, pace: p, actual: pace.actual[i] }))}
          rowKey={(r) => String(r.day)}
          columns={[
            { header: "Day", cell: (r) => r.day },
            {
              header: "Spent",
              cell: (r) => (r.actual === undefined ? "—" : formatEuro(r.actual)),
              numeric: true,
            },
            { header: "Pace", cell: (r) => formatEuro(r.pace), numeric: true },
          ]}
        >
          <LineChart
            height={200}
            unit="€"
            series={[
              {
                id: "pace",
                label: "Even budget pace",
                swatch: "chart-2",
                values: pace.pace.map((v) => v / 100),
                reference: true,
              },
              {
                id: "actual",
                label: "Spent so far",
                swatch: "chart-1",
                values: pace.actual.map((v) => v / 100),
              },
            ]}
            xLabels={pace.pace.map((_, i) =>
              dayLabel(`${month}-${String(i + 1).padStart(2, "0")}`),
            )}
            format={(v) => formatEuro(Math.round(v * 100), { whole: true })}
            summary={`Cumulative spending in ${monthLabel(month)} compared with an even pace to a ${formatEuro(pace.totalBudget, { whole: true })} budget.`}
          />
        </ChartFrame>
      </section>

      <section className={card} aria-label="Spending by category">
        <ChartFrame
          title="By category"
          description="Bars show spending; the line marks each budget."
          rows={byCategory}
          rowKey={(r) => r.category}
          columns={[
            { header: "Category", cell: (r) => r.label },
            { header: "Spent", cell: (r) => formatEuro(r.spent), numeric: true },
            { header: "Budget", cell: (r) => formatEuro(r.budget), numeric: true },
          ]}
        >
          <BarList
            data={byCategory.map((r) => ({
              id: r.category,
              label: r.label,
              value: r.spent,
              display: formatEuro(r.spent, { whole: true }),
              marker: r.budget,
              markerLabel: `budget ${formatEuro(r.budget, { whole: true })}`,
              detail: r.state === "over" ? "over budget" : undefined,
            }))}
          />
        </ChartFrame>
      </section>

      <section aria-labelledby="finora-recent" className={card}>
        <div className="flex items-center justify-between">
          <h2 id="finora-recent" className="text-body-s font-medium text-fg">
            Recent
          </h2>
          <button type="button" onClick={onSeeAll} className={textButton}>
            See all
          </button>
        </div>
        <TransactionList items={recent} grouped={false} />
      </section>
    </>
  );
}

/* ── Transactions ────────────────────────────────────────────────────── */

function Transactions({
  transactions,
  month,
  filter,
  onFilter,
}: {
  transactions: Transaction[];
  month: Month;
  filter: Omit<TransactionFilter, "month">;
  onFilter: (filter: Omit<TransactionFilter, "month">) => void;
}) {
  const ids = { search: useId(), category: useId() };
  const items = filterTransactions(transactions, { ...filter, month });
  const moneyIn = items.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const moneyOut = -items.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0);

  return (
    <section aria-labelledby="finora-transactions" className="flex flex-col gap-4">
      <h2 id="finora-transactions" className="font-product text-heading-m text-fg">
        Transactions
      </h2>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={ids.search} className="text-body-s text-fg-muted">
            Search merchants
          </label>
          <input
            id={ids.search}
            type="search"
            value={filter.search}
            onChange={(e) => onFilter({ ...filter, search: e.target.value })}
            className={control}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={ids.category} className="text-body-s text-fg-muted">
            Category
          </label>
          <select
            id={ids.category}
            value={filter.category}
            onChange={(e) =>
              onFilter({ ...filter, category: e.target.value as TransactionFilter["category"] })
            }
            className={control}
          >
            <option value="all">All categories</option>
            <option value="income">Income</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-body-s text-fg-muted">Show</legend>
          <div className="grid grid-cols-3 rounded-2 border border-border-control p-0.5">
            {(
              [
                ["all", "All"],
                ["out", "Money out"],
                ["in", "Money in"],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center justify-center rounded-2 text-body-s transition-feedback has-focus-visible:outline-2 has-focus-visible:outline-focus",
                  filter.type === value ? "bg-surface-2 text-fg" : "text-fg-muted",
                )}
              >
                <input
                  type="radio"
                  name="finora-type"
                  value={value}
                  checked={filter.type === value}
                  onChange={() => onFilter({ ...filter, type: value })}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <p className="text-body-s text-fg-muted" aria-live="polite">
        {items.length} transaction{items.length === 1 ? "" : "s"} · in {formatEuro(moneyIn)} · out{" "}
        {formatEuro(moneyOut)}
      </p>
      {items.length === 0 ? (
        <p className="rounded-3 border border-border p-4 text-body-s text-fg-muted">
          No transactions match. Try another category or clear the search.
        </p>
      ) : (
        <TransactionList items={items} grouped />
      )}
    </section>
  );
}

function TransactionList({ items, grouped }: { items: Transaction[]; grouped: boolean }) {
  const groups = grouped
    ? [...new Set(items.map((t) => t.date))].map((date) => ({
        date,
        items: items.filter((t) => t.date === date),
      }))
    : [{ date: null as string | null, items }];
  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.date ?? "all"} className="flex flex-col">
          {group.date && (
            <h3 className="pb-1 text-label tracking-wide text-fg-subtle uppercase">
              {dayLabel(group.date)}
            </h3>
          )}
          <ul role="list" className="flex flex-col">
            {group.items.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-b-0"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-body-s text-fg">{t.merchant}</span>
                  <span className="text-body-s text-fg-subtle">
                    {categoryLabel(t.category)}
                    {group.date ? "" : ` · ${dayLabel(t.date)}`}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 font-product text-body-s tabular-nums",
                    t.amount > 0 ? "text-status-live" : "text-fg",
                  )}
                >
                  {formatEuro(t.amount, { sign: true })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* ── Budgets ─────────────────────────────────────────────────────────── */

function BudgetsView({
  status,
  month,
  budgets,
  onSave,
  onReset,
}: {
  status: ReturnType<typeof budgetStatus>;
  month: Month;
  budgets: Budgets;
  onSave: (budgets: Budgets, label: string) => void;
  onReset: () => void;
}) {
  const [editing, setEditing] = useState<CategoryId | null>(null);
  const changed = JSON.stringify(budgets) !== JSON.stringify(DEFAULT_BUDGETS);
  return (
    <section aria-labelledby="finora-budgets" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="finora-budgets" className="font-product text-heading-m text-fg">
          Budgets
        </h2>
        {changed && (
          <button type="button" onClick={onReset} className={textButton}>
            Reset
          </button>
        )}
      </div>
      <div className={card}>
        <p className="text-body-s text-fg-muted">
          {monthLabel(month)}: {formatEuro(status.spent, { whole: true })} of{" "}
          {formatEuro(status.budget, { whole: true })}
        </p>
        <Meter
          ratio={status.budget ? status.spent / status.budget : 0}
          label={`Total budget used in ${monthLabel(month)}`}
        />
      </div>
      <ul role="list" className="flex flex-col gap-3">
        {status.rows.map((row) => (
          <BudgetItem
            key={row.category}
            row={row}
            editing={editing === row.category}
            onEdit={() => setEditing(row.category)}
            onCancel={() => setEditing(null)}
            onSave={(input) => {
              const result = updateBudget(budgets, row.category, input);
              if (!result.ok) return result.error;
              onSave(result.budgets, row.label);
              setEditing(null);
              return null;
            }}
          />
        ))}
      </ul>
      <p className="text-body-s text-fg-subtle">
        Budgets apply to every month. Changes stay in this page.
      </p>
    </section>
  );
}

function BudgetItem({
  row,
  editing,
  onEdit,
  onCancel,
  onSave,
}: {
  row: BudgetRow;
  editing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (input: string) => string | null;
}) {
  const [value, setValue] = useState(String(row.budget / 100));
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(onSave(value));
  };
  const stateText =
    row.state === "over"
      ? `${formatEuro(-row.remaining)} over`
      : row.state === "warning"
        ? `${formatEuro(row.remaining)} left · close to the limit`
        : `${formatEuro(row.remaining)} left`;

  return (
    <li className={card}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-body-s font-medium text-fg">{row.label}</h3>
        <span className="font-product text-body-s text-fg tabular-nums">
          {formatEuro(row.spent, { whole: true })} / {formatEuro(row.budget, { whole: true })}
        </span>
      </div>
      <Meter
        ratio={row.budget ? row.spent / row.budget : row.spent > 0 ? 2 : 0}
        label={`${row.label} budget used`}
      />
      <div className="flex items-center justify-between gap-3">
        <span
          className={cn(
            "text-body-s",
            row.state === "over"
              ? "text-status-danger"
              : row.state === "warning"
                ? "text-status-warning"
                : "text-fg-muted",
          )}
        >
          {stateText}
        </span>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setValue(String(row.budget / 100));
              setError(null);
              onEdit();
            }}
            aria-label={`Edit ${row.label} budget`}
            className={textButton}
          >
            Edit
          </button>
        )}
      </div>
      {editing && (
        <form onSubmit={submit} className="flex flex-col gap-2 border-t border-border pt-3">
          <label htmlFor={id} className="text-body-s text-fg">
            Monthly budget for {row.label} (€)
          </label>
          <div className="flex gap-2">
            <input
              id={id}
              inputMode="decimal"
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className={cn(control, error && "border-status-danger")}
              autoFocus
            />
            <button
              type="submit"
              className="min-h-11 shrink-0 rounded-2 bg-accent-value px-4 text-body-s font-medium text-on-value transition-feedback is-hover:bg-accent-value-hover"
            >
              Save
            </button>
          </div>
          {error && (
            <p id={`${id}-error`} className="text-body-s text-status-danger">
              {error}
            </p>
          )}
          <button type="button" onClick={onCancel} className={cn(textButton, "self-start")}>
            Cancel
          </button>
        </form>
      )}
    </li>
  );
}
