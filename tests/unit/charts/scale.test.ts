import { describe, expect, it } from "vitest";

import { clamp, compactNumber, niceTicks } from "@/components/charts/scale";
import { meterState } from "@/components/charts/Meter";

describe("niceTicks", () => {
  it("returns clean steps that cover the maximum", () => {
    expect(niceTicks(12_400)).toEqual([0, 5000, 10_000, 15_000]);
    expect(niceTicks(300_000)).toEqual([0, 100_000, 200_000, 300_000]);
    expect(niceTicks(9)).toEqual([0, 2.5, 5, 7.5, 10]);
    for (const max of [1, 7, 42, 999, 123_456]) {
      const ticks = niceTicks(max);
      expect(ticks[0]).toBe(0);
      expect(ticks.at(-1)!).toBeGreaterThanOrEqual(max);
      expect(ticks.length).toBeLessThanOrEqual(7);
    }
  });

  it("handles empty and invalid domains", () => {
    expect(niceTicks(0)).toEqual([0, 1]);
    expect(niceTicks(Number.NaN)).toEqual([0, 1]);
  });
});

describe("formatting helpers", () => {
  it("writes numbers in full under 10,000 and compact above", () => {
    expect(compactNumber(2500)).toBe("2,500");
    expect(compactNumber(25_000)).toBe("25K");
    expect(compactNumber(1_250_000)).toBe("1.3M");
    expect(clamp(5, 0, 3)).toBe(3);
  });

  it("maps meter ratios to severity", () => {
    expect(meterState(0.5)).toBe("ok");
    expect(meterState(0.85)).toBe("warning");
    expect(meterState(1.01)).toBe("over");
  });
});
