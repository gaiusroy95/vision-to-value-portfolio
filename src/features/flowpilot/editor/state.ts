import { getDefinition } from "../engine/catalog";
import { createsCycle } from "../engine/graph";
import {
  type ConfigValue,
  DEFAULT_ERROR_POLICY,
  type ErrorPolicy,
  LIMITS,
  type PortId,
  type Position,
  type Workflow,
  type WorkflowNode,
} from "../engine/model";

/**
 * Editor state: a pure reducer over the workflow, with undo/redo.
 * The editor never executes anything; it only produces workflow JSON.
 */

export type Selection = { kind: "node"; id: string } | { kind: "edge"; id: string } | null;

export interface EditorState {
  templateId: string;
  workflow: Workflow;
  selection: Selection;
  past: Workflow[];
  future: Workflow[];
  /** Key of the last coalescing edit; typing in one field is one undo step. */
  lastEdit: string | null;
}

export type EditorAction =
  | { type: "load"; templateId: string; workflow: Workflow }
  | { type: "select"; selection: Selection }
  | { type: "addNode"; nodeType: string; position?: Position }
  | { type: "moveNode"; id: string; position: Position }
  | {
      type: "updateNode";
      id: string;
      patch: { label?: string; config?: Record<string, ConfigValue>; errorPolicy?: ErrorPolicy };
      /** Consecutive updates with the same key share one undo step. */
      coalesce?: string;
    }
  | { type: "removeNode"; id: string }
  | { type: "connect"; source: string; sourcePort: PortId; target: string }
  | { type: "removeEdge"; id: string }
  | { type: "undo" }
  | { type: "redo" };

const HISTORY_LIMIT = 50;
export const GRID = 8;

export const createEditorState = (templateId: string, workflow: Workflow): EditorState => ({
  templateId,
  workflow,
  selection: null,
  past: [],
  future: [],
  lastEdit: null,
});

export const snap = (value: number) => Math.round(value / GRID) * GRID;

/** Keep a node fully inside the canvas (node size from the editor geometry). */
export function clampPosition(position: Position, size = { width: 192, height: 88 }): Position {
  return {
    x: Math.min(Math.max(0, snap(position.x)), LIMITS.canvas.width - size.width),
    y: Math.min(Math.max(0, snap(position.y)), LIMITS.canvas.height - size.height),
  };
}

export type ConnectCheck = { ok: true } | { ok: false; reason: string };

/** Connection rules, checked before an edge is created. */
export function canConnect(
  workflow: Workflow,
  source: string,
  sourcePort: PortId,
  target: string,
): ConnectCheck {
  const from = workflow.nodes.find((n) => n.id === source);
  const to = workflow.nodes.find((n) => n.id === target);
  if (!from || !to) return { ok: false, reason: "Both steps must exist." };
  if (source === target) return { ok: false, reason: "A step cannot connect to itself." };
  const fromDefinition = getDefinition(from.type);
  if (!fromDefinition?.ports.includes(sourcePort)) {
    return { ok: false, reason: `"${from.label}" has no ${sourcePort} output.` };
  }
  if (getDefinition(to.type)?.kind === "trigger") {
    return { ok: false, reason: "Nothing can connect into a trigger." };
  }
  if (
    workflow.edges.some(
      (e) => e.source === source && e.sourcePort === sourcePort && e.target === target,
    )
  ) {
    return { ok: false, reason: "These steps are already connected." };
  }
  if (workflow.edges.length >= LIMITS.maxEdges) {
    return { ok: false, reason: `A workflow can have at most ${LIMITS.maxEdges} connections.` };
  }
  if (createsCycle(workflow, source, target)) {
    return { ok: false, reason: "That connection would create a loop." };
  }
  return { ok: true };
}

/** Next free id for a node type, e.g. "email-send-2". */
function nextId(workflow: Workflow, nodeType: string, prefix = "n") {
  const base = `${prefix}-${nodeType.replace(/[^a-z0-9]+/gi, "-")}`.toLowerCase();
  let i = 1;
  while (workflow.nodes.some((n) => n.id === `${base}-${i}`)) i++;
  return `${base}-${i}`;
}

function edgeId(workflow: Workflow) {
  let i = workflow.edges.length + 1;
  while (workflow.edges.some((e) => e.id === `e-${i}`)) i++;
  return `e-${i}`;
}

/** First grid position not covered by another node, scanning columns. */
export function freePosition(workflow: Workflow): Position {
  for (let x = 24; x <= LIMITS.canvas.width - 192; x += 232) {
    for (let y = 24; y <= LIMITS.canvas.height - 88; y += 112) {
      const taken = workflow.nodes.some(
        (n) => Math.abs(n.position.x - x) < 192 && Math.abs(n.position.y - y) < 100,
      );
      if (!taken) return { x, y };
    }
  }
  return { x: 24, y: 24 };
}

