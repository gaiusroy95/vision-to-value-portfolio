/**
 * FlowPilot workflow data model (ADR 0008).
 *
 * A workflow is a directed acyclic graph:
 * - nodes are steps (one trigger, any number of actions and conditions);
 * - edges connect an output port of one node to the input of another.
 *
 * The node's `type` names a definition in the catalog (catalog.ts), which
 * supplies its kind, configuration fields, ports and executor. The model is
 * plain JSON so it can be stored, validated and executed without the editor.
 */

export type NodeKind = "trigger" | "action" | "condition";

/** Output ports. Conditions use `true` / `false`; everything else uses `out`. */
export type PortId = "out" | "true" | "false";

export type ConfigValue = string | number;

export interface Position {
  x: number;
  y: number;
}

/** How an action reacts to a failure. Triggers and conditions always stop. */
export interface ErrorPolicy {
  /** Extra attempts after the first, for transient failures only. */
  retries: number;
  /** `stop` ends the run; `continue` records the failure and carries on. */
  onError: "stop" | "continue";
}

export interface WorkflowNode {
  id: string;
  type: string;
  label: string;
  position: Position;
  config: Record<string, ConfigValue>;
  errorPolicy?: ErrorPolicy;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  sourcePort: PortId;
  target: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

/** Hard limits. Validation and the stored-state schema both enforce them. */
export const LIMITS = {
  maxNodes: 24,
  maxEdges: 48,
  maxRetries: 3,
  maxLabelChars: 60,
  maxTextChars: 400,
  canvas: { width: 1400, height: 560 },
} as const;

export const DEFAULT_ERROR_POLICY: ErrorPolicy = { retries: 0, onError: "stop" };

/* ── Parser for untrusted input (session storage, imports) ─────────── */
// Hand-written instead of a schema library: this runs in the browser, and a
// validation library would cost more JavaScript than the whole engine.

type Json = Record<string, unknown>;

const ID = /^[a-z0-9-]{1,40}$/i;
const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const hasOnly = (value: Json, keys: readonly string[]) =>
  Object.keys(value).every((key) => keys.includes(key));
const isId = (value: unknown): value is string => typeof value === "string" && ID.test(value);
const isText = (value: unknown, max: number, min = 0): value is string =>
  typeof value === "string" && value.length >= min && value.length <= max;
const inRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

function parseNode(value: unknown): WorkflowNode | null {
  if (!isObject(value)) return null;
  if (!hasOnly(value, ["id", "type", "label", "position", "config", "errorPolicy"])) return null;
  const { id, type, label, position, config, errorPolicy } = value;
  if (!isId(id) || !isText(type, 40, 1) || !isText(label, LIMITS.maxLabelChars)) return null;
  if (!isObject(position) || !hasOnly(position, ["x", "y"])) return null;
  if (
    !inRange(position.x, 0, LIMITS.canvas.width) ||
    !inRange(position.y, 0, LIMITS.canvas.height)
  ) {
    return null;
  }
  if (!isObject(config)) return null;
  const entries = Object.entries(config);
  if (entries.length > 20) return null;
  for (const [key, entry] of entries) {
    if (key.length > 40) return null;
    if (!isText(entry, LIMITS.maxTextChars) && !inRange(entry, -1e9, 1e9)) return null;
  }
  const node: WorkflowNode = {
    id,
    type,
    label,
    position: { x: position.x, y: position.y },
    config: config as Record<string, ConfigValue>,
  };
  if (errorPolicy !== undefined) {
    if (!isObject(errorPolicy) || !hasOnly(errorPolicy, ["retries", "onError"])) return null;
    const { retries, onError } = errorPolicy;
    if (!Number.isInteger(retries) || !inRange(retries, 0, LIMITS.maxRetries)) return null;
    if (onError !== "stop" && onError !== "continue") return null;
    node.errorPolicy = { retries, onError };
  }
  return node;
}

function parseEdge(value: unknown): WorkflowEdge | null {
  if (!isObject(value) || !hasOnly(value, ["id", "source", "sourcePort", "target"])) return null;
  const { id, source, sourcePort, target } = value;
  if (!isId(id) || !isId(source) || !isId(target)) return null;
  if (sourcePort !== "out" && sourcePort !== "true" && sourcePort !== "false") return null;
  return { id, source, sourcePort, target };
}

/**
 * Parse untrusted JSON into a workflow, or null. Strict: unknown keys, wrong
 * types and anything over the limits are rejected. Never throws. Structural
 * rules (one trigger, no loops…) are checked separately by validateWorkflow.
 */
export function parseWorkflow(value: unknown): Workflow | null {
  if (!isObject(value) || !hasOnly(value, ["id", "name", "description", "nodes", "edges"])) {
    return null;
  }
  const { id, name, description, nodes, edges } = value;
  if (!isId(id) || !isText(name, LIMITS.maxLabelChars, 1)) return null;
  if (!isText(description, LIMITS.maxTextChars)) return null;
  if (!Array.isArray(nodes) || nodes.length > LIMITS.maxNodes) return null;
  if (!Array.isArray(edges) || edges.length > LIMITS.maxEdges) return null;
  const parsedNodes = nodes.map(parseNode);
  const parsedEdges = edges.map(parseEdge);
  if (parsedNodes.some((n) => n === null) || parsedEdges.some((e) => e === null)) return null;
  return {
    id,
    name,
    description,
    nodes: parsedNodes as WorkflowNode[],
    edges: parsedEdges as WorkflowEdge[],
  };
}
