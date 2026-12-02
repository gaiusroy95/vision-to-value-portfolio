/**
 * Hero geometry — "Resolution" (BRAND_STRATEGY §4).
 *
 * One set of 25 particles moves through the Fidelity Scale:
 *   F0 Vision    — a single point: the full stop of "From vision."
 *   F1 Structure — the point opens into a loose network of connections
 *   F2 Build     — the network snaps onto a grid: organised geometry
 *   F3 Value     — the particles lock into a cut diamond; the culet (its
 *                  lowest point) becomes the lime Value Node
 * Extra "dust" particles join at F0/F1 and fade out: not every part of an
 * idea survives to the product.
 *
 * Pure and deterministic — shared by the server-rendered SVG fallback and the
 * client canvas, so both show exactly the same object.
 */

export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];

/* ── Diamond (brilliant-cut silhouette) ──────────────────────────────── */

const TABLE_SIDES = 8;
const GIRDLE_SIDES = 16;
const TABLE_RADIUS = 0.56;
const TABLE_HEIGHT = -0.42; // crown rises above the girdle (screen y is down)
const CULET_DEPTH = 1.05;

function buildDiamond() {
  const vertices: Vec3[] = [];
  for (let i = 0; i < TABLE_SIDES; i++) {
    const a = (i / TABLE_SIDES) * Math.PI * 2 + Math.PI / TABLE_SIDES;
    vertices.push([Math.cos(a) * TABLE_RADIUS, TABLE_HEIGHT, Math.sin(a) * TABLE_RADIUS]);
  }
  for (let j = 0; j < GIRDLE_SIDES; j++) {
    const a = (j / GIRDLE_SIDES) * Math.PI * 2;
    vertices.push([Math.cos(a), 0, Math.sin(a)]);
  }
  vertices.push([0, CULET_DEPTH, 0]);

  const t = (i: number) => i % TABLE_SIDES;
  const g = (j: number) => TABLE_SIDES + (((j % GIRDLE_SIDES) + GIRDLE_SIDES) % GIRDLE_SIDES);
  const culet = TABLE_SIDES + GIRDLE_SIDES;

  const edges: [number, number][] = [];
  const facets: number[][] = [];
  for (let i = 0; i < TABLE_SIDES; i++) {
    edges.push([t(i), t(i + 1)]); // table
    edges.push([t(i), g(2 * i)], [t(i), g(2 * i + 1)], [t(i), g(2 * i + 2)]); // crown
    facets.push([t(i), g(2 * i), g(2 * i + 1)], [t(i), g(2 * i + 1), g(2 * i + 2)]);
    facets.push([t(i), g(2 * i + 2), t(i + 1)]); // star facet
    edges.push([g(2 * i), culet]); // pavilion mains
    facets.push([g(2 * i), g(2 * i + 1), g(2 * i + 2), culet]);
  }
  for (let j = 0; j < GIRDLE_SIDES; j++) edges.push([g(j), g(j + 1)]); // girdle
  facets.push(Array.from({ length: TABLE_SIDES }, (_, i) => t(i))); // table

  return { vertices, edges, facets, culet };
}

export const DIAMOND = buildDiamond();
export const PARTICLE_COUNT = DIAMOND.vertices.length;
export const DUST_COUNT = 36;

/** Resting orientation: slightly turned, viewed from just above the table. */
export const BASE_ROTATION = { yaw: 0.42, pitch: -0.36 } as const;

/* ── Projection ──────────────────────────────────────────────────────── */

export interface Projected {
  points: Vec2[];
  /** Per-vertex depth after rotation (for facet lighting). */
  depth: number[];
}

/** Rotate (yaw about Y, then pitch about X) and project with mild perspective. */
export function projectDiamond(
  center: Vec2,
  radius: number,
  yaw: number,
  pitch: number,
): Projected {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const points: Vec2[] = [];
  const depth: number[] = [];
  for (const [x, y, z] of DIAMOND.vertices) {
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    const k = 5 / (5 + z2);
    points.push([center[0] + x1 * k * radius, center[1] + y2 * k * radius]);
    depth.push(z2);
  }
  return { points, depth };
}

/** Light intensity (0–1) of a facet, from its projected winding and depth. */
export function facetLight(points: readonly Vec2[], facet: readonly number[]): number {
  const [a, b, c] = [points[facet[0]!]!, points[facet[1]!]!, points[facet[2]!]!];
  const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const ex = b[0] - a[0];
  const ey = b[1] - a[1];
  const length = Math.hypot(ex, ey) || 1;
  // Facets whose leading edge faces up-left catch more light.
  const orientation = (-ex * 0.6 - ey * 0.8) / length;
  return Math.max(0, Math.min(1, 0.5 + orientation * 0.5)) * (cross > 0 ? 1 : 0.45);
}

