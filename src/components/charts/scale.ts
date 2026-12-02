/** Small, dependency-free scale helpers for the chart components. */

/** "Nice" axis maximum and ticks: 0 and 4–6 clean steps (1, 2, 2.5, 5 × 10ⁿ). */
export function niceTicks(max: number, target = 4): number[] {
  if (!Number.isFinite(max) || max <= 0) return [0, 1];
  const raw = max / target;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? 10 * magnitude;
  const ticks: number[] = [];
  for (let value = 0; value < max + step * 0.999; value += step) {
    ticks.push(Math.round(value * 1e6) / 1e6);
  }
  return ticks;
}

/** Compact tick labels: full numbers under 10,000, then 10K, 1.2M… */
export function compactNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)}M`;
  if (abs >= 10_000) return `${trim(value / 1_000)}K`;
  return value.toLocaleString("en-GB", { maximumFractionDigits: 0 });
}

const trim = (n: number) => (Math.round(n * 10) / 10).toString();

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
