"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

import { clamp, compactNumber, niceTicks } from "./scale";

export interface LineSeries {
  id: string;
  label: string;
  swatch: "chart-1" | "chart-2";
  /** One value per x position. */
  values: readonly number[];
  /** Thinner, for a reference such as a budget pace. */
  reference?: boolean;
}

interface LineChartProps {
  series: readonly LineSeries[];
  /** Label per x position, e.g. "Oct 12". */
  xLabels: readonly string[];
  format: (value: number) => string;
  /** Accessible summary of the whole chart. */
  summary: string;
  unit?: string;
  height?: number;
}

const PAD = { top: 12, right: 12, bottom: 24, left: 56 };

/**
 * Line chart: 2px lines with round joins, ringed end dots, hairline gridlines,
 * one y-axis. Pointer or arrow keys move a crosshair with a tooltip listing
 * every series at that point.
 */
export function LineChart({
  series,
  xLabels,
  format,
  summary,
  unit = "",
  height = 220,
}: LineChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setWidth(Math.max(240, element.clientWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const count = xLabels.length;
  const ticks = niceTicks(Math.max(0, ...series.flatMap((s) => s.values)));
  const top = ticks.at(-1) ?? 1;
  const innerW = width - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (count <= 1 ? 0 : (i / (count - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const path = (values: readonly number[]) =>
    values.map((v, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  // Roughly one label per 72px, never colliding with the last label.
  const xTickEvery = Math.max(1, Math.ceil(count / Math.max(2, Math.floor(innerW / 72))));
  const showX = (i: number) =>
    i === count - 1 || (i % xTickEvery === 0 && x(count - 1) - x(i) >= 80);

  const onPointerMove = (clientX: number) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || count === 0) return;
    const ratio = (clientX - rect.left - PAD.left) / innerW;
    setIndex(clamp(Math.round(ratio * (count - 1)), 0, count - 1));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = index ?? count - 1;
    const next =
      event.key === "ArrowLeft"
        ? current - 1
        : event.key === "ArrowRight"
          ? current + 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? count - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    setIndex(clamp(next, 0, count - 1));
  };

  const tooltipLeft = index === null ? 0 : clamp(x(index), 90, width - 90);

  return (
    <div
      ref={ref}
      tabIndex={0}
      role="group"
      aria-label={`${summary} Use the left and right arrow keys to read values.`}
      onPointerMove={(event) => onPointerMove(event.clientX)}
      onPointerLeave={() => setIndex(null)}
      onKeyDown={onKeyDown}
      onBlur={() => setIndex(null)}
      className="relative w-full touch-pan-y"
    >
      <svg width={width} height={height} aria-hidden="true" className="block overflow-visible">
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(tick)}
              y2={y(tick)}
              className={tick === 0 ? "stroke-border-strong" : "stroke-border"}
              strokeWidth={1}
            />
            <text
              x={PAD.left - 8}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-fg-subtle font-mono text-label"
            >
              {unit}
              {compactNumber(tick)}
            </text>
          </g>
        ))}
        {xLabels.map((label, i) =>
          showX(i) ? (
            <text
              key={label}
              x={x(i)}
              y={height - 6}
              textAnchor={i === 0 ? "start" : i === count - 1 ? "end" : "middle"}
              className="fill-fg-subtle font-mono text-label"
            >
              {label}
            </text>
          ) : null,
        )}
        {index !== null && (
          <line
            x1={x(index)}
            x2={x(index)}
            y1={PAD.top}
            y2={PAD.top + innerH}
            className="stroke-border-control"
            strokeWidth={1}
          />
        )}
        {series.map((s) => (
          <path
            key={s.id}
            d={path(s.values)}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={s.reference ? 1.5 : 2}
            className={s.swatch === "chart-1" ? "stroke-chart-1" : "stroke-chart-2"}
          />
        ))}
        {series.map((s) => {
          const i = index ?? s.values.length - 1;
          const value = s.values[i]; // undefined past the end of a shorter series
          if (value === undefined) return null;
          return (
            <circle
              key={s.id}
              cx={x(i)}
              cy={y(value)}
              r={4}
              strokeWidth={2}
              className={cn(
                "stroke-surface-1",
                s.swatch === "chart-1" ? "fill-chart-1" : "fill-chart-2",
              )}
            />
          );
        })}
      </svg>
      {index !== null && (
        <div
          role="status"
          style={{ left: tooltipLeft }}
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 border border-border-strong bg-surface-1 px-3 py-2 text-body-s"
        >
          <p className="font-medium text-fg">{xLabels[index]}</p>
          {series.map((s) => (
            <p key={s.id} className="flex items-center gap-2 text-fg-muted">
              <span
                aria-hidden="true"
                className={cn("h-0.5 w-3", s.swatch === "chart-1" ? "bg-chart-1" : "bg-chart-2")}
              />
              {s.label}:{" "}
              <span className="text-fg tabular-nums">
                {s.values[index] === undefined ? "—" : format(s.values[index]!)}
              </span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
