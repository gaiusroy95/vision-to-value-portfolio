"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useRef,
  useState,
} from "react";

import { StatusIndicator, type StatusTone } from "@/components/ui/StatusIndicator";
import { cn } from "@/lib/utils/cn";

import { getDefinition } from "../engine/catalog";
import { LIMITS, type PortId, type Position, type Workflow } from "../engine/model";
import { edgePath, inputAnchor, NODE, outputAnchor } from "./geometry";
import { GRID, type Selection } from "./state";

/** How a node looks during a run. `running` is the step being played back. */
export type NodeRunState = "running" | "succeeded" | "failed" | "skipped";

interface CanvasProps {
  workflow: Workflow;
  selection: Selection;
  scale: number;
  runState: Map<string, NodeRunState>;
  activeEdges: Set<string>;
  issueCount: Map<string, number>;
  onSelect: (selection: Selection) => void;
  onMove: (id: string, position: Position) => void;
  onConnect: (source: string, port: PortId, target: string) => void;
  onRemove: (id: string) => void;
}

const KIND_LABEL = { trigger: "Trigger", action: "Action", condition: "Condition" } as const;

const RUN_LABEL: Record<NodeRunState, { tone: StatusTone; label: string; hollow?: boolean }> = {
  running: { tone: "info", label: "Running" },
  succeeded: { tone: "live", label: "Done" },
  failed: { tone: "danger", label: "Failed" },
  skipped: { tone: "neutral", label: "Skipped", hollow: true },
};

interface Drag {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  origin: Position;
  current: Position;
  moved: boolean;
}

interface Link {
  source: string;
  port: PortId;
  pointerId: number;
  from: Position;
  to: Position;
}

/**
 * Workflow canvas: an SVG edge layer under absolutely positioned HTML nodes,
 * scaled as one world. Pointer users drag nodes and drag from an output port
 * onto a node to connect; keyboard users move nodes with the arrow keys and
 * connect through the inspector.
 */
