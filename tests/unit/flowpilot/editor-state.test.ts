import { describe, expect, it } from "vitest";

import {
  canConnect,
  createEditorState,
  type EditorAction,
  editorReducer,
  type EditorState,
} from "@/features/flowpilot/editor/state";
import { LIMITS } from "@/features/flowpilot/engine/model";
import { getTemplate } from "@/features/flowpilot/engine/templates";
import { validateWorkflow } from "@/features/flowpilot/engine/validate";

const start = () => createEditorState("onboarding", getTemplate("onboarding")!.workflow);
const apply = (state: EditorState, ...actions: EditorAction[]) =>
  actions.reduce(editorReducer, state);

describe("editor reducer", () => {
  it("adds a node with catalog defaults at a free position and selects it", () => {
    const state = apply(start(), { type: "addNode", nodeType: "email.send" });
    const node = state.workflow.nodes.at(-1)!;
    expect(node).toMatchObject({
      type: "email.send",
      label: "Send email",
      errorPolicy: { retries: 0, onError: "stop" },
    });
    expect(state.selection).toEqual({ kind: "node", id: node.id });
    const overlaps = state.workflow.nodes.filter(
      (n) =>
        n.id !== node.id &&
        Math.abs(n.position.x - node.position.x) < 192 &&
        Math.abs(n.position.y - node.position.y) < 88,
    );
    expect(overlaps).toEqual([]);
  });

  it("ignores unknown node types and respects the node limit", () => {
    const s = start();
    expect(apply(s, { type: "addNode", nodeType: "nope" })).toBe(s);
    let full = s;
    for (let i = 0; i < 40; i++) full = apply(full, { type: "addNode", nodeType: "ticket.tag" });
    expect(full.workflow.nodes).toHaveLength(LIMITS.maxNodes);
  });

  it("snaps and clamps moves to the canvas", () => {
    const state = apply(start(), { type: "moveNode", id: "crm", position: { x: 5003, y: -40 } });
    expect(state.workflow.nodes.find((n) => n.id === "crm")!.position).toEqual({
      x: LIMITS.canvas.width - 192,
      y: 0,
    });
  });

  it("connects only valid pairs and refuses loops", () => {
    const { workflow } = start();
    expect(canConnect(workflow, "crm", "out", "check")).toMatchObject({
      ok: false,
      reason: /loop/,
    });
    expect(canConnect(workflow, "crm", "out", "crm")).toMatchObject({ ok: false });
    expect(canConnect(workflow, "crm", "out", "signup")).toMatchObject({
      ok: false,
      reason: /trigger/,
    });
    expect(canConnect(workflow, "crm", "true", "welcome")).toMatchObject({ ok: false });
    expect(canConnect(workflow, "signup", "out", "check")).toMatchObject({
      ok: false,
      reason: /already/,
    });
    expect(canConnect(workflow, "notify-sales", "out", "check-in")).toEqual({ ok: true });

    const s = start();
    expect(apply(s, { type: "connect", source: "crm", sourcePort: "out", target: "check" })).toBe(
      s,
    );
    const joined = apply(s, {
      type: "connect",
      source: "notify-sales",
      sourcePort: "out",
      target: "check-in",
    });
    expect(joined.workflow.edges).toHaveLength(s.workflow.edges.length + 1);
    expect(validateWorkflow(joined.workflow).valid).toBe(true);
  });

  it("removes a node together with its connections", () => {
    const state = apply(
      start(),
      { type: "select", selection: { kind: "node", id: "crm" } },
      {
        type: "removeNode",
        id: "crm",
      },
    );
    expect(state.workflow.nodes.some((n) => n.id === "crm")).toBe(false);
    expect(state.workflow.edges.some((e) => e.source === "crm" || e.target === "crm")).toBe(false);
    expect(state.selection).toBeNull();
  });

  it("updates labels, config and error policy, merging config", () => {
    const state = apply(start(), {
      type: "updateNode",
      id: "welcome",
      patch: {
        label: "x".repeat(100),
        config: { subject: "Hi" },
        errorPolicy: { retries: 2, onError: "continue" },
      },
    });
    const node = state.workflow.nodes.find((n) => n.id === "welcome")!;
    expect(node.label).toHaveLength(LIMITS.maxLabelChars);
    expect(node.config).toMatchObject({ subject: "Hi", to: "{{trigger.email}}" });
    expect(node.errorPolicy).toEqual({ retries: 2, onError: "continue" });
  });

  it("undoes and redoes changes, and a new change clears redo", () => {
    const s0 = start();
    const s1 = apply(s0, { type: "removeEdge", id: "e-check-crm" });
    const s2 = apply(s1, { type: "moveNode", id: "crm", position: { x: 600, y: 300 } });
    const back = apply(s2, { type: "undo" }, { type: "undo" });
    expect(back.workflow).toEqual(s0.workflow);
    const forward = apply(back, { type: "redo" });
    expect(forward.workflow).toEqual(s1.workflow);
    const branched = apply(forward, { type: "addNode", nodeType: "ticket.tag" });
    expect(branched.future).toEqual([]);
    expect(apply(s0, { type: "undo" })).toBe(s0);
  });

  it("coalesces typing in one field into a single undo step", () => {
    const s0 = start();
    const typed = apply(
      s0,
      ...["W", "We", "Wel"].map((subject): EditorAction => ({
        type: "updateNode",
        id: "welcome",
        patch: { config: { subject } },
        coalesce: "subject",
      })),
    );
    expect(typed.past).toHaveLength(1);
    expect(apply(typed, { type: "undo" }).workflow).toEqual(s0.workflow);
    const other = apply(typed, {
      type: "updateNode",
      id: "welcome",
      patch: { config: { to: "x@example.com" } },
      coalesce: "to",
    });
    expect(other.past).toHaveLength(2);
  });

  it("does not record no-op changes in history", () => {
    const s = start();
    const node = s.workflow.nodes[0]!;
    expect(apply(s, { type: "moveNode", id: node.id, position: node.position })).toBe(s);
    expect(apply(s, { type: "removeEdge", id: "missing" })).toBe(s);
  });

  it("loading a template resets history and selection", () => {
    const edited = apply(start(), { type: "removeEdge", id: "e-check-crm" });
    const loaded = apply(edited, {
      type: "load",
      templateId: "tickets",
      workflow: getTemplate("tickets")!.workflow,
    });
    expect(loaded).toMatchObject({ templateId: "tickets", past: [], future: [], selection: null });
  });
});
