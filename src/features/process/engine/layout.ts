import { seeded } from "@/lib/utils/seeded";

import { type ProcessStageId } from "@/content/process";

/**
 * "Resolution" visualisation layouts (ADR 0012). The same 16 marks take a new
 * arrangement in each stage, so the graphic can transition between stages.
 * Pure and deterministic. Coordinates are in a 400 × 240 viewBox.
 */

export const VIEW = { width: 400, height: 240 } as const;
export const MARKS = 16;

/** Fidelity Scale shapes: ○ ring, ⊕ node, □ module, ■ solid, and the lime Value Node. */
export type MarkShape = "ring" | "node" | "module" | "solid" | "value";

export interface Mark {
  x: number;
  y: number;
  size: number;
  shape: MarkShape;
}

export interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface StageLayout {
  marks: Mark[];
  /** Hairline connections (signal colour). */
  lines: Line[];
  /** Launch only: the baseline everything is checked against. */
  baseline: Line | null;
}

/** Vision: loose, slightly clustered points. Fixed seed, so it never changes. */
function vision(): StageLayout {
  const rnd = seeded(13);
  const marks = Array.from({ length: MARKS }, (_, i) => {
    const angle = i * 2.399 + rnd.next() * 0.8; // golden-angle spread, roughened
    const radius = 24 + Math.sqrt(i + 1) * 22 + rnd.next() * 14;
    return {
      x: Math.round(200 + Math.cos(angle) * radius * 1.45),
      y: Math.round(120 + Math.sin(angle) * radius * 0.8),
      size: 6 + rnd.int(0, 5),
      shape: "ring" as const,
    };
  });
  return { marks, lines: [], baseline: null };
}

/** Blueprint: a 4 × 4 grid with orthogonal connections between neighbours. */
function blueprint(): StageLayout {
  const xs = [110, 170, 230, 290];
  const ys = [60, 100, 140, 180];
  const marks = Array.from({ length: MARKS }, (_, i) => ({
    x: xs[i % 4]!,
    y: ys[Math.floor(i / 4)]!,
    size: 10,
    shape: "node" as const,
  }));
  const lines: Line[] = [];
  // A spanning structure: every row, plus three verticals.
  for (let r = 0; r < 4; r++) lines.push({ x1: xs[0]!, y1: ys[r]!, x2: xs[3]!, y2: ys[r]! });
  for (const c of [0, 2, 3]) lines.push({ x1: xs[c]!, y1: ys[0]!, x2: xs[c]!, y2: ys[3]! });
  return { marks, lines, baseline: null };
}

/** Build: outlined modules assembled in three rows of differing length. */
function build(): StageLayout {
  const rows = [6, 5, 5];
  const marks: Mark[] = [];
  rows.forEach((count, r) => {
    const width = count * 30;
    for (let c = 0; c < count; c++) {
      marks.push({ x: 200 - width / 2 + 15 + c * 30, y: 80 + r * 40, size: 22, shape: "module" });
    }
  });
  const lines: Line[] = [
    { x1: 200, y1: 92, x2: 200, y2: 148 },
    { x1: 140, y1: 132, x2: 140, y2: 148 },
    { x1: 260, y1: 132, x2: 260, y2: 148 },
  ];
  return { marks, lines, baseline: null };
}

/** Launch: modules filled in and aligned in two rows on a checked baseline. */
function launch(): StageLayout {
  const marks = Array.from({ length: MARKS }, (_, i) => ({
    x: 95 + (i % 8) * 30,
    y: i < 8 ? 105 : 140,
    size: 22,
    shape: (i === MARKS - 1 ? "module" : "solid") as MarkShape,
  }));
  return { marks, lines: [], baseline: { x1: 70, y1: 166, x2: 330, y2: 166 } };
}

/** Value: a compact resolved block, and the single Value Node it leads to. */
function value(): StageLayout {
  const marks: Mark[] = Array.from({ length: MARKS - 1 }, (_, i) => ({
    x: 130 + (i % 5) * 24,
    y: 96 + Math.floor(i / 5) * 24,
    size: 20,
    shape: "solid" as const,
  }));
  marks.push({ x: 300, y: 120, size: 34, shape: "value" });
  return { marks, lines: [{ x1: 238, y1: 120, x2: 283, y2: 120 }], baseline: null };
}

const LAYOUTS: Record<ProcessStageId, () => StageLayout> = {
  vision,
  blueprint,
  build,
  launch,
  value,
};

const cache = new Map<ProcessStageId, StageLayout>();

export function stageLayout(stage: ProcessStageId): StageLayout {
  if (!cache.has(stage)) cache.set(stage, LAYOUTS[stage]());
  return cache.get(stage)!;
}
