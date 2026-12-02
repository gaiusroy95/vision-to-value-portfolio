"use client";

import { type ReactNode, useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Label, Text } from "@/components/ui/Typography";
import { cn } from "@/lib/utils/cn";

import { type ConfigField, getDefinition } from "../engine/catalog";
import {
  type ConfigValue,
  DEFAULT_ERROR_POLICY,
  type ErrorPolicy,
  LIMITS,
  type PortId,
  type Workflow,
  type WorkflowNode,
} from "../engine/model";
import { type ValidationResult } from "../engine/validate";
import { canConnect, type Selection } from "./state";

export const controlClass =
  "w-full min-h-11 border border-border-control bg-bg px-3 py-2 text-body-s text-fg placeholder:text-fg-subtle disabled:opacity-50";

const smallAction =
  "min-h-11 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg is-disabled:opacity-40";

const PORT_LABEL: Record<PortId, string> = { out: "Next", true: "If yes", false: "If no" };

interface InspectorProps {
  workflow: Workflow;
  selection: Selection;
  validation: ValidationResult;
  onSelect: (selection: Selection) => void;
  onUpdate: (
    id: string,
    patch: { label?: string; config?: Record<string, ConfigValue>; errorPolicy?: ErrorPolicy },
    coalesce?: string,
  ) => void;
  onConnect: (source: string, port: PortId, target: string) => void;
  onRemoveEdge: (id: string) => void;
  onRemoveNode: (id: string) => void;
}

export function Inspector(props: InspectorProps) {
  const { workflow, selection } = props;
  const node =
    selection?.kind === "node" ? workflow.nodes.find((n) => n.id === selection.id) : undefined;
  const edge =
    selection?.kind === "edge" ? workflow.edges.find((e) => e.id === selection.id) : undefined;

  return (
    <section
      aria-labelledby="flowpilot-inspector"
      className="flex min-w-0 flex-col border border-border bg-surface-1"
    >
      <header className="flex min-h-12 items-center justify-between gap-4 border-b border-border px-5 py-2">
        <h2 id="flowpilot-inspector" className="font-mono text-label text-fg-subtle uppercase">
          Inspector
        </h2>
        {selection && (
          <button type="button" onClick={() => props.onSelect(null)} className={smallAction}>
            Workflow overview
          </button>
        )}
      </header>
      <div className="flex flex-col gap-6 px-5 py-5">
        {node ? (
          <NodeInspector key={node.id} node={node} {...props} />
        ) : edge ? (
          <EdgeInspector edgeId={edge.id} {...props} />
        ) : (
          <Overview {...props} />
        )}
      </div>
    </section>
  );
}

/* ── Overview: issues and how-to ─────────────────────────────────────── */

