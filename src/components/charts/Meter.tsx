import { cn } from "@/lib/utils/cn";

export type MeterState = "ok" | "warning" | "over";

/** Severity from a used/limit ratio: under 85% ok, up to 100% warning, above that over. */
export const meterState = (ratio: number): MeterState =>
  ratio > 1 ? "over" : ratio >= 0.85 ? "warning" : "ok";

const FILL: Record<MeterState, string> = {
  ok: "bg-chart-1",
  warning: "bg-status-warning",
  over: "bg-status-danger",
};

/**
 * Meter (dataviz "figure"): the fill carries severity, the unfilled track is a
 * quiet surface step. Thin (8px), fully rounded ends. Always paired with a
 * visible text value at the call site, so state is never color alone.
 */
export function Meter({ ratio, label }: { ratio: number; label: string }) {
  const state = meterState(ratio);
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, Math.round(ratio * 100))}
      aria-valuetext={`${Math.round(ratio * 100)}%${state === "over" ? ", over budget" : state === "warning" ? ", close to the limit" : ""}`}
      className="block h-2 w-full overflow-hidden rounded-2 bg-surface-2"
    >
      <span
        style={{ width: `${Math.min(100, Math.max(0, ratio * 100))}%` }}
        className={cn("block h-full rounded-2 transition-state", FILL[state])}
      />
    </span>
  );
}
