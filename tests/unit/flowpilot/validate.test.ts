import { describe, expect, it } from "vitest";

import { topologicalOrder } from "@/features/flowpilot/engine/graph";
import { parseWorkflow, type Workflow } from "@/features/flowpilot/engine/model";
import { checkTemplate, interpolate } from "@/features/flowpilot/engine/paths";
import { getTemplate, templates } from "@/features/flowpilot/engine/templates";
import { validateWorkflow } from "@/features/flowpilot/engine/validate";

const base = () => structuredClone(getTemplate("onboarding")!.workflow);

const codes = (workflow: Workflow) => validateWorkflow(workflow).issues.map((i) => i.code);

describe("validateWorkflow", () => {
  it("accepts every demonstration workflow without errors or warnings", () => {
    for (const template of templates) {
      expect(validateWorkflow(template.workflow), template.id).toMatchObject({
        valid: true,
        errors: 0,
        warnings: 0,
      });
    }
  });

  it("requires exactly one trigger", () => {
    const none = base();
    none.nodes = none.nodes.filter((n) => n.id !== "signup");
    none.edges = none.edges.filter((e) => e.source !== "signup");
    expect(codes(none)).toContain("no_trigger");

    const two = base();
    two.nodes.push({ ...two.nodes[0]!, id: "signup-2", position: { x: 24, y: 400 } });
    expect(codes(two)).toContain("multiple_triggers");

    expect(codes({ ...base(), nodes: [], edges: [] })).toEqual(["empty"]);
  });

  it("rejects loops, self-loops, duplicates, bad ports, dangling edges and edges into the trigger", () => {
    const w = base();
    w.edges.push(
      { id: "x1", source: "crm", sourcePort: "out", target: "check" },
      { id: "x2", source: "check", sourcePort: "out", target: "check" },
      { id: "x3", source: "signup", sourcePort: "out", target: "check" },
      { id: "x4", source: "crm", sourcePort: "true", target: "welcome" },
      { id: "x5", source: "crm", sourcePort: "out", target: "ghost" },
      { id: "x6", source: "welcome", sourcePort: "out", target: "signup" },
    );
    const found = codes(w);
    for (const code of [
      "cycle",
      "edge_self_loop",
      "edge_duplicate",
      "edge_invalid_port",
      "edge_missing_node",
      "edge_into_trigger",
    ]) {
      expect(found, code).toContain(code);
    }
    expect(validateWorkflow(w).valid).toBe(false);
  });

  it("warns about unreachable steps and dead-end conditions without blocking", () => {
    const w = base();
    w.edges = w.edges.filter((e) => e.id !== "e-welcome-checkin");
    w.nodes.push({
      id: "lonely-if",
      type: "condition.if",
      label: "Orphan",
      position: { x: 24, y: 450 },
      config: { field: "trigger.plan", operator: "exists", value: "" },
    });
    const result = validateWorkflow(w);
    expect(result.valid).toBe(true);
    expect(result.issues.map((i) => [i.code, i.nodeId])).toEqual(
      expect.arrayContaining([
        ["unreachable", "check-in"],
        ["unreachable", "lonely-if"],
        ["dead_end_condition", "lonely-if"],
      ]),
    );
  });

  it("checks configuration: required, numbers, options, paths and templates", () => {
    const w = base();
    const set = (id: string, config: Record<string, string | number>) => {
      const node = w.nodes.find((n) => n.id === id)!;
      node.config = { ...node.config, ...config };
    };
    set("crm", { email: "" });
    set("check-in", { dueInDays: 99 });
    set("assign", { team: "marketing" });
    set("is-enterprise", { field: "trigger..plan" });
    set("welcome", { subject: "Hi {{trigger.name" });
    const issues = validateWorkflow(w).issues;
    const at = (code: string) => issues.filter((i) => i.code === code).map((i) => i.nodeId);
    expect(at("missing_config")).toContain("crm");
    expect(at("invalid_number")).toContain("check-in");
    expect(at("invalid_option")).toContain("assign");
    expect(at("invalid_path")).toContain("is-enterprise");
    expect(at("invalid_template")).toContain("welcome");
  });

  it("requires a comparison value, numeric for greater/less than", () => {
    const w = base();
    const node = w.nodes.find((n) => n.id === "is-enterprise")!;
    node.config = { field: "trigger.plan", operator: "greater_than", value: "lots" };
    expect(codes(w)).toContain("invalid_number");
    node.config = { field: "trigger.plan", operator: "equals", value: "" };
    expect(codes(w)).toContain("missing_config");
  });

  it("flags data that no earlier step produces", () => {
    const w = base();
    // The welcome email runs on the self-serve branch, where no owner is assigned.
    w.nodes.find((n) => n.id === "welcome")!.config.body = "Your manager: {{assignment.owner}}";
    const issue = validateWorkflow(w).issues.find((i) => i.code === "unavailable_reference");
    expect(issue).toMatchObject({ nodeId: "welcome", field: "body" });

    const invoices = structuredClone(getTemplate("invoices")!.workflow);
    invoices.edges = invoices.edges.filter((e) => e.id !== "e-extract-vendor");
    // Approval reads invoice and vendor implicitly; vendor is now upstream-less.
    expect(
      validateWorkflow(invoices).issues.some(
        (i) => i.code === "unavailable_reference" && i.nodeId === "approval",
      ),
    ).toBe(true);
  });

  it("rejects unknown step types, empty names and error policies on non-actions", () => {
    const w = base();
    w.nodes[1]!.type = "mystery.step";
    w.nodes[2]!.label = "  ";
    w.nodes.find((n) => n.id === "is-enterprise")!.errorPolicy = { retries: 1, onError: "stop" };
    w.nodes.find((n) => n.id === "welcome")!.errorPolicy = { retries: 9, onError: "stop" };
    const found = codes(w);
    expect(found).toContain("unknown_type");
    expect(found).toContain("missing_label");
    expect(found.filter((c) => c === "invalid_error_policy")).toHaveLength(2);
  });
});

