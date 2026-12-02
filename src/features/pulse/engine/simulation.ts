import { seeded } from "@/lib/utils/seeded";

/**
 * Pulse: deterministic service-telemetry simulation (ADR 0010).
 *
 * One tick = one simulated second. Every number here is SIMULATED. Randomness
 * is derived from (seed, tick, service), so any tick is reproducible and the
 * state never needs to carry a random generator.
 */

export type ServiceId = "gateway" | "auth" | "orders" | "payments" | "search" | "database";
export type FaultType = "latency" | "errors" | "outage";
export type Health = "healthy" | "degraded" | "down";

export interface ServiceSpec {
  id: ServiceId;
  label: string;
  /** Baseline requests per second. */
  rps: number;
  p50: number;
  p95: number;
  /** Dependencies, with the share of this service's requests that call them. */
  deps: { id: ServiceId; share: number }[];
}

/** Ordered dependencies-first, so callers are computed after what they call. */
export const SERVICES: readonly ServiceSpec[] = [
  { id: "database", label: "Database", rps: 520, p50: 4, p95: 14, deps: [] },
  { id: "auth", label: "Auth", rps: 160, p50: 12, p95: 35, deps: [] },
  { id: "payments", label: "Payments", rps: 40, p50: 95, p95: 210, deps: [] },
  {
    id: "search",
    label: "Search",
    rps: 180,
    p50: 30,
    p95: 95,
    deps: [{ id: "database", share: 1 }],
  },
  {
    id: "orders",
    label: "Orders",
    rps: 90,
    p50: 45,
    p95: 130,
    deps: [
      { id: "payments", share: 0.5 },
      { id: "database", share: 1 },
    ],
  },
  {
    id: "gateway",
    label: "API gateway",
    rps: 420,
    p50: 18,
    p95: 60,
    deps: [
      { id: "auth", share: 0.4 },
      { id: "orders", share: 0.25 },
      { id: "search", share: 0.35 },
    ],
  },
];

export const serviceLabel = (id: ServiceId) => SERVICES.find((s) => s.id === id)!.label;

/** Thresholds for derived health. */
export const THRESHOLDS = { degradedP95: 300, degradedErrors: 0.02, downErrors: 0.25 } as const;
/** Alert hysteresis: ticks unhealthy before an incident opens / healthy before it resolves. */
export const OPEN_AFTER = 3;
export const RESOLVE_AFTER = 5;
export const HISTORY = 90;
const EVENT_LIMIT = 150;
const TIMEOUT_MS = 3000;

export interface Sample {
  tick: number;
  rps: number;
  p50: number;
  p95: number;
  /** 0–1 */
  errorRate: number;
  health: Health;
}

export interface Incident {
  id: string;
  service: ServiceId;
  openedAt: number;
  resolvedAt: number | null;
  /** Worst health seen while open. */
  worst: Exclude<Health, "healthy">;
}

export type PulseEvent =
  | { tick: number; kind: "fault"; service: ServiceId; fault: FaultType }
  | { tick: number; kind: "fault-cleared"; service: ServiceId }
  | { tick: number; kind: "status"; service: ServiceId; from: Health; to: Health }
  | { tick: number; kind: "incident-opened"; service: ServiceId; incident: string }
  | {
      tick: number;
      kind: "incident-resolved";
      service: ServiceId;
      incident: string;
      duration: number;
    };

export interface PulseState {
  seed: number;
  tick: number;
  faults: Partial<Record<ServiceId, FaultType>>;
  history: Record<ServiceId, Sample[]>;
  streak: Record<ServiceId, { unhealthy: number; healthy: number }>;
  incidents: Incident[];
  events: PulseEvent[];
}

export const deriveHealth = (p95: number, errorRate: number): Health =>
  errorRate >= THRESHOLDS.downErrors
    ? "down"
    : p95 > THRESHOLDS.degradedP95 || errorRate > THRESHOLDS.degradedErrors
      ? "degraded"
      : "healthy";

const round = (n: number, digits = 1) => Math.round(n * 10 ** digits) / 10 ** digits;

/** Compute one tick's samples for every service. Pure. */
export function sampleTick(
  seed: number,
  tick: number,
  faults: PulseState["faults"],
): Record<ServiceId, Sample> {
  const out = {} as Record<ServiceId, Sample>;
  SERVICES.forEach((spec, index) => {
    const rnd = seeded(seed * 31 + tick * 7919 + index * 104729);
    const noise = () => rnd.next() - 0.5;
    const wave = 1 + 0.12 * Math.sin(tick / 30 + index);
    let rps = spec.rps * wave * (1 + 0.08 * noise());
    let p50 = spec.p50 * (1 + 0.12 * noise());
    let p95 = spec.p95 * (1 + 0.18 * rnd.next());
    let errorRate = 0.002 + 0.004 * rnd.next();

    for (const dep of spec.deps) {
      const d = out[dep.id];
      p50 += d.p50 * dep.share * 0.5;
      p95 += d.p95 * dep.share * 0.6;
      // Retries hide part of a dependency's errors from callers.
      errorRate += d.errorRate * dep.share * 0.8;
    }

    const fault = faults[spec.id];
    if (fault === "latency") {
      p50 *= 6;
      p95 *= 8;
    } else if (fault === "errors") {
      errorRate += 0.12;
    } else if (fault === "outage") {
      errorRate = 1;
      rps *= 0.05;
      p50 = TIMEOUT_MS;
      p95 = TIMEOUT_MS;
    }

    errorRate = Math.min(1, errorRate);
    p95 = Math.min(TIMEOUT_MS, Math.max(p95, p50));
    out[spec.id] = {
      tick,
      rps: round(rps, 0),
      p50: round(Math.min(TIMEOUT_MS, p50)),
      p95: round(p95),
      errorRate: round(errorRate, 4),
      health: deriveHealth(p95, errorRate),
    };
  });
  return out;
}

