import { describe, expect, it } from "vitest";

import {
  createGenerator,
  MAX_RATE,
  poisson,
  WINDOW_SECONDS,
  WindowAggregator,
} from "@/features/event-stream/engine/stream";
import {
  applyMatrix,
  DEFAULT_PARAMS,
  generate,
  length,
  MAX_EDGES,
  project,
  projectMesh,
  rotationMatrix,
  type ShapeId,
} from "@/features/geometry/engine/geometry";
import { seeded } from "@/lib/utils/seeded";

describe("event stream", () => {
  it("draws Poisson counts with the requested mean, small and large rates", () => {
    for (const lambda of [0.5, 4, 120]) {
      const rnd = seeded(3);
      let sum = 0;
      const n = 4000;
      for (let i = 0; i < n; i++) sum += poisson(rnd, lambda);
      expect(sum / n).toBeGreaterThan(lambda * 0.95);
      expect(sum / n).toBeLessThan(lambda * 1.05);
    }
    expect(poisson(seeded(1), 0)).toBe(0);
  });

  it("generates deterministic, time-ordered events within the interval, capped at the max rate", () => {
    const a = createGenerator(5).next(1000, 1000, 200);
    const b = createGenerator(5).next(1000, 1000, 200);
    expect(a).toEqual(b);
    expect(a.every((e, i) => e.t > 1000 && e.t <= 2000 && (i === 0 || a[i - 1]!.t <= e.t))).toBe(
      true,
    );
    expect(a.filter((e) => e.type === "purchase").every((e) => (e.amount ?? 0) > 0)).toBe(true);
    const huge = createGenerator(5).next(0, 1000, 1_000_000).length;
    expect(huge).toBeLessThan(MAX_RATE * 1.1);
  });

  it("aggregates per second in a rolling window with constant memory", () => {
    const window = new WindowAggregator();
    window.add([
      { t: 100, type: "view" },
      { t: 900, type: "purchase", amount: 1500 },
      { t: 1500, type: "signup" },
    ]);
    window.advance(2100);
    let snap = window.snapshot();
    expect(snap.perSecond).toHaveLength(WINDOW_SECONDS);
    expect(snap.perSecond.slice(-3)).toEqual([2, 1, 0]);
    expect(snap.totals).toEqual({ view: 1, signup: 1, purchase: 1, error: 0 });
    expect(snap.revenue).toBe(1500);
    expect(snap.lastSecond).toBe(1);
    expect(snap.span).toBe(3);

    // Two minutes later everything has left the window, and old events are ignored.
    window.advance(125_000);
    window.add([{ t: 500, type: "view" }]);
    snap = window.snapshot();
    expect(snap.total).toBe(0);
    expect(snap.span).toBe(WINDOW_SECONDS);
    expect(window.size).toBe(WINDOW_SECONDS);
  });

  it("ignores events with negative timestamps instead of corrupting the ring", () => {
    const window = new WindowAggregator();
    expect(() =>
      window.add([
        { t: -40, type: "view" },
        { t: 10, type: "view" },
      ]),
    ).not.toThrow();
    expect(window.snapshot().total).toBe(1);
  });

  it("keeps window totals equal to the events added in the last 60 seconds", () => {
    const window = new WindowAggregator();
    const generator = createGenerator(9);
    const all = [];
    for (let t = 0; t < 90_000; t += 250) {
      const events = generator.next(t, 250, 40);
      all.push(...events);
      window.add(events);
      window.advance(t + 250);
    }
    const snap = window.snapshot();
    const latest = Math.floor(90_000 / 1000);
    const expected = all.filter((e) => Math.floor(e.t / 1000) > latest - WINDOW_SECONDS).length;
    expect(snap.total).toBe(expected);
  });
});

describe("procedural geometry", () => {
  const shapes: ShapeId[] = ["torus-knot", "superformula", "lissajous"];

  it("generates valid, normalised meshes for every shape", () => {
    for (const shape of shapes) {
      const mesh = generate(shape, DEFAULT_PARAMS[shape]);
      expect(mesh.vertices.length, shape).toBeGreaterThan(50);
      expect(
        mesh.edges.every(
          ([a, b]) => a >= 0 && b >= 0 && a < mesh.vertices.length && b < mesh.vertices.length,
        ),
      ).toBe(true);
      const radius = Math.max(...mesh.vertices.map(length));
      expect(radius).toBeCloseTo(1, 5);
      expect(mesh.vertices.every((v) => v.every(Number.isFinite))).toBe(true);
    }
  });

  it("derives counts from parameters and clamps out-of-range input", () => {
    const knot = generate("torus-knot", { ...DEFAULT_PARAMS["torus-knot"], segments: 64 });
    expect(knot.vertices).toHaveLength(64 * 8);
    expect(knot.edges).toHaveLength(64 * 8 * 2);
    const clamped = generate("torus-knot", { p: 2, q: 3, tube: 0.3, segments: 99_999 });
    expect(clamped.vertices).toHaveLength(240 * 8);
    const bad = generate("superformula", { m: Number.NaN, n1: -5, n2: 1, n3: 1, resolution: 20 });
    expect(bad.vertices.every((v) => v.every(Number.isFinite))).toBe(true);
  });

  it("rotates without changing lengths, and a full turn is the identity", () => {
    const v: [number, number, number] = [0.3, -0.5, 0.8];
    const rotated = applyMatrix(rotationMatrix({ x: 0.7, y: -1.2, z: 2.1 }), v);
    expect(length(rotated)).toBeCloseTo(length(v), 10);
    const full = applyMatrix(rotationMatrix({ x: Math.PI * 2, y: Math.PI * 2, z: 0 }), v);
    full.forEach((c, i) => expect(c).toBeCloseTo(v[i]!, 10));
  });

  it("projects with perspective and sorts edges back to front within the cap", () => {
    expect(project([0, 0, 0], 100)).toEqual({ x: 0, y: -0, depth: 0 });
    const near = project([0.5, 0, 1], 100).x;
    const far = project([0.5, 0, -1], 100).x;
    expect(near).toBeGreaterThan(far); // closer points appear larger
    const edges = projectMesh(
      generate("superformula", DEFAULT_PARAMS.superformula),
      { x: 0.4, y: 0.6, z: 0 },
      200,
    );
    expect(edges.length).toBeLessThanOrEqual(MAX_EDGES);
    expect(edges.every((e, i) => i === 0 || edges[i - 1]!.depth <= e.depth)).toBe(true);
  });
});