/* ── Deterministic randomness ────────────────────────────────────────── */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── Layout: every stage's positions for a given art box ─────────────── */

export interface HeroLayout {
  width: number;
  height: number;
  /** The seed: F0 point. */
  origin: Vec2;
  center: Vec2;
  radius: number;
  /** Grid pitch for F2. */
  step: number;
  f0: Vec2[];
  f1: Vec2[];
  f2: Vec2[];
  dust: { f0: Vec2; f1: Vec2; f2: Vec2 }[];
}

export interface LayoutOptions {
  /** Seed position as a fraction of the box. Default: lower-left (after "vision."). */
  origin?: Vec2;
  /** Diamond centre as a fraction of the box. */
  center?: Vec2;
  /** Diamond radius as a fraction of the box height. */
  radius?: number;
}

export function createLayout(
  width: number,
  height: number,
  options: LayoutOptions = {},
): HeroLayout {
  const random = mulberry32(20261202);
  const o = options.origin ?? [0.04, 0.84];
  const c = options.center ?? [0.64, 0.44];
  const origin: Vec2 = [o[0] * width, o[1] * height];
  // Fit the object in either dimension so it never clips at narrow aspect ratios.
  const radius = Math.min((options.radius ?? 0.34) * height, width * 0.4);
  const center: Vec2 = [c[0] * width, c[1] * height];
  const step = Math.max(8, Math.round(radius / 4.5));

  const jitter = (point: Vec2, amount: number): Vec2 => {
    const angle = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * amount;
    return [point[0] + Math.cos(angle) * r, point[1] + Math.sin(angle) * r];
  };
  const between = (t: number): Vec2 => [
    origin[0] + (center[0] - origin[0]) * t,
    origin[1] + (center[1] - origin[1]) * t,
  ];
  const snap = ([x, y]: Vec2): Vec2 => [
    center[0] + Math.round((x - center[0]) / step) * step,
    center[1] + Math.round((y - center[1]) / step) * step,
  ];

  const resting = projectDiamond(center, radius, BASE_ROTATION.yaw, BASE_ROTATION.pitch).points;
  const f0 = resting.map(() => jitter(origin, radius * 0.05));
  const f1 = resting.map((target) => {
    // A loose cloud drifting from the seed toward where the object will be.
    const mid = between(0.55 + random() * 0.2);
    const pull: Vec2 = [
      mid[0] + (target[0] - center[0]) * 0.55,
      mid[1] + (target[1] - center[1]) * 0.55,
    ];
    return jitter(pull, radius * 0.45);
  });
  const f2 = resting.map(snap);

  const dust = Array.from({ length: DUST_COUNT }, () => {
    const d0 = jitter(origin, radius * 0.08);
    const d1 = jitter(between(0.35 + random() * 0.4), radius * 0.9);
    const d2 = jitter(d1, radius * 0.25);
    return { f0: d0, f1: d1, f2: snap(d2) };
  });

  return { width, height, origin, center, radius, step, f0, f1, f2, dust };
}

/**
 * Desktop art box (md+): spans from above the identity line down into the
 * empty right side of line two. The seed sits on line one’s baseline, right
 * after the full stop of "From vision."
 */
export const DESKTOP_LAYOUT: LayoutOptions = {
  origin: [0.02, 0.69],
  center: [0.6, 0.47],
  radius: 0.37,
};

/** Compact band below the CTAs on phones and tablets. */
export const COMPACT_LAYOUT: LayoutOptions = {
  origin: [0.05, 0.86],
  center: [0.66, 0.46],
  radius: 0.36,
};

/* ── Timeline helpers ────────────────────────────────────────────────── */

export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const lerp2 = (a: Vec2, b: Vec2, t: number): Vec2 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];

/** Triangular weight: 1 at `peak`, 0 at ±1 away. */
export const around = (progress: number, peak: number) =>
  Math.max(0, 1 - Math.abs(progress - peak));

/** Timeline in ms: hold the seed, then three transformations. */
export const TIMELINE = { hold: 650, toStructure: 950, toBuild: 950, toValue: 1100 } as const;
export const TIMELINE_TOTAL =
  TIMELINE.hold + TIMELINE.toStructure + TIMELINE.toBuild + TIMELINE.toValue;

/** Elapsed ms → stage progress 0 (F0) … 3 (F3), eased within each segment. */
export function progressAt(elapsed: number): number {
  const segments = [TIMELINE.toStructure, TIMELINE.toBuild, TIMELINE.toValue];
  let t = elapsed - TIMELINE.hold;
  if (t <= 0) return 0;
  for (let i = 0; i < segments.length; i++) {
    const length = segments[i]!;
    if (t < length) return i + easeInOutCubic(t / length);
    t -= length;
  }
  return 3;
}

/** Stage index (0–3) shown in the caption for a progress value. */
export const stageAt = (progress: number) => Math.min(3, Math.floor(progress + 0.35));
