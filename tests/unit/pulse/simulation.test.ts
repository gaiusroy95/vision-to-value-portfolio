import { describe, expect, it } from "vitest";

import {
  createPulse,
  currentSamples,
  deriveHealth,
  HISTORY,
  OPEN_AFTER,
  pulseReducer,
  RESOLVE_AFTER,
  sampleTick,
  SERVICES,
  type PulseState,
} from "@/features/pulse/engine/simulation";

const run = (state: PulseState, ticks: number) => {
  let s = state;
  for (let i = 0; i < ticks; i++) s = pulseReducer(s, { type: "tick" });
  return s;
};

describe("baseline", () => {
  it("is deterministic and reproducible per tick", () => {
    expect(createPulse()).toEqual(createPulse());
    expect(sampleTick(7, 42, {})).toEqual(sampleTick(7, 42, {}));
    expect(sampleTick(7, 42, {})).not.toEqual(sampleTick(8, 42, {}));
  });

  it("stays healthy for ten simulated minutes without faults", () => {
    const state = run(createPulse(), 600);
    for (const spec of SERVICES) {
      expect(
        state.history[spec.id].every((s) => s.health === "healthy"),
        spec.id,
      ).toBe(true);
    }
    expect(state.incidents).toEqual([]);
  });

  it("keeps a bounded history", () => {
    const state = run(createPulse(), 200);
    for (const spec of SERVICES) expect(state.history[spec.id]).toHaveLength(HISTORY);
    expect(state.tick).toBe(260);
  });

  it("derives health from thresholds", () => {
    expect(deriveHealth(120, 0.005)).toBe("healthy");
    expect(deriveHealth(301, 0.005)).toBe("degraded");
    expect(deriveHealth(120, 0.03)).toBe("degraded");
    expect(deriveHealth(120, 0.25)).toBe("down");
  });
});

describe("faults and propagation", () => {
  it("takes a service down on outage and degrades the services that call it", () => {
    const state = run(
      pulseReducer(createPulse(), { type: "inject", service: "payments", fault: "outage" }),
      1,
    );
    const now = currentSamples(state);
    expect(now.payments).toMatchObject({ health: "down", errorRate: 1 });
    expect(now.orders.health).not.toBe("healthy"); // half its requests call payments
    expect(now.gateway.errorRate).toBeGreaterThan(now.auth.errorRate);
    expect(now.database.health).toBe("healthy"); // unaffected: not a caller
  });

  it("turns a latency fault into a degraded state through p95", () => {
    const state = run(
      pulseReducer(createPulse(), { type: "inject", service: "database", fault: "latency" }),
      1,
    );
    const now = currentSamples(state);
    expect(now.database.p95).toBeGreaterThan(100);
    expect(now.search.p95).toBeGreaterThan(createPulse().history.search.at(-1)!.p95);
  });

  it("records injections and ignores duplicate injections", () => {
    const once = pulseReducer(createPulse(), {
      type: "inject",
      service: "search",
      fault: "errors",
    });
    expect(once.events[0]).toMatchObject({ kind: "fault", service: "search", fault: "errors" });
    expect(pulseReducer(once, { type: "inject", service: "search", fault: "errors" })).toBe(once);
  });
});

describe("incidents", () => {
  it(`opens after ${OPEN_AFTER} unhealthy ticks and resolves after ${RESOLVE_AFTER} healthy ones`, () => {
    let state = pulseReducer(createPulse(), { type: "inject", service: "search", fault: "errors" });
    state = run(state, OPEN_AFTER - 1);
    expect(state.incidents).toEqual([]); // one noisy tick doesn't page anyone

    state = run(state, 1);
    expect(state.incidents.filter((i) => i.service === "search")).toHaveLength(1);
    const incident = state.incidents.find((i) => i.service === "search")!;
    expect(incident).toMatchObject({ resolvedAt: null, worst: "degraded" });
    expect(
      state.events.some((e) => e.kind === "incident-opened" && e.incident === incident.id),
    ).toBe(true);

    state = run(pulseReducer(state, { type: "clear", service: "search" }), RESOLVE_AFTER - 1);
    expect(state.incidents.find((i) => i.id === incident.id)?.resolvedAt).toBeNull();
    state = run(state, 1);
    const resolved = state.incidents.find((i) => i.id === incident.id)!;
    expect(resolved.resolvedAt).not.toBeNull();
    const event = state.events.find(
      (e) => e.kind === "incident-resolved" && e.incident === incident.id,
    );
    expect(event).toMatchObject({
      incident: incident.id,
      duration: resolved.resolvedAt! - resolved.openedAt,
    });
  });

  it("escalates severity and opens dependent incidents for an outage", () => {
    const state = run(
      pulseReducer(createPulse(), { type: "inject", service: "payments", fault: "outage" }),
      5,
    );
    expect(state.incidents.find((i) => i.service === "payments")).toMatchObject({ worst: "down" });
    expect(state.incidents.some((i) => i.service === "orders")).toBe(true);
  });

  it("clears all faults and resets to the initial state", () => {
    let state = pulseReducer(createPulse(), { type: "inject", service: "auth", fault: "outage" });
    state = pulseReducer(state, { type: "inject", service: "search", fault: "latency" });
    const cleared = pulseReducer(state, { type: "clearAll" });
    expect(cleared.faults).toEqual({});
    expect(cleared.events.filter((e) => e.kind === "fault-cleared")).toHaveLength(2);
    expect(pulseReducer(run(state, 10), { type: "reset" })).toEqual(createPulse());
  });
});
