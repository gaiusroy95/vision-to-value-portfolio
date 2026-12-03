"use client";

import { type ReactNode, useId, useState } from "react";

import { cn } from "@/lib/utils/cn";

export interface TableColumn<Row> {
  header: string;
  cell: (row: Row) => ReactNode;
  numeric?: boolean;
}

interface ChartFrameProps<Row> {
  title: string;
  /** One sentence: what the chart shows and the takeaway. Also the figure's description. */
  description?: string;
  legend?: ReactNode;
  rows: readonly Row[];
  columns: readonly TableColumn<Row>[];
  rowKey: (row: Row) => string;
  children: ReactNode;
  className?: string;
  /** Heading level for the title, so it fits the page outline. Default h3. */
  headingLevel?: 2 | 3 | 4;
}

/**
 * Chart wrapper: title, optional legend, and a "Table" toggle that shows the
 * same data as an accessible table (dataviz rule: a table view always exists).
 * Themed entirely by semantic tokens, so it follows the surrounding surface.
 */
export function ChartFrame<Row>({
  title,
  description,
  legend,
  rows,
  columns,
  rowKey,
  children,
  className,
  headingLevel = 3,
}: ChartFrameProps<Row>) {
  const Heading = `h${headingLevel}` as const;
  const [table, setTable] = useState(false);
  const id = useId();
  return (
    <figure
      aria-labelledby={`${id}-title`}
      className={cn("flex min-w-0 flex-col gap-4", className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <Heading id={`${id}-title`} className="text-body-s font-medium text-fg">
            {title}
          </Heading>
          {description && <p className="text-body-s text-fg-muted">{description}</p>}
        </div>
        <button
          type="button"
          // The label names the view you switch TO; no aria-pressed, which
          // would announce a "pressed Chart" button and read backwards.
          aria-label={`Show ${title} as a ${table ? "chart" : "table"}`}
          onClick={() => setTable((t) => !t)}
          className="min-h-11 shrink-0 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg"
        >
          {table ? "Chart" : "Table"}
        </button>
      </div>
      {legend && !table && <div className="flex flex-wrap gap-x-5 gap-y-2">{legend}</div>}
      {table ? (
        <div
          className="relative max-h-80 overflow-auto"
          tabIndex={0}
          role="region"
          aria-label={`${title}, table`}
        >
          <table className="w-full border-collapse text-body-s">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.header}
                    scope="col"
                    className={cn(
                      "border-b border-border-strong py-2 pr-4 font-mono text-label font-normal text-fg-subtle uppercase",
                      column.numeric ? "text-right" : "text-left",
                    )}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((column, i) => (
                    <td
                      key={column.header}
                      className={cn(
                        "border-b border-border py-2 pr-4 text-fg",
                        column.numeric && "text-right tabular-nums",
                        i === 0 && "text-fg-muted",
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </figure>
  );
}

/** Legend entry: a colored key beside text-token text (never colored text). */
export function LegendKey({ label, swatch }: { label: string; swatch: "chart-1" | "chart-2" }) {
  return (
    <span className="inline-flex items-center gap-2 text-body-s text-fg-muted">
      <span
        aria-hidden="true"
        className={cn("h-0.5 w-4", swatch === "chart-1" ? "bg-chart-1" : "bg-chart-2")}
      />
      {label}
    </span>
  );
}