describe("graph and data helpers", () => {
  it("orders steps topologically with a stable, position-based tie-break", () => {
    const { order, cyclic } = topologicalOrder(getTemplate("tickets")!.workflow);
    expect(cyclic).toEqual([]);
    expect(order[0]).toBe("ticket");
    expect(order.indexOf("acknowledge")).toBeGreaterThan(order.indexOf("route-tier-2"));
    expect(order.indexOf("acknowledge")).toBeGreaterThan(order.indexOf("route-category"));
  });

  it("interpolates templates and reports the first missing value", () => {
    expect(interpolate("Hi {{ a.b }}!", { a: { b: "Ana" } })).toEqual({
      ok: true,
      text: "Hi Ana!",
    });
    expect(interpolate("{{a.c}} and {{a.d}}", { a: {} })).toEqual({ ok: false, missing: "a.c" });
    expect(checkTemplate("{{a}} {{b.c}}")).toEqual({ ok: true, paths: ["a", "b.c"] });
    expect(checkTemplate("{{}}").ok).toBe(false);
  });

  it("parses stored workflows strictly and rejects oversized or malformed input", () => {
    expect(parseWorkflow(getTemplate("invoices")!.workflow)).not.toBeNull();
    expect(parseWorkflow({ ...base(), extra: true })).toBeNull();
    expect(
      parseWorkflow({ ...base(), nodes: Array.from({ length: 30 }, () => base().nodes[0]) }),
    ).toBeNull();
    const w = base();
    w.nodes[0]!.position.x = 1e9;
    expect(parseWorkflow(w)).toBeNull();
    expect(parseWorkflow("not a workflow")).toBeNull();
    const bad = (mutate: (w: Record<string, unknown> & Workflow) => void) => {
      const copy = structuredClone(base()) as Record<string, unknown> & Workflow;
      mutate(copy);
      return parseWorkflow(copy);
    };
    expect(
      bad((c) => ((c.nodes[0]!.config as Record<string, unknown>).x = { nested: true })),
    ).toBeNull();
    expect(bad((c) => (c.nodes[2]!.errorPolicy = { retries: 9, onError: "stop" }))).toBeNull();
    expect(
      bad((c) => ((c.edges[0] as unknown as Record<string, unknown>).sourcePort = "maybe")),
    ).toBeNull();
    expect(bad((c) => (c.nodes[0]!.id = "bad id!"))).toBeNull();
    expect(bad((c) => (c.nodes[0]!.label = "x".repeat(61)))).toBeNull();
    expect(
      bad((c) => ((c.nodes[0] as unknown as Record<string, unknown>).script = "alert(1)")),
    ).toBeNull();
  });
});