function Overview({ workflow, validation, onSelect }: InspectorProps) {
  const labelOf = (id?: string) => workflow.nodes.find((n) => n.id === id)?.label ?? "Workflow";
  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="font-display text-heading-m text-fg">{workflow.name}</p>
        <Text size="body-s" tone="muted">
          {workflow.description}
        </Text>
        <Label>
          {workflow.nodes.length} steps · {workflow.edges.length} connections
        </Label>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="font-mono text-label text-fg-subtle uppercase">Validation</h3>
        {validation.issues.length === 0 ? (
          <StatusIndicator tone="live" label="Valid · ready to run" />
        ) : (
          <ul role="list" className="flex flex-col border-t border-border">
            {validation.issues.map((issue, i) => (
              <li key={`${issue.code}-${i}`} className="border-b border-border">
                <button
                  type="button"
                  disabled={!issue.nodeId && !issue.edgeId}
                  onClick={() =>
                    onSelect(
                      issue.nodeId
                        ? { kind: "node", id: issue.nodeId }
                        : issue.edgeId
                          ? { kind: "edge", id: issue.edgeId }
                          : null,
                    )
                  }
                  className="flex w-full flex-col items-start gap-1 py-3 text-left transition-feedback is-hover:bg-surface-2"
                >
                  <StatusIndicator
                    tone={issue.severity === "error" ? "danger" : "warning"}
                    label={`${issue.severity} · ${issue.nodeId ? labelOf(issue.nodeId) : issue.edgeId ? "Connection" : "Workflow"}`}
                  />
                  <span className="text-body-s text-fg-muted">{issue.message}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2 text-body-s text-fg-muted">
        <h3 className="font-mono text-label text-fg-subtle uppercase">Editing</h3>
        <p>Select a step to change its settings, error handling and connections.</p>
        <p>
          With a pointer, drag a step to move it, or drag from the square on its right edge onto
          another step to connect them. With a keyboard, Tab to a step, use the arrow keys to move
          it and Enter to edit it.
        </p>
      </div>
    </>
  );
}

/* ── Node ────────────────────────────────────────────────────────────── */

function Row({
  label,
  htmlFor,
  children,
  hint,
  error,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
  hint?: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="font-mono text-label text-fg-subtle uppercase">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${htmlFor}-hint`} className="text-body-s text-fg-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${htmlFor}-error`} className="text-body-s text-status-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function FieldControl({
  field,
  value,
  id,
  invalid,
  onChange,
}: {
  field: ConfigField;
  value: ConfigValue | undefined;
  id: string;
  invalid: boolean;
  onChange: (value: ConfigValue) => void;
}) {
  const describedBy =
    [field.help && `${id}-hint`, invalid && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    "aria-invalid": invalid || undefined,
    "aria-describedby": describedBy,
    className: cn(controlClass, invalid && "border-status-danger"),
  };
  if (field.kind === "select") {
    return (
      <select {...common} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
        {!field.options?.some((o) => o.value === value) && <option value="">Choose…</option>}
        {field.options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  if (field.kind === "number") {
    return (
      <input
        {...common}
        type="number"
        inputMode="numeric"
        min={field.min}
        max={field.max}
        value={value === undefined ? "" : String(value)}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      />
    );
  }
  if (field.multiline) {
    return (
      <textarea
        {...common}
        rows={3}
        maxLength={LIMITS.maxTextChars}
        value={String(value ?? "")}
        onChange={(e) => onChange(e.target.value)}
        className={cn(common.className, "resize-y font-mono")}
      />
    );
  }
  return (
    <input
      {...common}
      type="text"
      spellCheck={field.kind === "text"}
      maxLength={LIMITS.maxTextChars}
      value={String(value ?? "")}
      onChange={(e) => onChange(e.target.value)}
      className={cn(common.className, field.kind !== "text" && "font-mono")}
    />
  );
}

const FIELD_HINT: Partial<Record<ConfigField["kind"], string>> = {
  template: "Text with {{data.path}} placeholders.",
  path: "A data path, e.g. invoice.amount.",
};

function NodeInspector({
  node,
  workflow,
  validation,
  onUpdate,
  onConnect,
  onRemoveEdge,
  onRemoveNode,
  onSelect,
}: InspectorProps & { node: WorkflowNode }) {
  const definition = getDefinition(node.type);
  const base = useId();
  const issues = validation.issues.filter((i) => i.nodeId === node.id);
  const fieldError = (key: string) => issues.find((i) => i.field === key)?.message;
  const nodeIssues = issues.filter((i) => !i.field);

  if (!definition) {
    return (
      <div className="flex flex-col gap-4">
        <StatusIndicator tone="danger" label="Unknown step type" />
        <Button variant="secondary" plain onClick={() => onRemoveNode(node.id)}>
          Delete step
        </Button>
      </div>
    );
  }

  const policy = node.errorPolicy ?? DEFAULT_ERROR_POLICY;

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Label>{definition.kind}</Label>
          {definition.integration && (
            <StatusIndicator
              tone="info"
              variant="badge"
              label={`Simulated ${definition.integration}`}
            />
          )}
        </div>
        <p className="font-display text-heading-m text-fg">{definition.title}</p>
        <Text size="body-s" tone="muted">
          {definition.summary}
        </Text>
      </div>

      {nodeIssues.length > 0 && (
        <ul role="list" className="flex flex-col gap-2">
          {nodeIssues.map((issue, i) => (
            <li key={i} className="flex flex-col gap-1 border-l-2 border-status-danger pl-3">
              <span className="text-body-s text-fg-muted">{issue.message}</span>
            </li>
          ))}
        </ul>
      )}

      <Row label="Name" htmlFor={`${base}-label`} error={fieldError("label")}>
        <input
          id={`${base}-label`}
          type="text"
          maxLength={LIMITS.maxLabelChars}
          value={node.label}
          onChange={(e) => onUpdate(node.id, { label: e.target.value }, "label")}
          className={controlClass}
        />
      </Row>

      {definition.fields.map((field) => {
        const id = `${base}-${field.key}`;
        const error = fieldError(field.key);
        return (
          <Row
            key={field.key}
            label={`${field.label}${field.required ? "" : " (optional)"}`}
            htmlFor={id}
            hint={field.help ?? FIELD_HINT[field.kind]}
            error={error}
          >
            <FieldControl
              id={id}
              field={field}
              value={node.config[field.key]}
              invalid={Boolean(error)}
              onChange={(value) => onUpdate(node.id, { config: { [field.key]: value } }, field.key)}
            />
          </Row>
        );
      })}

      {definition.kind === "action" && (
        <fieldset className="flex flex-col gap-4 border-t border-border pt-5">
          <legend className="font-mono text-label text-fg-subtle uppercase">Error handling</legend>
          <div className="grid grid-cols-2 gap-4">
            <Row label="Retries" htmlFor={`${base}-retries`}>
              <select
                id={`${base}-retries`}
                value={policy.retries}
                onChange={(e) =>
                  onUpdate(node.id, { errorPolicy: { ...policy, retries: Number(e.target.value) } })
                }
                className={controlClass}
              >
                {Array.from({ length: LIMITS.maxRetries + 1 }, (_, n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Row>
            <Row label="On failure" htmlFor={`${base}-onerror`}>
              <select
                id={`${base}-onerror`}
                value={policy.onError}
                onChange={(e) =>
                  onUpdate(node.id, {
                    errorPolicy: { ...policy, onError: e.target.value as ErrorPolicy["onError"] },
                  })
                }
                className={controlClass}
              >
                <option value="stop">Stop the run</option>
                <option value="continue">Continue</option>
              </select>
            </Row>
          </div>
          <p className="text-body-s text-fg-subtle">
            Only temporary failures, such as a service being unavailable, are retried.
          </p>
        </fieldset>
      )}

      <Connections
        node={node}
        workflow={workflow}
        onConnect={onConnect}
        onRemoveEdge={onRemoveEdge}
        onSelect={onSelect}
      />

      <div className="border-t border-border pt-5">
        <Button variant="secondary" plain onClick={() => onRemoveNode(node.id)}>
          Delete step
        </Button>
      </div>
    </>
  );
}

/* ── Connections (keyboard-accessible alternative to dragging) ───────── */

function Connections({
  node,
  workflow,
  onConnect,
  onRemoveEdge,
  onSelect,
}: Pick<InspectorProps, "workflow" | "onConnect" | "onRemoveEdge" | "onSelect"> & {
  node: WorkflowNode;
}) {
  const definition = getDefinition(node.type)!;
  const labelOf = (id: string) => workflow.nodes.find((n) => n.id === id)?.label || id;
  const incoming = workflow.edges.filter((e) => e.target === node.id);

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-5">
      <h3 className="font-mono text-label text-fg-subtle uppercase">Connections</h3>
      {definition.kind !== "trigger" && (
        <p className="text-body-s text-fg-muted">
          {incoming.length === 0
            ? "Nothing leads here yet, so this step will not run."
            : `Runs after: ${incoming.map((e) => labelOf(e.source)).join(" · ")}`}
        </p>
      )}
      {definition.ports.map((port) => (
        <PortConnections
          key={port}
          node={node}
          port={port}
          workflow={workflow}
          labelOf={labelOf}
          onConnect={onConnect}
          onRemoveEdge={onRemoveEdge}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

function PortConnections({
  node,
  port,
  workflow,
  labelOf,
  onConnect,
  onRemoveEdge,
}: Pick<InspectorProps, "workflow" | "onConnect" | "onRemoveEdge" | "onSelect"> & {
  node: WorkflowNode;
  port: PortId;
  labelOf: (id: string) => string;
}) {
  const [target, setTarget] = useState("");
  const id = useId();
  const edges = workflow.edges.filter((e) => e.source === node.id && e.sourcePort === port);
  const candidates = workflow.nodes.filter((n) => canConnect(workflow, node.id, port, n.id).ok);
  const chosen = candidates.some((c) => c.id === target) ? target : "";

  return (
    <div className="flex flex-col gap-2">
      <Label tone="default">{PORT_LABEL[port]}</Label>
      {edges.length > 0 && (
        <ul role="list" className="flex flex-col">
          {edges.map((edge) => (
            <li
              key={edge.id}
              className="flex items-center justify-between gap-3 border-b border-border"
            >
              <span className="text-body-s text-fg">→ {labelOf(edge.target)}</span>
              <button
                type="button"
                onClick={() => onRemoveEdge(edge.id)}
                aria-label={`Remove connection to ${labelOf(edge.target)}`}
                className={smallAction}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">
          Connect {PORT_LABEL[port].toLowerCase()} to
        </label>
        <select
          id={id}
          value={chosen}
          onChange={(e) => setTarget(e.target.value)}
          disabled={candidates.length === 0}
          className={controlClass}
        >
          <option value="">{candidates.length ? "Connect to…" : "No valid targets"}</option>
          {candidates.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.label || candidate.id}
            </option>
          ))}
        </select>
        <Button
          variant="secondary"
          plain
          disabled={!chosen}
          onClick={() => {
            onConnect(node.id, port, chosen);
            setTarget("");
          }}
        >
          Add
        </Button>
      </div>
    </div>
  );
}

/* ── Edge ────────────────────────────────────────────────────────────── */

function EdgeInspector({
  edgeId,
  workflow,
  onRemoveEdge,
  onSelect,
}: InspectorProps & { edgeId: string }) {
  const edge = workflow.edges.find((e) => e.id === edgeId)!;
  const labelOf = (id: string) => workflow.nodes.find((n) => n.id === id)?.label || id;
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label>Connection</Label>
        <p className="font-display text-heading-m text-fg">
          {labelOf(edge.source)} → {labelOf(edge.target)}
        </p>
        <Text size="body-s" tone="muted">
          Leaves from: {PORT_LABEL[edge.sourcePort]}.
        </Text>
      </div>
      <div className="flex flex-wrap gap-4">
        <Button variant="secondary" plain onClick={() => onRemoveEdge(edge.id)}>
          Remove connection
        </Button>
        <Button variant="ghost" onClick={() => onSelect({ kind: "node", id: edge.source })}>
          Edit {labelOf(edge.source)}
        </Button>
      </div>
    </>
  );
}
