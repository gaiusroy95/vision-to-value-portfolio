import { seeded, type Seeded } from "@/lib/utils/seeded";

/**
 * Event stream engine (ADR 0010): a seeded Poisson event generator and a
 * rolling-window aggregator in a fixed-size ring buffer. Pure TypeScript;
 * the renderer only reads snapshots.
 */

export const EVENT_TYPES = [
  { id: "view", label: "Page views", weight: 0.78 },
  { id: "signup", label: "Sign-ups", weight: 0.12 },
  { id: "purchase", label: "Purchases", weight: 0.07 },
  { id: "error", label: "Errors", weight: 0.03 },
] as const;

export type EventType = (typeof EVENT_TYPES)[number]["id"];

export interface StreamEvent {
  /** Stream time in ms. */
  t: number;
  type: EventType;
  /** Purchase amount in cents (purchases only). */
  amount?: number;
}

export const WINDOW_SECONDS = 60;
export const MAX_RATE = 5000;

/** Poisson-distributed count with mean `lambda` (Knuth for small λ, normal approximation above 30). */
export function poisson(rnd: Seeded, lambda: number): number {
  if (lambda <= 0) return 0;
  if (lambda > 30) {
    // Box–Muller normal approximation, rounded and clamped at zero.
    const u = Math.max(rnd.next(), 1e-12);
    const v = rnd.next();
    const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    return Math.max(0, Math.round(lambda + z * Math.sqrt(lambda)));
  }
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rnd.next();
  } while (p > limit);
  return k - 1;
}

function pickType(rnd: Seeded): EventType {
  let r = rnd.next();
  for (const type of EVENT_TYPES) {
    if ((r -= type.weight) <= 0) return type.id;
  }
  return "view";
}

export interface Generator {
  /** Events arriving in (from, from + dtMs] at `rate` events per second. */
  next: (from: number, dtMs: number, rate: number) => StreamEvent[];
}

export function createGenerator(seed = 11): Generator {
  const rnd = seeded(seed);
  return {
    next(from, dtMs, rate) {
      const count = poisson(rnd, (Math.min(rate, MAX_RATE) * dtMs) / 1000);
      const events: StreamEvent[] = [];
      for (let i = 0; i < count; i++) {
        const type = pickType(rnd);
        events.push({
          t: from + rnd.next() * dtMs,
          type,
          ...(type === "purchase" ? { amount: rnd.int(900, 24_900) } : {}),
        });
      }
      return events.sort((a, b) => a.t - b.t);
    },
  };
}

type Counts = Record<EventType, number>;
const zero = (): Counts => ({ view: 0, signup: 0, purchase: 0, error: 0 });

export interface WindowSnapshot {
  /** Events per second for the last WINDOW_SECONDS seconds, oldest first (current second last). */
  perSecond: number[];
  totals: Counts;
  total: number;
  revenue: number;
  /** Events in the last complete second. */
  lastSecond: number;
  peak: number;
  /** Seconds the stream has covered, up to WINDOW_SECONDS. */
  span: number;
}

/**
 * Rolling window aggregator. One bucket per second in a ring of
 * WINDOW_SECONDS buckets: memory is constant however long the stream runs.
 */
export class WindowAggregator {
  private readonly buckets: { second: number; counts: Counts; revenue: number }[];
  private latestSecond = 0;
  private started: number | null = null;

  constructor() {
    this.buckets = Array.from({ length: WINDOW_SECONDS }, () => ({
      second: -1,
      counts: zero(),
      revenue: 0,
    }));
  }

  /** Bucket for a given second, recycling the slot if it holds an older second. */
  private bucket(second: number) {
    const slot = this.buckets[second % WINDOW_SECONDS]!;
    if (slot.second !== second) {
      slot.second = second;
      slot.counts = zero();
      slot.revenue = 0;
    }
    return slot;
  }

  add(events: readonly StreamEvent[]) {
    for (const event of events) {
      const second = Math.floor(event.t / 1000);
      if (second < 0) continue; // stream time starts at 0
      if (second <= this.latestSecond - WINDOW_SECONDS) continue; // too old for the window
      this.started ??= second;
      this.latestSecond = Math.max(this.latestSecond, second);
      const bucket = this.bucket(second);
      bucket.counts[event.type]++;
      if (event.amount) bucket.revenue += event.amount;
    }
  }

  /** Move the window forward to `now` (ms) even when no events arrive. */
  advance(now: number) {
    this.started ??= Math.floor(now / 1000);
    this.latestSecond = Math.max(this.latestSecond, Math.floor(now / 1000));
  }

  snapshot(): WindowSnapshot {
    const perSecond: number[] = [];
    const totals = zero();
    let revenue = 0;
    for (let s = this.latestSecond - WINDOW_SECONDS + 1; s <= this.latestSecond; s++) {
      const slot = s >= 0 ? this.buckets[s % WINDOW_SECONDS]! : null;
      const live = slot && slot.second === s;
      const counts = live ? slot.counts : zero();
      perSecond.push(counts.view + counts.signup + counts.purchase + counts.error);
      for (const type of EVENT_TYPES) totals[type.id] += counts[type.id];
      if (live) revenue += slot.revenue;
    }
    const complete = perSecond.slice(0, -1);
    return {
      perSecond,
      totals,
      total: perSecond.reduce((a, b) => a + b, 0),
      revenue,
      lastSecond: complete.at(-1) ?? 0,
      peak: Math.max(0, ...complete),
      span:
        this.started === null ? 0 : Math.min(WINDOW_SECONDS, this.latestSecond - this.started + 1),
    };
  }

  /** Number of buckets held: constant by construction. */
  get size() {
    return this.buckets.length;
  }
}