const emptyRecord = <T>(make: () => T) =>
  Object.fromEntries(SERVICES.map((s) => [s.id, make()])) as Record<ServiceId, T>;

/** A fresh simulation, warmed up with `warmup` healthy ticks of history. */
export function createPulse(seed = 7, warmup = 60): PulseState {
  let state: PulseState = {
    seed,
    tick: 0,
    faults: {},
    history: emptyRecord<Sample[]>(() => []),
    streak: emptyRecord(() => ({ unhealthy: 0, healthy: 0 })),
    incidents: [],
    events: [],
  };
  for (let i = 0; i < warmup; i++) state = step(state);
  return state;
}

const pushEvent = (events: PulseEvent[], event: PulseEvent) =>
  [event, ...events].slice(0, EVENT_LIMIT);

/** Advance one tick: sample, update health, streaks, incidents and events. */
export function step(state: PulseState): PulseState {
  const tick = state.tick + 1;
  const samples = sampleTick(state.seed, tick, state.faults);
  let events = state.events;
  let incidents = state.incidents;
  const history = { ...state.history };
  const streak = { ...state.streak };

  for (const spec of SERVICES) {
    const id = spec.id;
    const sample = samples[id];
    const previous = state.history[id].at(-1);
    history[id] = [...state.history[id], sample].slice(-HISTORY);

    if (previous && previous.health !== sample.health) {
      events = pushEvent(events, {
        tick,
        kind: "status",
        service: id,
        from: previous.health,
        to: sample.health,
      });
    }

    const healthy = sample.health === "healthy";
    const s = {
      unhealthy: healthy ? 0 : state.streak[id].unhealthy + 1,
      healthy: healthy ? state.streak[id].healthy + 1 : 0,
    };
    streak[id] = s;

    const open = incidents.find((i) => i.service === id && i.resolvedAt === null);
    if (!open && s.unhealthy >= OPEN_AFTER) {
      const incident: Incident = {
        id: `INC-${String(incidents.length + 1).padStart(3, "0")}`,
        service: id,
        openedAt: tick - OPEN_AFTER + 1,
        resolvedAt: null,
        worst: sample.health === "down" ? "down" : "degraded",
      };
      incidents = [incident, ...incidents];
      events = pushEvent(events, {
        tick,
        kind: "incident-opened",
        service: id,
        incident: incident.id,
      });
    } else if (open) {
      if (sample.health === "down" && open.worst !== "down") {
        incidents = incidents.map((i) => (i.id === open.id ? { ...i, worst: "down" } : i));
      }
      if (s.healthy >= RESOLVE_AFTER) {
        const resolvedAt = tick - RESOLVE_AFTER + 1;
        incidents = incidents.map((i) => (i.id === open.id ? { ...i, resolvedAt } : i));
        events = pushEvent(events, {
          tick,
          kind: "incident-resolved",
          service: id,
          incident: open.id,
          duration: resolvedAt - open.openedAt,
        });
      }
    }
  }

  return { ...state, tick, history, streak, incidents, events };
}

export type PulseAction =
  | { type: "tick" }
  | { type: "inject"; service: ServiceId; fault: FaultType }
  | { type: "clear"; service: ServiceId }
  | { type: "clearAll" }
  | { type: "reset"; seed?: number };

export function pulseReducer(state: PulseState, action: PulseAction): PulseState {
  switch (action.type) {
    case "tick":
      return step(state);
    case "inject":
      if (state.faults[action.service] === action.fault) return state;
      return {
        ...state,
        faults: { ...state.faults, [action.service]: action.fault },
        events: pushEvent(state.events, {
          tick: state.tick,
          kind: "fault",
          service: action.service,
          fault: action.fault,
        }),
      };
    case "clear": {
      if (!state.faults[action.service]) return state;
      const faults = { ...state.faults };
      delete faults[action.service];
      return {
        ...state,
        faults,
        events: pushEvent(state.events, {
          tick: state.tick,
          kind: "fault-cleared",
          service: action.service,
        }),
      };
    }
    case "clearAll":
      return (Object.keys(state.faults) as ServiceId[]).reduce(
        (s, service) => pulseReducer(s, { type: "clear", service }),
        state,
      );
    case "reset":
      return createPulse(action.seed ?? state.seed);
  }
}

export const currentSamples = (state: PulseState) =>
  Object.fromEntries(SERVICES.map((s) => [s.id, state.history[s.id].at(-1)!])) as Record<
    ServiceId,
    Sample
  >;

/** "00:02:15" from a tick count. */
export const clock = (tick: number) => {
  const h = Math.floor(tick / 3600);
  const m = Math.floor((tick % 3600) / 60);
  const s = tick % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
};
