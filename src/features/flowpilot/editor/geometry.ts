import { type PortId, type Position } from "../engine/model";

/** Canvas geometry shared by node rendering and edge routing. Sizes in canvas px. */

export const NODE = { width: 192, height: 88 } as const;

/** Output port anchor: right edge; conditions split true (upper) / false (lower). */
export function outputAnchor(position: Position, port: PortId): Position {
  const y =
    port === "true"
      ? position.y + NODE.height * 0.3
      : port === "false"
        ? position.y + NODE.height * 0.7
        : position.y + NODE.height / 2;
  return { x: position.x + NODE.width, y };
}

export const inputAnchor = (position: Position): Position => ({
  x: position.x,
  y: position.y + NODE.height / 2,
});

/**
 * Orthogonal route between two anchors (the brand's resolved Vector).
 * Forward edges bend once at the midpoint; backward edges go around.
 */
export function edgePath(from: Position, to: Position): string {
  const stub = 16;
  if (to.x - from.x >= stub * 2) {
    const mid = Math.round((from.x + to.x) / 2);
    return `M ${from.x} ${from.y} H ${mid} V ${to.y} H ${to.x}`;
  }
  const below = Math.max(from.y, to.y) + NODE.height / 2 + stub;
  return `M ${from.x} ${from.y} H ${from.x + stub} V ${below} H ${to.x - stub} V ${to.y} H ${to.x}`;
}
