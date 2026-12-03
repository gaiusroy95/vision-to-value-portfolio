"use client";

import { useState } from "react";

import { cn } from "@/lib/utils/cn";

import { compactNumber, niceTicks } from "./scale";

export interface ColumnDatum {
  id: string;
  label: string;
  value: number;
  display: string;
}

/**
 * Columns over time, one hue (`chart-1`): ≤ 24px wide, 4px rounded cap,
 * square at the baseline, hairline gridlines. Only the last column is
 * labelled; every column has a hover/focus tooltip, and the table view has all.
 */
export function ColumnChart({ data, unit = "" }: { data: readonly ColumnDatum[]; unit?: string }) {
  const [active, setActive] = useState<string | null>(null);
  const ticks = niceTicks(Math.max(0, ...data.map((d) => d.value)));
  const top = ticks.at(-1) ?? 1;
  const last = data.at(-1)?.id;

  return (
    <div className="flex gap-3">
      <div aria-hidden="true" className="relative h-48 w-10 shrink-0">
        {ticks.map((tick) => (
          <span
            key={tick}
            style={{ bottom: `${(tick / top) * 100}%` }}
            className="absolute right-0 translate-y-1/2 font-mono text-label text-fg-subtle"
          >
            {unit}
            {compactNumber(tick)}
          </span>
        ))}
      </div>
      <div className="relative h-48 min-w-0 flex-1">
        {ticks.map((tick) => (
          <span
            key={tick}
            aria-hidden="true"
            style={{ bottom: `${(tick / top) * 100}%` }}
            className={cn("absolute inset-x-0 h-px", tick === 0 ? "bg-border-strong" : "bg-border")}
          />
        ))}
        <ol role="list" className="absolute inset-0 flex items-end justify-around gap-0.5">
          {data.map((datum) => {
            const shown = active === datum.id;
            return (
              <li key={datum.id} className="relative flex h-full flex-1">
                {/* Focus/hover target is the full column, so a zero value still
                    has a visible, reachable target; the bar is the mark inside. */}
                <span
                  role="img"
                  tabIndex={0}
                  aria-label={`${datum.label}: ${datum.display}`}
                  onMouseEnter={() => setActive(datum.id)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(datum.id)}
                  onBlur={() => setActive(null)}
                  className="flex size-full items-end justify-center"
                >
                  <span
                    aria-hidden="true"
                    style={{ height: `${(datum.value / top) * 100}%` }}
                    className={cn(
                      "relative w-6 max-w-full rounded-t-2 bg-chart-1 transition-state",
                      shown && "opacity-80",
                    )}
                  >
                    {(datum.id === last || shown) && datum.value > 0 && (
                      <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-label whitespace-nowrap text-fg tabular-nums">
                        {datum.display}
                      </span>
                    )}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
        <ol
          role="list"
          aria-hidden="true"
          className="absolute inset-x-0 top-full mt-2 flex justify-around gap-0.5"
        >
          {data.map((datum) => (
            <li key={datum.id} className="flex-1 text-center font-mono text-label text-fg-subtle">
              {datum.label}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