/** Apply a workflow change and record it for undo. */
function commit(
  state: EditorState,
  workflow: Workflow,
  selection = state.selection,
  coalesce: string | null = null,
): EditorState {
  if (workflow === state.workflow) return state;
  const merge = coalesce !== null && coalesce === state.lastEdit;
  return {
    ...state,
    workflow,
    selection,
    past: merge ? state.past : [...state.past, state.workflow].slice(-HISTORY_LIMIT),
    future: [],
    lastEdit: coalesce,
  };
}

const replaceNode = (workflow: Workflow, id: string, fn: (node: WorkflowNode) => WorkflowNode) => ({
  ...workflow,
  nodes: workflow.nodes.map((node) => (node.id === id ? fn(node) : node)),
});

const selectionExists = (workflow: Workflow, selection: Selection): Selection => {
  if (!selection) return null;
  const list = selection.kind === "node" ? workflow.nodes : workflow.edges;
  return list.some((item) => item.id === selection.id) ? selection : null;
};

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  const { workflow } = state;
  switch (action.type) {
    case "load":
      return createEditorState(action.templateId, action.workflow);

    case "select":
      return {
        ...state,
        selection: selectionExists(workflow, action.selection),
        lastEdit: null,
      };

    case "addNode": {
      const definition = getDefinition(action.nodeType);
      if (!definition || workflow.nodes.length >= LIMITS.maxNodes) return state;
      const node: WorkflowNode = {
        id: nextId(workflow, definition.type),
        type: definition.type,
        label: definition.title,
        position: clampPosition(action.position ?? freePosition(workflow)),
        config: { ...definition.defaults },
        ...(definition.kind === "action" ? { errorPolicy: { ...DEFAULT_ERROR_POLICY } } : {}),
      };
      return commit(
        state,
        { ...workflow, nodes: [...workflow.nodes, node] },
        {
          kind: "node",
          id: node.id,
        },
      );
    }

    case "moveNode": {
      const node = workflow.nodes.find((n) => n.id === action.id);
      if (!node) return state;
      const position = clampPosition(action.position);
      if (position.x === node.position.x && position.y === node.position.y) return state;
      return commit(
        state,
        replaceNode(workflow, action.id, (n) => ({ ...n, position })),
      );
    }

    case "updateNode": {
      if (!workflow.nodes.some((n) => n.id === action.id)) return state;
      const { label, config, errorPolicy } = action.patch;
      return commit(
        state,
        replaceNode(workflow, action.id, (n) => ({
          ...n,
          ...(label !== undefined ? { label: label.slice(0, LIMITS.maxLabelChars) } : {}),
          ...(config ? { config: { ...n.config, ...config } } : {}),
          ...(errorPolicy ? { errorPolicy } : {}),
        })),
        state.selection,
        action.coalesce ? `${action.id}:${action.coalesce}` : null,
      );
    }

    case "removeNode": {
      if (!workflow.nodes.some((n) => n.id === action.id)) return state;
      return commit(
        state,
        {
          ...workflow,
          nodes: workflow.nodes.filter((n) => n.id !== action.id),
          edges: workflow.edges.filter((e) => e.source !== action.id && e.target !== action.id),
        },
        null,
      );
    }

    case "connect": {
      if (!canConnect(workflow, action.source, action.sourcePort, action.target).ok) return state;
      const edge = {
        id: edgeId(workflow),
        source: action.source,
        sourcePort: action.sourcePort,
        target: action.target,
      };
      return commit(state, { ...workflow, edges: [...workflow.edges, edge] });
    }

    case "removeEdge": {
      if (!workflow.edges.some((e) => e.id === action.id)) return state;
      return commit(
        state,
        { ...workflow, edges: workflow.edges.filter((e) => e.id !== action.id) },
        state.selection?.kind === "edge" && state.selection.id === action.id
          ? null
          : state.selection,
      );
    }

    case "undo": {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return {
        ...state,
        workflow: previous,
        past: state.past.slice(0, -1),
        future: [workflow, ...state.future].slice(0, HISTORY_LIMIT),
        selection: selectionExists(previous, state.selection),
        lastEdit: null,
      };
    }

    case "redo": {
      const next = state.future[0];
      if (!next) return state;
      return {
        ...state,
        workflow: next,
        past: [...state.past, workflow].slice(-HISTORY_LIMIT),
        future: state.future.slice(1),
        selection: selectionExists(next, state.selection),
        lastEdit: null,
      };
    }
  }
}
