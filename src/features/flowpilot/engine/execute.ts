import { getDefinition, type StepError } from "./catalog";
import { incoming, topologicalOrder } from "./graph";
import { DEFAULT_ERROR_POLICY, type PortId, type Workflow } from "./model";
import { type RunData } from "./paths";
import { validateWorkflow, type ValidationIssue } from "./validate";

/**
 * Deterministic workflow execution (ADR 0008).
 *
 * Strategy:
 * 1. Validate. Any error → the run is refused ("invalid"), nothing executes.
 * 2. Visit nodes in topological order (ties broken by canvas position), so
 *    every step runs after all of its inputs, at most once.
 * 3. A step runs only if at least one incoming edge is "active": its source
 *    succeeded (or failed with `continue`) and the edge leaves the port the
 *    source chose (`true` / `false` for conditions). Others are skipped.
 * 4. Transient failures are retried up to `errorPolicy.retries` times with a
 *    modelled exponential backoff; permanent failures are not retried.
 * 5. A failure stops the run unless the action's policy is `continue`.
 *
 * Executors are pure; the only real measurement is `engineMs`, the CPU time
 * spent executing each step. Service latency is modelled, never waited for.
 */

export type StepStatus = "succeeded" | "failed" | "skipped";
export type RunStatus = "succeeded" | "completed_with_errors" | "failed" | "invalid";

export interface LogLine {
  level: "info" | "warn" | "error";
  message: string;
  /** Simulated time since the run started, in ms. */
  atMs: number;
  /** True when the line describes a simulated external service. */
  simulated: boolean;
}

export interface StepRecord {
  index: number;
  nodeId: string;
  type: string;
  label: string;
  status: StepStatus;
  /** Why a step was skipped. */
  reason?: string;
  attempts: number;
  port?: PortId;
  error?: StepError;
  logs: LogLine[];
  /** Run data this step added. */
  output?: RunData;
  /** Simulated start, relative to the run start (ms). */
  startedAtMs: number;
  /** Simulated duration including retries and backoff (ms). Modelled. */
  simulatedMs: number;
  /** Measured CPU time spent in the executor (ms). Real. */
  engineMs: number;
}

export interface RunResult {
  status: RunStatus;
  issues: ValidationIssue[];
  steps: StepRecord[];
  data: RunData;
  /** Edges that carried the run, for highlighting the taken path. */
  activeEdges: string[];
  failedNodeId: string | null;
  totals: {
    executed: number;
    succeeded: number;
    failed: number;
    skipped: number;
    attempts: number;
    simulatedMs: number;
    engineMs: number;
  };
}

export interface Scenario {
  id: string;
  label: string;
  description: string;
  /** The trigger payload, placed at `trigger` in run data. */
  input: RunData;
  /**
   * Simulated transient outages: step type → number of attempts that fail
   * with a 503 before the service recovers.
   */
  faults?: Record<string, number>;
  /** What the scenario is expected to show, for the UI and tests. */
  expected: "succeeded" | "completed_with_errors" | "failed";
}

export interface ExecuteOptions {
  /** High-resolution clock for engine timing. Injected in tests. */
  now?: () => number;
}

const BACKOFF_BASE_MS = 200;
const round = (ms: number) => Math.round(ms * 1000) / 1000;

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value ?? null)) as T;

