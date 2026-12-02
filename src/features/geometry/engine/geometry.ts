/**
 * Procedural geometry (ADR 0010): parametric meshes, rotation and perspective
 * projection. Pure math, no DOM, no 3D library.
 */

export type Vec3 = [number, number, number];

export interface Mesh {
  vertices: Vec3[];
  edges: [number, number][];
}

export type ShapeId = "torus-knot" | "superformula" | "lissajous";

export interface ShapeParams {
  "torus-knot": { p: number; q: number; tube: number; segments: number };
  superformula: { m: number; n1: number; n2: number; n3: number; resolution: number };
  lissajous: { a: number; b: number; phase: number; segments: number };
}

export const DEFAULT_PARAMS: ShapeParams = {
  "torus-knot": { p: 2, q: 3, tube: 0.28, segments: 120 },
  superformula: { m: 6, n1: 1, n2: 1, n3: 1, resolution: 28 },
  lissajous: { a: 3, b: 2, phase: 0.5, segments: 160 },
};

/** Ranges for the controls; also used to clamp inputs. */
export const PARAM_RANGES: {
  [S in ShapeId]: {
    [K in keyof ShapeParams[S]]: { min: number; max: number; step: number; label: string };
  };
} = {
  "torus-knot": {
    p: { min: 1, max: 7, step: 1, label: "Winds around the axis (p)" },
    q: { min: 1, max: 9, step: 1, label: "Winds through the hole (q)" },
    tube: { min: 0.05, max: 0.5, step: 0.01, label: "Tube radius" },
    segments: { min: 32, max: 240, step: 8, label: "Segments" },
  },
  superformula: {
    m: { min: 0, max: 12, step: 1, label: "Symmetry (m)" },
    n1: { min: 0.2, max: 8, step: 0.1, label: "Shape n1" },
    n2: { min: 0.2, max: 8, step: 0.1, label: "Shape n2" },
    n3: { min: 0.2, max: 8, step: 0.1, label: "Shape n3" },
    resolution: { min: 12, max: 48, step: 2, label: "Resolution" },
  },
  lissajous: {
    a: { min: 1, max: 9, step: 1, label: "Frequency a" },
    b: { min: 1, max: 9, step: 1, label: "Frequency b" },
    phase: { min: 0, max: 3.14, step: 0.01, label: "Phase" },
    segments: { min: 48, max: 320, step: 8, label: "Segments" },
  },
};

/** Hard cap on edges: Canvas 2D stays responsive below this. */
export const MAX_EDGES = 6000;

const TAU = Math.PI * 2;
const clampTo = (value: number, { min, max }: { min: number; max: number }) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

/** Scale a mesh so its farthest vertex sits at radius 1, centred on the origin. */
export function normalize(mesh: Mesh): Mesh {
  const n = mesh.vertices.length || 1;
  const center = mesh.vertices.reduce<Vec3>(
    (c, v) => [c[0] + v[0] / n, c[1] + v[1] / n, c[2] + v[2] / n],
    [0, 0, 0],
  );
  const centred = mesh.vertices.map((v): Vec3 => [
    v[0] - center[0],
    v[1] - center[1],
    v[2] - center[2],
  ]);
  const radius = Math.max(1e-9, ...centred.map(length));
  return {
    vertices: centred.map((v): Vec3 => [v[0] / radius, v[1] / radius, v[2] / radius]),
    edges: mesh.edges,
  };
}

export const length = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);

