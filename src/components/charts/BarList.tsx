"use client";

import { useState } from "react";

import { cn } from "@/lib/utils/cn";

export interface BarDatum {
  id: string;
  label: string;
  value: number;
  /** Formatted value shown at the bar tip and in the tooltip. */
  display: string;
  /** Optional extra tooltip line, e.g. "12 deals". */
  detail?: string;
  /** Optional marker (e.g. a budget) drawn as a tick on the track. */
  marker?: number;
  markerLabel?: string;
}

interface BarListProps {
  data: readonly BarDatum[];
  /** Domain maximum; defaults to the largest value or marker. */
  max?: number;
  onSelect?: (id: string) => void;
  selectedId?: string | null;
}

/**
 * Horizontal bars, one hue (`chart-1`): ≤ 24px thick, square at the baseline,
 * 4px rounded data end, value at the tip. Hover (or focus, when selectable)
 * shows a tooltip; the same details are always in the chart's table view.
 */
export function BarList({ data, max, onSelect, selectedId }: BarListProps) {
  const [active, setActive] = useState<string | null>(null);
  const domain = max ?? Math.max(1, ...data.map((d) => Math.max(d.value, d.marker ?? 0)));

  return (
    <ul role="list" className="flex flex-col gap-3">
      {data.map((datum) => {
        const width = Math.max(0, Math.min(100, (datum.value / domain) * 100));
        const marker =
          datum.marker !== undefined ? Math.min(100, (datum.marker / domain) * 100) : null;
        const shown = active === datum.id;
        const selected = selectedId === datum.id;
        const Tag = onSelect ? "button" : "div";
        return (
          <li key={datum.id}>
            <Tag
              {...(onSelect
                ? {
                    type: "button" as const,
                    onClick: () => onSelect(datum.id),
                    "aria-pressed": selected,
                    "aria-label": `${datum.label}: ${datum.display}${datum.detail ? `, ${datum.detail}` : ""}${datum.markerLabel ? `, ${datum.markerLabel}` : ""}`,
                  }
                : {})}
              onMouseEnter={() => setActive(datum.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(datum.id)}
              onBlur={() => setActive(null)}
              className={cn(
                "group/bar relative flex w-full items-center gap-3 text-left",
                onSelect && "cursor-pointer",
              )}
            >
              <span
                className={cn(
                  "w-28 shrink-0 truncate text-body-s sm:w-40",
                  selected ? "font-medium text-fg" : "text-fg-muted",
                )}
              >
                {datum.label}
              </span>
              <span className="relative flex h-6 min-w-0 flex-1 items-center gap-2">
                <span className="relative h-full flex-1">
                  <span
                    aria-hidden="true"
                    style={{ width: `${width}%` }}
                    className={cn(
                      "absolute inset-y-0 left-0 rounded-r-2 bg-chart-1 transition-state",
                      (shown || selected) && "opacity-80",
                    )}
                  />
                  {marker !== null && (
                    <span
                      aria-hidden="true"
                      style={{ left: `${marker}%` }}
                      className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-fg"
                    />
                  )}
                </span>
                <span className="w-20 shrink-0 text-right text-body-s text-fg tabular-nums">
                  {datum.display}
                </span>
              </span>
              {shown && (datum.detail || datum.markerLabel) && (
                <span
                  role="presentation"
                  className="pointer-events-none absolute top-full right-0 z-10 mt-1 border border-border-strong bg-surface-1 px-3 py-2 text-body-s text-fg"
                >
                  <span className="block font-medium">{datum.label}</span>
                  <span className="block text-fg-muted">
                    {[datum.display, datum.detail, datum.markerLabel].filter(Boolean).join(" · ")}
                  </span>
                </span>
              )}
            </Tag>
          </li>
        );
      })}
    </ul>
  );
}
