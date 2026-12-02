import { describe, expect, it, vi } from "vitest";

import { getDefinition } from "@/features/flowpilot/engine/catalog";
import { executeWorkflow, type RunResult } from "@/features/flowpilot/engine/execute";
import { type Workflow } from "@/features/flowpilot/engine/model";
import { getTemplate, templates } from "@/features/flowpilot/engine/templates";

/** A fixed clock: each call advances 0.25 ms, so engine timings are exact. */
const fakeClock = () => {
  let t = 0;
  return () => (t += 0.25);
};

const run = (templateId: string, scenarioId: string, workflow?: Workflow): RunResult => {
  const template = getTemplate(templateId)!;
  const scenario = template.scenarios.find((s) => s.id === scenarioId)!;
  return executeWorkflow(workflow ?? template.workflow, scenario, { now: fakeClock() });
};

const statusOf = (result: RunResult, nodeId: string) =>
  result.steps.find((s) => s.nodeId === nodeId)?.status;

describe("demonstration workflows", () => {
  const cases = templates.flatMap((t) => t.scenarios.map((s) => [t.id, s.id, s.expected] as const));

  it.each(cases)("%s / %s ends as %s", (templateId, scenarioId, expected) => {
    expect(run(templateId, scenarioId).status).toBe(expected);
  });

  it("covers at least three workflows with success and failure scenarios", () => {
    expect(templates.map((t) => t.id)).toEqual(["onboarding", "invoices", "tickets"]);
    for (const template of templates) {
      expect(template.scenarios.some((s) => s.expected === "succeeded")).toBe(true);
    }
    expect(cases.filter(([, , expected]) => expected === "failed").length).toBeGreaterThan(2);
  });

  it("is deterministic: same workflow and input give the same run", () => {
    for (const [templateId, scenarioId] of cases) {
      const a = run(templateId, scenarioId);
      const b = run(templateId, scenarioId);
      expect(b).toEqual(a);
    }
  });

  it("does not mutate the scenario input or the workflow", () => {
    const template = getTemplate("invoices")!;
    const before = JSON.stringify(template);
    run("invoices", "large-with-po");
    expect(JSON.stringify(template)).toBe(before);
  });
});

describe("customer onboarding", () => {
  it("routes enterprise signups to an account manager and skips the welcome branch", () => {
    const result = run("onboarding", "enterprise");
    expect(statusOf(result, "assign")).toBe("succeeded");
    expect(statusOf(result, "notify-sales")).toBe("succeeded");
    expect(statusOf(result, "welcome")).toBe("skipped");
    expect(result.steps.find((s) => s.nodeId === "welcome")?.reason).toMatch(/branch/);
    expect(result.activeEdges).toContain("e-plan-assign");
    expect(result.activeEdges).not.toContain("e-plan-welcome");
    expect(result.data.notification).toMatchObject({ channel: "#sales", posted: false });
  });

  it("never sends email: the email step records an unsent, simulated message", () => {
    const result = run("onboarding", "self-serve");
    expect(result.data.email).toMatchObject({ to: "elif.arslan@example.com", sent: false });
    const step = result.steps.find((s) => s.nodeId === "welcome")!;
    expect(step.logs[0]).toMatchObject({ simulated: true });
    expect(step.logs[0]?.message).toMatch(/^Not sent\./);
    expect(step.logs[0]?.message).not.toContain("elif.arslan@example.com"); // masked
    expect(result.data.task).toMatchObject({ due: "2026-12-09" });
  });

  it("retries a transient CRM outage with backoff and then succeeds", () => {
    const result = run("onboarding", "crm-outage");
    const crm = result.steps.find((s) => s.nodeId === "crm")!;
    expect(crm.status).toBe("succeeded");
    expect(crm.attempts).toBe(3);
    // 3 × 320 ms modelled latency + 200 ms + 400 ms backoff.
    expect(crm.simulatedMs).toBe(1560);
    expect(crm.logs.filter((l) => l.level === "warn")).toHaveLength(2);
  });

  it("fails the run when a transient fault outlasts the retries", () => {
    const template = getTemplate("onboarding")!;
    const scenario = { ...template.scenarios[0]!, faults: { "crm.upsert": 5 } };
    const result = executeWorkflow(template.workflow, scenario, { now: fakeClock() });
    expect(result.status).toBe("failed");
    expect(result.failedNodeId).toBe("crm");
    expect(result.steps.find((s) => s.nodeId === "crm")).toMatchObject({
      attempts: 3,
      error: { code: "service_unavailable", transient: true },
    });
  });

  it("stops at invalid input without retrying and marks later steps as not run", () => {
    const result = run("onboarding", "invalid-email");
    expect(result.failedNodeId).toBe("check");
    const check = result.steps.find((s) => s.nodeId === "check")!;
    expect(check).toMatchObject({ attempts: 1, error: { code: "invalid_input" } });
    expect(statusOf(result, "crm")).toBe("skipped");
    expect(result.steps.find((s) => s.nodeId === "crm")?.reason).toMatch(/stopped/);
    expect(result.data.crm).toBeUndefined();
  });
});