export function executeWorkflow(
  workflow: Workflow,
  scenario: Pick<Scenario, "input" | "faults">,
  options: ExecuteOptions = {},
): RunResult {
  const now = options.now ?? (() => globalThis.performance.now());
  const validation = validateWorkflow(workflow);
  const empty = {
    executed: 0,
    succeeded: 0,
    failed: 0,
    skipped: 0,
    attempts: 0,
    simulatedMs: 0,
    engineMs: 0,
  };
  if (!validation.valid) {
    return {
      status: "invalid",
      issues: validation.issues,
      steps: [],
      data: {},
      activeEdges: [],
      failedNodeId: null,
      totals: empty,
    };
  }

  const data: RunData = { trigger: clone(scenario.input) };
  const faults = scenario.faults ?? {};
  const nodes = new Map(workflow.nodes.map((n) => [n.id, n]));
  const { order } = topologicalOrder(workflow);
  const active = new Set<string>();
  const steps: StepRecord[] = [];
  const totals = { ...empty };
  let clock = 0;
  let halted: string | null = null;
  let hadErrors = false;

  // Topological order already breaks ties by canvas reading order.
  for (const node of order.map((id) => nodes.get(id)!)) {
    const definition = getDefinition(node.type)!;
    const base = {
      index: steps.length,
      nodeId: node.id,
      type: node.type,
      label: node.label,
      attempts: 0,
      logs: [],
      startedAtMs: clock,
      simulatedMs: 0,
      engineMs: 0,
    };

    const inputs = incoming(workflow, node.id);
    const reached = definition.kind === "trigger" || inputs.some((e) => active.has(e.id));
    if (halted || !reached) {
      const reason = halted
        ? "Not run: the run stopped at an earlier failure."
        : inputs.length > 0
          ? "Skipped: this step is on a branch that was not taken."
          : "Skipped: not connected to the trigger.";
      steps.push({ ...base, status: "skipped", reason });
      totals.skipped++;
      continue;
    }

    const policy =
      definition.kind === "action"
        ? (node.errorPolicy ?? DEFAULT_ERROR_POLICY)
        : DEFAULT_ERROR_POLICY;
    const simulated = definition.integration !== null;
    const logs: LogLine[] = [];
    const log = (level: LogLine["level"], message: string, isSimulated = false) =>
      logs.push({ level, message, atMs: round(clock), simulated: isSimulated });

    let attempt = 0;
    let engineMs = 0;
    let outcome: ReturnType<typeof definition.execute> | null = null;
    const started = clock;

    while (attempt <= policy.retries) {
      attempt++;
      if (attempt > 1) {
        const backoff = BACKOFF_BASE_MS * 2 ** (attempt - 2);
        clock += backoff;
        log("info", `Retrying in ${backoff} ms (attempt ${attempt} of ${policy.retries + 1}).`);
      }
      const t0 = now();
      if (simulated && attempt <= (faults[node.type] ?? 0)) {
        outcome = {
          ok: false,
          error: {
            code: "service_unavailable",
            message: `${definition.integration} returned 503 Service Unavailable (simulated outage).`,
            transient: true,
          },
          logs: [],
        };
      } else {
        try {
          outcome = definition.execute({ node, config: node.config, data });
        } catch (cause) {
          // A defect in an executor must not take the whole run down silently.
          outcome = {
            ok: false,
            error: {
              code: "executor_crashed",
              message: cause instanceof Error ? cause.message : "Step crashed.",
              transient: false,
            },
            logs: [],
          };
        }
      }
      engineMs += now() - t0;
      clock += definition.latencyMs;
      totals.attempts++;

      for (const line of outcome.logs) log("info", line, simulated);
      if (outcome.ok) break;
      log(outcome.error.transient ? "warn" : "error", outcome.error.message, simulated);
      if (!outcome.error.transient) break;
    }

    const record: StepRecord = {
      ...base,
      status: outcome?.ok ? "succeeded" : "failed",
      attempts: attempt,
      logs,
      startedAtMs: round(started),
      simulatedMs: round(clock - started),
      engineMs: round(engineMs),
    };
    totals.executed++;
    totals.engineMs += engineMs;

    if (outcome?.ok) {
      totals.succeeded++;
      record.port = outcome.port ?? "out";
      if (outcome.output) {
        Object.assign(data, clone(outcome.output));
        record.output = clone(outcome.output);
      }
      for (const edge of workflow.edges) {
        if (edge.source === node.id && edge.sourcePort === record.port) active.add(edge.id);
      }
    } else if (outcome) {
      totals.failed++;
      hadErrors = true;
      record.error = outcome.error;
      if (policy.onError === "continue") {
        record.logs.push({
          level: "warn",
          message: "Continuing: this step is set to continue after an error.",
          atMs: round(clock),
          simulated: false,
        });
        for (const edge of workflow.edges) {
          if (edge.source === node.id && edge.sourcePort === "out") active.add(edge.id);
        }
      } else {
        halted = node.id;
      }
    }
    steps.push(record);
  }

  totals.simulatedMs = round(clock);
  totals.engineMs = round(totals.engineMs);
  return {
    status: halted ? "failed" : hadErrors ? "completed_with_errors" : "succeeded",
    issues: validation.issues,
    steps,
    data,
    activeEdges: workflow.edges.filter((e) => active.has(e.id)).map((e) => e.id),
    failedNodeId: halted,
    totals,
  };
}