/** A tube around a closed curve: `rings` vertices around each of `segments` curve samples. */
function tube(curve: (t: number) => Vec3, segments: number, radius: number, rings: number): Mesh {
  const vertices: Vec3[] = [];
  const edges: [number, number][] = [];
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * TAU;
    const c = curve(t);
    const ahead = curve(t + 0.01);
    const tangent = normalizeVec([ahead[0] - c[0], ahead[1] - c[1], ahead[2] - c[2]]);
    // A frame perpendicular to the tangent (using a fixed up vector).
    const up: Vec3 = Math.abs(tangent[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const normal = normalizeVec(cross(tangent, up));
    const binormal = cross(tangent, normal);
    for (let j = 0; j < rings; j++) {
      const a = (j / rings) * TAU;
      vertices.push([
        c[0] + radius * (Math.cos(a) * normal[0] + Math.sin(a) * binormal[0]),
        c[1] + radius * (Math.cos(a) * normal[1] + Math.sin(a) * binormal[1]),
        c[2] + radius * (Math.cos(a) * normal[2] + Math.sin(a) * binormal[2]),
      ]);
      const here = i * rings + j;
      edges.push([here, i * rings + ((j + 1) % rings)]); // around the ring
      edges.push([here, ((i + 1) % segments) * rings + j]); // along the curve
    }
  }
  return { vertices, edges };
}

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalizeVec = (v: Vec3): Vec3 => {
  const l = length(v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

function superformula(angle: number, m: number, n1: number, n2: number, n3: number) {
  const a = Math.abs(Math.cos((m * angle) / 4)) ** n2;
  const b = Math.abs(Math.sin((m * angle) / 4)) ** n3;
  const r = (a + b) ** (-1 / n1);
  return Number.isFinite(r) ? Math.min(r, 10) : 10;
}

/** Generate the mesh for a shape. Parameters are clamped to PARAM_RANGES. */
export function generate<S extends ShapeId>(shape: S, params: ShapeParams[S]): Mesh {
  const ranges = PARAM_RANGES[shape] as Record<string, { min: number; max: number }>;
  const p = Object.fromEntries(
    Object.entries(params).map(([k, v]) => [k, clampTo(Number(v), ranges[k]!)]),
  ) as Record<string, number>;

  if (shape === "torus-knot") {
    const segments = Math.round(p.segments!);
    const curve = (t: number): Vec3 => {
      const r = 2 + Math.cos(p.q! * t);
      return [r * Math.cos(p.p! * t), r * Math.sin(p.p! * t), -Math.sin(p.q! * t)];
    };
    return normalize(tube(curve, segments, p.tube! * 2, 8));
  }

  if (shape === "superformula") {
    const res = Math.round(p.resolution!);
    const vertices: Vec3[] = [];
    const edges: [number, number][] = [];
    for (let i = 0; i <= res; i++) {
      const phi = -Math.PI / 2 + (i / res) * Math.PI;
      const r2 = superformula(phi, p.m!, p.n1!, p.n2!, p.n3!);
      for (let j = 0; j < res; j++) {
        const theta = -Math.PI + (j / res) * TAU;
        const r1 = superformula(theta, p.m!, p.n1!, p.n2!, p.n3!);
        vertices.push([
          r1 * Math.cos(theta) * r2 * Math.cos(phi),
          r1 * Math.sin(theta) * r2 * Math.cos(phi),
          r2 * Math.sin(phi),
        ]);
        const here = i * res + j;
        edges.push([here, i * res + ((j + 1) % res)]);
        if (i < res) edges.push([here, (i + 1) * res + j]);
      }
    }
    return normalize({ vertices, edges });
  }

  // Lissajous ribbon: a 3D Lissajous curve drawn as a flat band.
  const segments = Math.round(p.segments!);
  const curve = (t: number): Vec3 => [
    Math.sin(p.a! * t + p.phase!),
    Math.sin(p.b! * t),
    Math.cos((p.a! + p.b!) * t * 0.5),
  ];
  return normalize(tube(curve, segments, 0.06, 2));
}

/* ── Transform and projection ────────────────────────────────────────── */

export interface Rotation {
  x: number;
  y: number;
  z: number;
}

/** Rotation matrix Rz · Ry · Rx, row-major. */
export function rotationMatrix({ x, y, z }: Rotation): number[] {
  const [cx, sx, cy, sy, cz, sz] = [
    Math.cos(x),
    Math.sin(x),
    Math.cos(y),
    Math.sin(y),
    Math.cos(z),
    Math.sin(z),
  ];
  return [
    cz * cy,
    cz * sy * sx - sz * cx,
    cz * sy * cx + sz * sx,
    sz * cy,
    sz * sy * sx + cz * cx,
    sz * sy * cx - cz * sx,
    -sy,
    cy * sx,
    cy * cx,
  ];
}

export const applyMatrix = (m: number[], v: Vec3): Vec3 => [
  m[0]! * v[0] + m[1]! * v[1] + m[2]! * v[2],
  m[3]! * v[0] + m[4]! * v[1] + m[5]! * v[2],
  m[6]! * v[0] + m[7]! * v[1] + m[8]! * v[2],
];

/** Perspective projection: camera on +z at `distance`, looking at the origin. */
export function project(
  v: Vec3,
  size: number,
  distance = 3.2,
): { x: number; y: number; depth: number } {
  const factor = distance / (distance - v[2]);
  return { x: v[0] * factor * size, y: -v[1] * factor * size, depth: v[2] };
}

export interface ProjectedEdge {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** -1 (far) … 1 (near). */
  depth: number;
}

/** Rotate, project and sort edges back to front (painter's algorithm). */
export function projectMesh(mesh: Mesh, rotation: Rotation, size: number): ProjectedEdge[] {
  const m = rotationMatrix(rotation);
  const points = mesh.vertices.map((v) => project(applyMatrix(m, v), size));
  return mesh.edges
    .slice(0, MAX_EDGES)
    .map(([a, b]) => {
      const p = points[a]!;
      const q = points[b]!;
      return { x1: p.x, y1: p.y, x2: q.x, y2: q.y, depth: (p.depth + q.depth) / 2 };
    })
    .sort((a, b) => a.depth - b.depth);
}
