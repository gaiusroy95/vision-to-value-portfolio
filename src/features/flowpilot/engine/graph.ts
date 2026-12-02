import { type Workflow, type WorkflowEdge, type WorkflowNode } from "./model";

/** Graph helpers. Pure functions over the workflow model. */

/** Reading order on the canvas: left to right, then top to bottom, then id. */
export const byPosition = (a: WorkflowNode, b: WorkflowNode) =>
  a.position.x - b.position.x || a.position.y - b.position.y || a.id.localeCompare(b.id);

const PORT_ORDER = { true: 0, out: 1, false: 2 } as const;

/** Outgoing edges in a stable order: by port (true, out, false), then target position. */
export function outgoing(workflow: Workflow, nodeId: string): WorkflowEdge[] {
  const nodes = new Map(workflow.nodes.map((n) => [n.id, n]));
  return workflow.edges
    .filter((e) => e.source === nodeId)
    .sort((a, b) => {
      const port = PORT_ORDER[a.sourcePort] - PORT_ORDER[b.sourcePort];
      if (port !== 0) return port;
      const na = nodes.get(a.target);
      const nb = nodes.get(b.target);
      return na && nb ? byPosition(na, nb) : a.id.localeCompare(b.id);
    });
}

export const incoming = (workflow: Workflow, nodeId: string) =>
  workflow.edges.filter((e) => e.target === nodeId);

/**
 * Kahn's algorithm with a deterministic tie-break (canvas reading order).
 * Returns the order, plus any nodes left over because they sit on a cycle.
 */
export function topologicalOrder(workflow: Workflow): { order: string[]; cyclic: string[] } {
  const ids = new Set(workflow.nodes.map((n) => n.id));
  const edges = workflow.edges.filter((e) => ids.has(e.source) && ids.has(e.target));
  const indegree = new Map(workflow.nodes.map((n) => [n.id, 0]));
  for (const edge of edges) indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1);

  const ready = workflow.nodes.filter((n) => indegree.get(n.id) === 0).sort(byPosition);
  const nodes = new Map(workflow.nodes.map((n) => [n.id, n]));
  const order: string[] = [];

  while (ready.length > 0) {
    const node = ready.shift()!;
    order.push(node.id);
    for (const edge of edges.filter((e) => e.source === node.id)) {
      const remaining = (indegree.get(edge.target) ?? 0) - 1;
      indegree.set(edge.target, remaining);
      if (remaining === 0) {
        ready.push(nodes.get(edge.target)!);
        ready.sort(byPosition);
      }
    }
  }
  const done = new Set(order);
  return { order, cyclic: workflow.nodes.filter((n) => !done.has(n.id)).map((n) => n.id) };
}

/** Would adding source → target close a loop? (Is source reachable from target?) */
export function createsCycle(workflow: Workflow, source: string, target: string): boolean {
  if (source === target) return true;
  return descendants(workflow, target).has(source);
}

/** Every node reachable from `start` (excluding `start` itself unless on a loop). */
export function descendants(workflow: Workflow, start: string): Set<string> {
  const seen = new Set<string>();
  const stack = [start];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const edge of workflow.edges) {
      if (edge.source === current && !seen.has(edge.target)) {
        seen.add(edge.target);
        stack.push(edge.target);
      }
    }
  }
  return seen;
}

/** Every node with a path to `nodeId`. */
export function ancestors(workflow: Workflow, nodeId: string): Set<string> {
  const seen = new Set<string>();
  const stack = [nodeId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const edge of workflow.edges) {
      if (edge.target === current && !seen.has(edge.source)) {
        seen.add(edge.source);
        stack.push(edge.source);
      }
    }
  }
  return seen;
}