describe("invoice processing", () => {
  it("sends small invoices straight to payment and moves no money", () => {
    const result = run("invoices", "small");
    expect(statusOf(result, "approval")).toBe("skipped");
    expect(result.data.payment).toMatchObject({
      amount: 1240,
      currency: "EUR",
      scheduledFor: "2026-12-30",
      moneyMoved: false,
    });
  });

  it("approves large invoices only against a matching purchase order", () => {
    const approved = run("invoices", "large-with-po");
    expect(approved.data.approval).toMatchObject({ status: "approved" });
    expect(approved.data.invoice).toMatchObject({ amount: 12400, po: "PO-7781" });

    const rejected = run("invoices", "large-no-po");
    expect(rejected.failedNodeId).toBe("approval");
    expect(rejected.data.payment).toBeUndefined();
  });

  it("does not retry permanent errors even when retries are configured", () => {
    const result = run("invoices", "blocked-vendor");
    expect(result.steps.find((s) => s.nodeId === "vendor")).toMatchObject({
      attempts: 1,
      error: { code: "vendor_blocked", transient: false },
    });
  });

  it("reports extraction failures", () => {
    const result = run("invoices", "unreadable");
    expect(result.steps.find((s) => s.nodeId === "extract")?.error?.code).toBe("extraction_failed");
  });

  it("enforces the single-payment limit", () => {
    const template = getTemplate("invoices")!;
    const workflow: Workflow = {
      ...template.workflow,
      nodes: template.workflow.nodes.map((n) =>
        n.id === "payment" ? { ...n, config: { ...n.config, limit: 10000 } } : n,
      ),
    };
    const result = run("invoices", "large-with-po", workflow);
    expect(result.steps.find((s) => s.nodeId === "payment")?.error?.code).toBe("limit_exceeded");
  });
});

describe("support ticket classification", () => {
  it("escalates urgent tickets to on-call and tier 2", () => {
    const result = run("tickets", "outage");
    expect(result.data.classification).toMatchObject({ category: "technical", priority: "urgent" });
    expect(result.data.routing).toEqual({ queue: "Support · tier 2" });
    expect(statusOf(result, "route-category")).toBe("skipped");
    expect(statusOf(result, "acknowledge")).toBe("succeeded"); // merge after either branch
  });

  it("routes by category and flags low-confidence results for review", () => {
    const billing = run("tickets", "billing");
    expect(billing.data.routing).toEqual({ queue: "Billing desk" });
    expect(statusOf(billing, "flag-review")).toBe("skipped");

    const mixed = run("tickets", "ambiguous");
    expect(mixed.data.classification).toMatchObject({ confidence: 0.33 });
    expect(mixed.data.tags).toEqual({ applied: ["needs-review", "auto-classified"] });
  });

  it("continues after a failure when the step is set to continue", () => {
    const result = run("tickets", "empty");
    expect(result.status).toBe("completed_with_errors");
    expect(result.steps.find((s) => s.nodeId === "classify")).toMatchObject({
      status: "failed",
      error: { code: "missing_value" },
    });
    expect(result.data.routing).toEqual({ queue: "Support · tier 1" });
    expect(statusOf(result, "acknowledge")).toBe("succeeded");
    expect(result.totals.failed).toBe(1);
  });
});

describe("execution guards and measurements", () => {
  it("refuses to run an invalid workflow", () => {
    const template = getTemplate("onboarding")!;
    const broken: Workflow = {
      ...template.workflow,
      edges: [
        ...template.workflow.edges,
        { id: "e-loop", source: "crm", sourcePort: "out", target: "check" },
      ],
    };
    const result = executeWorkflow(broken, template.scenarios[0]!);
    expect(result.status).toBe("invalid");
    expect(result.steps).toHaveLength(0);
    expect(result.issues.some((i) => i.code === "cycle")).toBe(true);
  });

  it("records a crashing executor as a failed step instead of throwing", () => {
    const spy = vi.spyOn(getDefinition("crm.upsert")!, "execute").mockImplementation(() => {
      throw new Error("boom");
    });
    try {
      const result = run("onboarding", "self-serve");
      expect(result.status).toBe("failed");
      expect(result.steps.find((s) => s.nodeId === "crm")?.error).toEqual({
        code: "executor_crashed",
        message: "boom",
        transient: false,
      });
    } finally {
      spy.mockRestore();
    }
  });

  it("measures engine time with the injected clock and models latency separately", () => {
    const result = run("onboarding", "self-serve");
    const executed = result.steps.filter((s) => s.status !== "skipped");
    for (const step of executed) expect(step.engineMs).toBe(0.25);
    expect(result.totals.engineMs).toBe(0.25 * executed.length);
    const modelled = executed.reduce((sum, s) => sum + s.simulatedMs, 0);
    expect(result.totals.simulatedMs).toBe(modelled);
    expect(result.totals.executed + result.totals.skipped).toBe(result.steps.length);
  });

  it("uses the real high-resolution clock by default", () => {
    const template = getTemplate("invoices")!;
    const result = executeWorkflow(template.workflow, template.scenarios[0]!);
    expect(result.totals.engineMs).toBeGreaterThanOrEqual(0);
    expect(result.totals.engineMs).toBeLessThan(1000);
  });
});
