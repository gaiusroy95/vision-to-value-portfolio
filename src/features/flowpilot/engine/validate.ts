import { getDefinition } from "./catalog";
import { ancestors, descendants, topologicalOrder } from "./graph";
import { LIMITS, type Workflow, type WorkflowNode } from "./model";
import { checkTemplate, isValidPath, pathRoot } from "./paths";

/**
 * Workflow validation (ADR 0008). Errors block execution; warnings don't.
 * Every issue names the node or edge it belongs to so the editor can point at it.
 */

export type IssueSeverity = "error" | "warning";

export interface ValidationIssue {
  severity: IssueSeverity;
  code: string;
  message: string;
  nodeId?: string;
  edgeId?: string;
  field?: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  errors: number;
  warnings: number;
}

export function validateWorkflow(workflow: Workflow): ValidationResult {
  const issues: ValidationIssue[] = [];
  const error = (code: string, message: string, extra: Partial<ValidationIssue> = {}) =>
    issues.push({ severity: "error", code, message, ...extra });
  const warning = (code: string, message: string, extra: Partial<ValidationIssue> = {}) =>
    issues.push({ severity: "warning", code, message, ...extra });

  const { nodes, edges } = workflow;
  const label = (node: WorkflowNode) => node.label.trim() || node.id;

  /* Size */
  if (nodes.length === 0) error("empty", "Add a trigger to start the workflow.");
  if (nodes.length > LIMITS.maxNodes) {
    error("too_many_nodes", `A workflow can have at most ${LIMITS.maxNodes} steps.`);
  }
  if (edges.length > LIMITS.maxEdges) {
    error("too_many_edges", `A workflow can have at most ${LIMITS.maxEdges} connections.`);
  }

  /* Nodes */
  const byId = new Map<string, WorkflowNode>();
  for (const node of nodes) {
    if (byId.has(node.id)) error("duplicate_node_id", `Two steps share the id "${node.id}".`);
    byId.set(node.id, node);
  }

  const triggers = nodes.filter((n) => getDefinition(n.type)?.kind === "trigger");
  if (nodes.length > 0 && triggers.length === 0) {
    error("no_trigger", "The workflow needs a trigger: the event that starts it.");
  }
  for (const extra of triggers.slice(1)) {
    error("multiple_triggers", "Only one trigger is allowed per workflow.", { nodeId: extra.id });
  }

  for (const node of nodes) {
    const definition = getDefinition(node.type);
    if (!definition) {
      error("unknown_type", `"${node.type}" is not a known step type.`, { nodeId: node.id });
      continue;
    }
    if (!node.label.trim()) error("missing_label", "Give this step a name.", { nodeId: node.id });
    if (node.label.length > LIMITS.maxLabelChars) {
      error("label_too_long", `Names are limited to ${LIMITS.maxLabelChars} characters.`, {
        nodeId: node.id,
      });
    }
    if (node.errorPolicy) {
      const { retries, onError } = node.errorPolicy;
      if (definition.kind !== "action") {
        error("invalid_error_policy", "Only actions can retry or continue after an error.", {
          nodeId: node.id,
        });
      } else if (!Number.isInteger(retries) || retries < 0 || retries > LIMITS.maxRetries) {
        error("invalid_error_policy", `Retries must be between 0 and ${LIMITS.maxRetries}.`, {
          nodeId: node.id,
        });
      } else if (onError !== "stop" && onError !== "continue") {
        error("invalid_error_policy", "On error must be stop or continue.", { nodeId: node.id });
      }
    }
  }

  /* Edges */
  const seen = new Set<string>();
  for (const edge of edges) {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    if (!source || !target) {
      error("edge_missing_node", "A connection points to a step that does not exist.", {
        edgeId: edge.id,
      });
      continue;
    }
    if (edge.source === edge.target) {
      error("edge_self_loop", "A step cannot connect to itself.", {
        edgeId: edge.id,
        nodeId: source.id,
      });
    }
    const sourceDefinition = getDefinition(source.type);
    if (sourceDefinition && !sourceDefinition.ports.includes(edge.sourcePort)) {
      error("edge_invalid_port", `"${label(source)}" has no "${edge.sourcePort}" output.`, {
        edgeId: edge.id,
        nodeId: source.id,
      });
    }
    if (getDefinition(target.type)?.kind === "trigger") {
      error("edge_into_trigger", "Nothing can connect into the trigger.", {
        edgeId: edge.id,
        nodeId: target.id,
      });
    }
    const key = `${edge.source}:${edge.sourcePort}->${edge.target}`;
    if (seen.has(key)) {
      error("edge_duplicate", "This connection exists twice.", { edgeId: edge.id });
    }
    seen.add(key);
  }

  /* Structure */
  const { cyclic } = topologicalOrder(workflow);
  if (cyclic.length > 0) {
    const names = cyclic.map((id) => label(byId.get(id)!)).join(" → ");
    error("cycle", `These steps form a loop, so the run could never finish: ${names}.`, {
      nodeId: cyclic[0],
    });
  }

  const trigger = triggers[0];
  if (trigger) {
    const reachable = descendants(workflow, trigger.id);
    for (const node of nodes) {
      if (node.id !== trigger.id && !reachable.has(node.id)) {
        warning(
          "unreachable",
          `"${label(node)}" is not connected to the trigger and will not run.`,
          {
            nodeId: node.id,
          },
        );
      }
    }
  }

  for (const node of nodes) {
    if (getDefinition(node.type)?.kind !== "condition") continue;
    if (!edges.some((e) => e.source === node.id)) {
      warning("dead_end_condition", `"${label(node)}" has no branches connected.`, {
        nodeId: node.id,
      });
    }
  }

  /* Configuration and data references */
  for (const node of nodes) {
    const definition = getDefinition(node.type);
    if (!definition) continue;
    // Data a step can read: the trigger payload plus whatever its ancestors write.
    const available = new Set(["trigger"]);
    if (cyclic.length === 0) {
      for (const id of ancestors(workflow, node.id)) {
        const writes = getDefinition(byId.get(id)?.type ?? "")?.writes;
        if (writes) available.add(writes);
      }
    }
    const checkReference = (path: string, field: string) => {
      const root = pathRoot(path);
      if (cyclic.length === 0 && !available.has(root)) {
        error("unavailable_reference", `Uses "${path}", but no earlier step produces "${root}".`, {
          nodeId: node.id,
          field,
        });
      }
    };

    for (const root of definition.requires ?? []) checkReference(root, "");

    for (const field of definition.fields) {
      const raw = node.config[field.key];
      const text = raw === undefined ? "" : String(raw).trim();
      const at = { nodeId: node.id, field: field.key };
      if (!text) {
        if (field.required) error("missing_config", `${field.label} is required.`, at);
        continue;
      }
      if (text.length > LIMITS.maxTextChars) {
        error(
          "config_too_long",
          `${field.label} is limited to ${LIMITS.maxTextChars} characters.`,
          at,
        );
        continue;
      }
      switch (field.kind) {
        case "number": {
          const value = Number(raw);
          if (!Number.isFinite(value))
            error("invalid_number", `${field.label} must be a number.`, at);
          else if (
            (field.min !== undefined && value < field.min) ||
            (field.max !== undefined && value > field.max)
          ) {
            error(
              "invalid_number",
              `${field.label} must be between ${field.min} and ${field.max}.`,
              at,
            );
          }
          break;
        }
        case "select":
          if (!field.options?.some((o) => o.value === text)) {
            error("invalid_option", `${field.label}: "${text}" is not an available option.`, at);
          }
          break;
        case "path":
          if (!isValidPath(text))
            error("invalid_path", `${field.label}: "${text}" is not a data path.`, at);
          else checkReference(text, field.key);
          break;
        case "template": {
          const check = checkTemplate(text);
          if (!check.ok) error("invalid_template", `${field.label}: ${check.reason}.`, at);
          else for (const path of check.paths) checkReference(path, field.key);
          break;
        }
        case "text":
          break;
      }
    }

    if (definition.type === "condition.if") {
      const operator = String(node.config.operator ?? "");
      const value = String(node.config.value ?? "").trim();
      if (operator !== "exists" && !value) {
        error("missing_config", "Value is required for this operator.", {
          nodeId: node.id,
          field: "value",
        });
      }
      if (
        (operator === "greater_than" || operator === "less_than") &&
        value &&
        !Number.isFinite(Number(value))
      ) {
        error("invalid_number", "Value must be a number for this comparison.", {
          nodeId: node.id,
          field: "value",
        });
      }
    }
  }

  const errors = issues.filter((i) => i.severity === "error").length;
  return { valid: errors === 0, issues, errors, warnings: issues.length - errors };
}