export function Canvas({
  workflow,
  selection,
  scale,
  runState,
  activeEdges,
  issueCount,
  onSelect,
  onMove,
  onConnect,
  onRemove,
}: CanvasProps) {
  const worldRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [link, setLink] = useState<Link | null>(null);
  const helpId = useId();

  const toWorld = (clientX: number, clientY: number): Position => {
    const rect = worldRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale };
  };

  const positionOf = (id: string): Position | undefined =>
    drag?.id === id ? drag.current : workflow.nodes.find((n) => n.id === id)?.position;

  /* Node drag */
  const onNodePointerDown = (event: PointerEvent<HTMLDivElement>, id: string) => {
    if (event.button !== 0) return;
    const node = workflow.nodes.find((n) => n.id === id);
    if (!node) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: node.position,
      current: node.position,
      moved: false,
    });
  };

  const onNodePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = (event.clientX - drag.startX) / scale;
    const dy = (event.clientY - drag.startY) / scale;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    const x = Math.min(Math.max(0, drag.origin.x + dx), LIMITS.canvas.width - NODE.width);
    const y = Math.min(Math.max(0, drag.origin.y + dy), LIMITS.canvas.height - NODE.height);
    setDrag({ ...drag, moved: true, current: { x, y } });
  };

  const onNodePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (drag.moved) onMove(drag.id, drag.current);
    onSelect({ kind: "node", id: drag.id });
    setDrag(null);
  };

  /* Connection drag from an output port */
  const onPortPointerDown = (
    event: PointerEvent<HTMLSpanElement>,
    source: string,
    port: PortId,
  ) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const position = positionOf(source);
    if (!position) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const from = outputAnchor(position, port);
    setLink({ source, port, pointerId: event.pointerId, from, to: from });
  };

  const onPortPointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    if (!link || event.pointerId !== link.pointerId) return;
    setLink({ ...link, to: toWorld(event.clientX, event.clientY) });
  };

  const onPortPointerUp = (event: PointerEvent<HTMLSpanElement>) => {
    if (!link || event.pointerId !== link.pointerId) return;
    const hit = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-node-id]");
    const target = hit?.dataset.nodeId;
    if (target && target !== link.source) onConnect(link.source, link.port, target);
    setLink(null);
  };

  /* Keyboard */
  const onNodeKeyDown = (event: KeyboardEvent<HTMLDivElement>, id: string) => {
    const position = workflow.nodes.find((n) => n.id === id)?.position;
    if (!position) return;
    const step = event.shiftKey ? GRID * 5 : GRID;
    const moves: Record<string, Position> = {
      ArrowLeft: { x: position.x - step, y: position.y },
      ArrowRight: { x: position.x + step, y: position.y },
      ArrowUp: { x: position.x, y: position.y - step },
      ArrowDown: { x: position.x, y: position.y + step },
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      onMove(id, move);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect({ kind: "node", id });
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove(id);
    } else if (event.key === "Escape") {
      onSelect(null);
    }
  };

  const nodesById = new Map(workflow.nodes.map((n) => [n.id, n]));
  const world: CSSProperties = {
    width: LIMITS.canvas.width,
    height: LIMITS.canvas.height,
    transform: `scale(${scale})`,
  };

  return (
    <div
      className="relative"
      style={{ width: LIMITS.canvas.width * scale, height: LIMITS.canvas.height * scale }}
    >
      <p id={helpId} className="sr-only">
        Steps are listed in canvas order. Arrow keys move the focused step, Shift moves further,
        Delete removes it. Edit settings and connections in the inspector.
      </p>
      <div
        ref={worldRef}
        className="absolute top-0 left-0 origin-top-left"
        style={world}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget) onSelect(null);
        }}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-visible"
          width={LIMITS.canvas.width}
          height={LIMITS.canvas.height}
        >
          {workflow.edges.map((edge) => {
            const source = positionOf(edge.source);
            const target = positionOf(edge.target);
            if (!source || !target || !nodesById.has(edge.target)) return null;
            const from = outputAnchor(source, edge.sourcePort);
            const to = inputAnchor(target);
            const d = edgePath(from, to);
            const active = activeEdges.has(edge.id);
            const selected = selection?.kind === "edge" && selection.id === edge.id;
            const stroke = selected
              ? "stroke-fg"
              : active
                ? "stroke-accent-signal"
                : "stroke-border-control";
            const fill = selected
              ? "fill-fg"
              : active
                ? "fill-accent-signal"
                : "fill-border-control";
            return (
              <g key={edge.id}>
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={14}
                  className="cursor-pointer"
                  pointerEvents="stroke"
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    onSelect({ kind: "edge", id: edge.id });
                  }}
                />
                <path
                  d={d}
                  fill="none"
                  className={cn(
                    "pointer-events-none fill-none transition-feedback",
                    stroke,
                    active ? "stroke-2" : "stroke-1",
                  )}
                />
                <rect
                  x={to.x - 6}
                  y={to.y - 3}
                  width={6}
                  height={6}
                  className={cn(fill, "pointer-events-none stroke-0")}
                />
                {edge.sourcePort !== "out" && (
                  <text
                    x={from.x + 12}
                    y={edge.sourcePort === "true" ? from.y - 8 : from.y + 18}
                    textAnchor="start"
                    className="pointer-events-none fill-fg-subtle font-mono text-label uppercase"
                  >
                    {edge.sourcePort === "true" ? "Yes" : "No"}
                  </text>
                )}
              </g>
            );
          })}
          {link && (
            <path
              d={`M ${link.from.x} ${link.from.y} L ${link.to.x} ${link.to.y}`}
              fill="none"
              strokeDasharray="4 4"
              className="stroke-accent-signal stroke-2"
            />
          )}
        </svg>

        <ul role="list" aria-label="Workflow steps" aria-describedby={helpId}>
          {[...workflow.nodes]
            .sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y)
            .map((node) => {
              const definition = getDefinition(node.type);
              const position = positionOf(node.id) ?? node.position;
              const selected = selection?.kind === "node" && selection.id === node.id;
              const state = runState.get(node.id);
              const issues = issueCount.get(node.id) ?? 0;
              const kind = definition ? KIND_LABEL[definition.kind] : "Unknown";
              // The visible text (kind, title, status) is the accessible name, so
              // what sighted and speech-input users see matches what is announced.
              // Extra context goes into the description.
              const descriptionId = `${helpId}-${node.id}`;
              const description = [
                definition?.integration ? `Simulated ${definition.integration} step.` : null,
                definition?.title && definition.title !== (node.label || node.id)
                  ? `Step type: ${definition.title}.`
                  : null,
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <li key={node.id}>
                  {description && (
                    <span id={descriptionId} className="sr-only">
                      {description}
                    </span>
                  )}
                  <div
                    role="button"
                    tabIndex={0}
                    data-node-id={node.id}
                    aria-pressed={selected}
                    aria-describedby={description ? descriptionId : undefined}
                    onPointerDown={(event) => onNodePointerDown(event, node.id)}
                    onPointerMove={onNodePointerMove}
                    onPointerUp={onNodePointerUp}
                    onPointerCancel={() => setDrag(null)}
                    onKeyDown={(event) => onNodeKeyDown(event, node.id)}
                    style={{ left: position.x, top: position.y }}
                    className={cn(
                      "absolute flex h-22 w-48 cursor-grab touch-none flex-col justify-between border bg-surface-1 px-3 py-2 transition-feedback select-none",
                      drag?.id === node.id && drag.moved && "cursor-grabbing",
                      selected
                        ? "border-accent-signal"
                        : state === "running"
                          ? "border-accent-signal"
                          : state === "failed" || issues > 0
                            ? "border-status-danger"
                            : "border-border-strong is-hover:border-border-control",
                      state === "skipped" && "opacity-60",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-label text-fg-subtle uppercase">{kind}</span>
                      {definition?.integration && (
                        <span className="font-mono text-label text-status-info uppercase">Sim</span>
                      )}
                    </span>
                    <span className="truncate text-body-s font-medium text-fg">
                      {node.label || node.id}
                    </span>
                    <span className="flex min-h-5 items-center">
                      {state ? (
                        <StatusIndicator
                          tone={RUN_LABEL[state].tone}
                          label={RUN_LABEL[state].label}
                          hollow={RUN_LABEL[state].hollow}
                        />
                      ) : issues > 0 ? (
                        <StatusIndicator
                          tone="danger"
                          label={`${issues} issue${issues > 1 ? "s" : ""}`}
                        />
                      ) : (
                        <span className="truncate font-mono text-label text-fg-subtle uppercase">
                          {definition?.title ?? node.type}
                        </span>
                      )}
                    </span>

                    {definition?.kind !== "trigger" && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 border border-border-control bg-bg"
                      />
                    )}
                    {definition?.ports.map((port) => (
                      <span
                        key={port}
                        aria-hidden="true"
                        title={`Drag to connect${port === "out" ? "" : ` (${port === "true" ? "yes" : "no"})`}`}
                        onPointerDown={(event) => onPortPointerDown(event, node.id, port)}
                        onPointerMove={onPortPointerMove}
                        onPointerUp={onPortPointerUp}
                        onPointerCancel={() => setLink(null)}
                        style={{ top: outputAnchor({ x: 0, y: 0 }, port).y }}
                        className="absolute -right-2 size-4 -translate-y-1/2 cursor-crosshair touch-none border border-accent-signal bg-bg transition-feedback is-hover:bg-accent-signal"
                      />
                    ))}
                  </div>
                </li>
              );
            })}
        </ul>
      </div>
    </div>
  );
}
