"use client";

import {
  type FormEvent,
  type RefObject,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";

import { BarList } from "@/components/charts/BarList";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { ColumnChart } from "@/components/charts/ColumnChart";
import { cn } from "@/lib/utils/cn";

import {
  accountSummary,
  analyze,
  applyFilter,
  DEFAULT_FILTER,
  NOTE_LIMIT,
  orbitReducer,
  type OrbitFilter,
} from "./engine/analytics";
import {
  type Account,
  createSampleData,
  formatCompactEuro,
  formatEuro,
  type Owner,
  OWNERS,
  type Segment,
  SEGMENTS,
  STAGES,
  type StageId,
  stageOf,
  TODAY,
} from "./engine/data";

const control =
  "min-h-11 w-full rounded-2 border border-border-control bg-surface-1 px-3 py-2 text-body-s text-fg placeholder:text-fg-subtle";
const textButton =
  "min-h-11 rounded-2 px-2 text-body-s text-accent-signal underline-offset-4 transition-feedback is-hover:underline";

type SortKey = "name" | "openValue" | "wonValue";

const ASOF = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const date = (iso: string) => ASOF.format(new Date(`${iso}T00:00:00Z`));

/**
 * Orbit — business dashboard demonstration over synthetic accounts and deals.
 * Filters, analytics and updates run on the pure engine in ./engine; changes
 * live only in this page.
 */
export function OrbitDashboard() {
  const initial = useMemo(() => createSampleData(), []);
  const [data, dispatch] = useReducer(orbitReducer, initial);
  const [filter, setFilter] = useState<OrbitFilter>(DEFAULT_FILTER);
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({
    key: "openValue",
    desc: true,
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const ids = { search: useId(), owner: useId(), segment: useId(), stage: useId() };

  const filtered = applyFilter(data, filter);
  const stats = analyze(filtered.deals);
  const filtering = JSON.stringify(filter) !== JSON.stringify(DEFAULT_FILTER);

  const rows = filtered.accounts
    .map((account) => ({ account, ...accountSummary(account, filtered.deals) }))
    .sort((a, b) => {
      const order =
        sort.key === "name"
          ? a.account.name.localeCompare(b.account.name)
          : a[sort.key] - b[sort.key];
      return sort.desc ? -order : order;
    });

  const account = data.accounts.find((a) => a.id === selected) ?? null;

  const open = (id: string) => {
    setSelected(id);
    dialogRef.current?.showModal();
  };

  const tiles = [
    {
      label: "Open pipeline",
      value: formatCompactEuro(stats.openPipeline),
      detail: `${stats.openDeals} open deals`,
    },
    {
      label: "Weighted forecast",
      value: formatCompactEuro(stats.weightedForecast),
      detail: "Value × stage probability",
    },
    {
      label: "Win rate",
      value: stats.winRate === null ? "—" : `${Math.round(stats.winRate * 100)}%`,
      detail: `${stats.closedDeals} deals closed, last 180 days`,
    },
    {
      label: "Won, last 180 days",
      value: formatCompactEuro(stats.wonLast180),
      detail:
        stats.averageWon === null
          ? "No deals won"
          : `Average ${formatCompactEuro(stats.averageWon)}`,
    },
  ];

  const header = (key: SortKey, label: string, numeric = false) => (
    <th
      scope="col"
      aria-sort={sort.key === key ? (sort.desc ? "descending" : "ascending") : undefined}
      className={cn(
        "border-b border-border-strong px-3 py-2 font-medium",
        numeric ? "text-right" : "text-left",
      )}
    >
      <button
        type="button"
        onClick={() => setSort({ key, desc: sort.key === key ? !sort.desc : key !== "name" })}
        className="inline-flex min-h-11 items-center gap-1 text-label tracking-wide text-fg-subtle uppercase transition-feedback is-hover:text-fg"
      >
        {label}
        <span aria-hidden="true">{sort.key === key ? (sort.desc ? "↓" : "↑") : ""}</span>
      </button>
    </th>
  );

  return (
    <div
      data-product="orbit"
      className="overflow-hidden rounded-2 border border-border font-product"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-1 px-4 py-3 md:px-6">
        <div className="flex items-baseline gap-3">
          <span className="text-heading-m font-semibold text-fg">Orbit</span>
          <span className="text-body-s text-fg-subtle">
            Sample workspace · data as of {date(TODAY)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            dispatch({ type: "reset", data: initial });
            setFilter(DEFAULT_FILTER);
            setAnnouncement("Sample data restored.");
          }}
          className={textButton}
        >
          Reset sample data
        </button>
      </header>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="flex flex-col gap-6 p-4 md:p-6">
        <form
          role="search"
          aria-label="Filter accounts"
          onSubmit={(e) => e.preventDefault()}
          className="grid grid-cols-2 gap-3 lg:grid-cols-5"
        >
          <div className="col-span-2 flex flex-col gap-1 lg:col-span-2">
            <label
              htmlFor={ids.search}
              className="text-label tracking-wide text-fg-subtle uppercase"
            >
              Search
            </label>
            <input
              id={ids.search}
              type="search"
              value={filter.search}
              placeholder="Account, contact or industry"
              onChange={(e) => setFilter({ ...filter, search: e.target.value })}
              className={control}
            />
          </div>
          <FilterSelect
            id={ids.owner}
            label="Owner"
            value={filter.owner}
            options={[
              { value: "all", label: "All owners" },
              ...OWNERS.map((o) => ({ value: o, label: o })),
            ]}
            onChange={(value) => setFilter({ ...filter, owner: value as Owner | "all" })}
          />
          <FilterSelect
            id={ids.segment}
            label="Segment"
            value={filter.segment}
            options={[
              { value: "all", label: "All segments" },
              ...SEGMENTS.map((s) => ({ value: s, label: s })),
            ]}
            onChange={(value) => setFilter({ ...filter, segment: value as Segment | "all" })}
          />
          <FilterSelect
            id={ids.stage}
            label="Deal stage"
            value={filter.stage}
            options={[
              { value: "all", label: "All stages" },
              ...STAGES.map((s) => ({ value: s.id, label: s.label })),
            ]}
            onChange={(value) => setFilter({ ...filter, stage: value as StageId | "all" })}
          />
        </form>
        <div className="-mt-3 flex flex-wrap items-center gap-x-4 text-body-s text-fg-muted">
          <span aria-live="polite">
            {filtered.accounts.length} of {data.accounts.length} accounts · {filtered.deals.length}{" "}
            deals
          </span>
          {filtering && (
            <button type="button" onClick={() => setFilter(DEFAULT_FILTER)} className={textButton}>
              Clear filters
            </button>
          )}
        </div>

        <dl className="grid grid-cols-2 rounded-2 border border-border bg-surface-1 lg:grid-cols-4">
          {tiles.map((tile, i) => (
            <div
              key={tile.label}
              className={cn(
                "flex flex-col gap-1 p-4",
                i % 2 === 1 && "border-l border-border",
                i >= 2 && "border-t border-border lg:border-t-0",
                i === 2 && "lg:border-l",
              )}
            >
              <dt className="text-body-s text-fg-muted">{tile.label}</dt>
              <dd className="text-heading-l font-semibold text-fg tabular-nums">{tile.value}</dd>
              <dd className="text-body-s text-fg-subtle">{tile.detail}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-6 lg:grid-cols-2">
          <ChartFrame
            headingLevel={2}
            title="Deal value by stage"
            description="All deals in the current filter. Select a stage to filter by it."
            className="rounded-2 border border-border bg-surface-1 p-4"
            rows={stats.byStage}
            rowKey={(r) => r.stage}
            columns={[
              { header: "Stage", cell: (r) => r.label },
              { header: "Deals", cell: (r) => r.count, numeric: true },
              { header: "Value", cell: (r) => formatEuro(r.value), numeric: true },
            ]}
          >
            <BarList
              data={stats.byStage.map((s) => ({
                id: s.stage,
                label: s.label,
                value: s.value,
                display: formatCompactEuro(s.value),
                detail: `${s.count} deal${s.count === 1 ? "" : "s"}, ${Math.round(stageOf(s.stage).probability * 100)}% probability`,
              }))}
              selectedId={filter.stage === "all" ? null : filter.stage}
              onSelect={(id) =>
                setFilter({ ...filter, stage: filter.stage === id ? "all" : (id as StageId) })
              }
            />
          </ChartFrame>
          <ChartFrame
            headingLevel={2}
            title="Won revenue by month"
            description="Annual contract value of deals won, by month closed."
            className="rounded-2 border border-border bg-surface-1 p-4 pb-10"
            rows={stats.wonByMonth}
            rowKey={(r) => r.month}
            columns={[
              { header: "Month", cell: (r) => r.label },
              { header: "Deals won", cell: (r) => r.count, numeric: true },
              { header: "Value", cell: (r) => formatEuro(r.value), numeric: true },
            ]}
          >
            <ColumnChart
              unit="€"
              data={stats.wonByMonth.map((m) => ({
                id: m.month,
                label: m.label,
                value: m.value,
                display: formatCompactEuro(m.value),
              }))}
            />
          </ChartFrame>
        </div>

        <section
          aria-labelledby="orbit-accounts"
          className="rounded-2 border border-border bg-surface-1"
        >
          <h2
            id="orbit-accounts"
            className="border-b border-border px-4 py-3 text-body font-semibold text-fg"
          >
            Accounts
          </h2>
          {rows.length === 0 ? (
            <p className="px-4 py-8 text-body-s text-fg-muted">No accounts match these filters.</p>
          ) : (
            <div
              className="relative overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Accounts table, scrolls sideways"
            >
              <table className="w-full min-w-media border-collapse text-body-s">
                <caption className="sr-only">
                  Accounts, sortable by name, open pipeline and won value
                </caption>
                <thead>
                  <tr>
                    {header("name", "Account")}
                    <th
                      scope="col"
                      className="border-b border-border-strong px-3 py-2 text-left text-label font-normal tracking-wide text-fg-subtle uppercase"
                    >
                      Owner
                    </th>
                    <th
                      scope="col"
                      className="border-b border-border-strong px-3 py-2 text-left text-label font-normal tracking-wide text-fg-subtle uppercase"
                    >
                      Stage
                    </th>
                    {header("openValue", "Open", true)}
                    {header("wonValue", "Won", true)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ account: a, openValue, wonValue, leadStage }) => (
                    <tr key={a.id} className="transition-feedback is-hover:bg-surface-2">
                      <td className="border-b border-border px-3 py-1">
                        <button
                          type="button"
                          onClick={() => open(a.id)}
                          className="flex min-h-11 flex-col items-start justify-center text-left"
                        >
                          <span className="font-medium text-accent-signal underline-offset-4 is-hover:underline">
                            {a.name}
                          </span>
                          <span className="text-fg-subtle">
                            {a.segment} · {a.industry}
                          </span>
                        </button>
                      </td>
                      <td className="border-b border-border px-3 py-1 text-fg-muted">{a.owner}</td>
                      <td className="border-b border-border px-3 py-1">
                        {leadStage ? <StageBadge stage={leadStage} /> : "—"}
                      </td>
                      <td className="border-b border-border px-3 py-1 text-right text-fg tabular-nums">
                        {openValue ? formatEuro(openValue) : "—"}
                      </td>
                      <td className="border-b border-border px-3 py-1 text-right text-fg tabular-nums">
                        {wonValue ? formatEuro(wonValue) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <AccountDrawer
        dialogRef={dialogRef}
        account={account}
        deals={data.deals.filter((d) => d.accountId === account?.id)}
        onClose={() => dialogRef.current?.close()}
        onMove={(dealId, stage, title) => {
          dispatch({ type: "moveDeal", dealId, stage });
          setAnnouncement(`${title} moved to ${stageOf(stage).label}. Dashboard figures updated.`);
        }}
        onNote={(text) => {
          if (!account) return;
          dispatch({ type: "addNote", accountId: account.id, text, author: "You" });
          setAnnouncement("Note added.");
        }}
      />
    </div>
  );
}

function FilterSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-label tracking-wide text-fg-subtle uppercase">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={control}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function StageBadge({ stage }: { stage: StageId }) {
  const tone =
    stage === "won" ? "text-status-live" : stage === "lost" ? "text-status-danger" : "text-fg";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-2 border border-border px-2 py-0.5 text-body-s",
        tone,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2",
          stage === "won" ? "bg-status-live" : stage === "lost" ? "bg-status-danger" : "bg-chart-1",
        )}
      />
      {stageOf(stage).label}
    </span>
  );
}

function AccountDrawer({
  dialogRef,
  account,
  deals,
  onClose,
  onMove,
  onNote,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  account: Account | null;
  deals: {
    id: string;
    title: string;
    stage: StageId;
    value: number;
    expectedClose: string;
    closedAt: string | null;
  }[];
  onClose: () => void;
  onMove: (dealId: string, stage: StageId, title: string) => void;
  onNote: (text: string) => void;
}) {
  const [note, setNote] = useState("");
  const noteId = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    onNote(note);
    setNote("");
  };
  return (
    <dialog
      ref={dialogRef}
      data-product="orbit"
      aria-labelledby="orbit-account-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClose={() => setNote("")}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-media border-l border-border p-0 font-product backdrop:bg-fg/40"
    >
      {account && (
        <div className="flex flex-col gap-6 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 id="orbit-account-title" className="text-heading-l font-semibold text-fg">
                {account.name}
              </h2>
              <p className="text-body-s text-fg-muted">
                {account.industry} · {account.segment} · {account.country}
              </p>
            </div>
            <button type="button" onClick={onClose} className={textButton}>
              Close
            </button>
          </div>

          <dl className="grid grid-cols-2 gap-4 rounded-2 border border-border bg-surface-1 p-4 text-body-s">
            <div>
              <dt className="text-fg-subtle">Owner</dt>
              <dd className="text-fg">{account.owner}</dd>
            </div>
            <div>
              <dt className="text-fg-subtle">Customer since</dt>
              <dd className="text-fg">{date(account.since)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-fg-subtle">Primary contact</dt>
              <dd className="text-fg">
                {account.contact.name}, {account.contact.role}
              </dd>
              <dd className="text-fg-muted">{account.contact.email}</dd>
            </div>
          </dl>

          <section aria-labelledby="orbit-deals" className="flex flex-col gap-3">
            <h3 id="orbit-deals" className="text-body font-semibold text-fg">
              Deals
            </h3>
            <ul role="list" className="flex flex-col gap-3">
              {deals.map((deal) => (
                <li
                  key={deal.id}
                  className="flex flex-wrap items-end justify-between gap-3 rounded-2 border border-border bg-surface-1 p-3"
                >
                  <div className="flex flex-col gap-1">
                    <span className="text-body-s font-medium text-fg">{deal.title}</span>
                    <span className="text-body-s text-fg-muted tabular-nums">
                      {formatEuro(deal.value)} ·{" "}
                      {deal.closedAt
                        ? `closed ${date(deal.closedAt)}`
                        : `expected ${date(deal.expectedClose)}`}
                    </span>
                  </div>
                  <label className="flex flex-col gap-1 text-label tracking-wide text-fg-subtle uppercase">
                    Stage
                    <select
                      value={deal.stage}
                      aria-label={`Stage of ${deal.title}`}
                      onChange={(e) => onMove(deal.id, e.target.value as StageId, deal.title)}
                      className={cn(control, "w-40 normal-case")}
                    >
                      {STAGES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="orbit-notes" className="flex flex-col gap-3">
            <h3 id="orbit-notes" className="text-body font-semibold text-fg">
              Notes
            </h3>
            <form onSubmit={submit} className="flex flex-col gap-2">
              <label htmlFor={noteId} className="text-body-s text-fg">
                Add a note
              </label>
              <textarea
                id={noteId}
                rows={3}
                maxLength={NOTE_LIMIT}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                aria-describedby={`${noteId}-count`}
                className={cn(control, "resize-y")}
              />
              <div className="flex items-center justify-between gap-3">
                <span id={`${noteId}-count`} className="text-body-s text-fg-subtle">
                  {note.length}/{NOTE_LIMIT}
                </span>
                <button
                  type="submit"
                  disabled={!note.trim()}
                  className="min-h-11 rounded-2 bg-accent-value px-4 text-body-s font-medium text-on-value transition-feedback is-hover:bg-accent-value-hover is-disabled:opacity-40"
                >
                  Save note
                </button>
              </div>
            </form>
            <ol role="list" className="flex flex-col gap-3">
              {account.notes.map((n) => (
                <li key={n.id} className="border-l-2 border-border-strong pl-3">
                  <p className="text-body-s text-fg">{n.text}</p>
                  <p className="text-body-s text-fg-subtle">
                    {n.author} · {date(n.date)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </dialog>
  );
}
