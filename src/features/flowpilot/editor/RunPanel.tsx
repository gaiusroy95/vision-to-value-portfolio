"use client";

import { StatusIndicator, type StatusTone } from "@/components/ui/StatusIndicator";
import { Label, Text } from "@/components/ui/Typography";
import { cn } from "@/lib/utils/cn";

import { getDefinition } from "../engine/catalog";
import { type RunResult, type RunStatus, type StepRecord } from "../engine/execute";

const RUN_STATUS: Record<RunStatus, { tone: StatusTone; label: string }> = {
  succeeded: { tone: "live", label: "Succeeded" },
  completed_with_errors: { tone: "warning", label: "Completed with errors" },
  failed: { tone: "danger", label: "Failed" },
  invalid: { tone: "danger", label: "Not run: invalid workflow" },
};

const STEP_STATUS: Record<
  StepRecord["status"],
  { tone: StatusTone; label: string; hollow?: boolean }
> = {
  succeeded: { tone: "live", label: "Succeeded" },
  failed: { tone: "danger", label: "Failed" },
  skipped: { tone: "neutral", label: "Skipped", hollow: true },
};

export const formatMs = (ms: number) =>
  ms >= 1000
    ? `${(ms / 1000).toFixed(2)} s`
    : ms >= 10
      ? `${Math.round(ms)} ms`
      : ms >= 0.1
        ? `${ms.toFixed(1)} ms`
        : "< 0.1 ms";

interface RunPanelProps {
  run: RunResult | null;
  /** Number of steps revealed so far (playback). */
  cursor: number;
  playing: boolean;
  scenarioLabel: string;
}

/**
 * Execution log. The engine computes the whole run up front (deterministic);
 * this panel reveals it step by step. Times are labelled: modelled service
 * latency is simulated, engine time is measured in the visitor's browser.
 */
export function RunPanel({ run, cursor, playing, scenarioLabel }: RunPanelProps) {
  const steps = run?.steps.slice(0, cursor) ?? [];
  const finished = run !== null && cursor >= run.steps.length && !playing;

  return (
    <section
      aria-labelledby="flowpilot-run"
      className="flex min-w-0 flex-col border border-border bg-surface-1"
    >
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border px-5 py-2">
        <h2 id="flowpilot-run" className="font-mono text-label text-fg-subtle uppercase">
          Execution log
        </h2>
        {run && (
          <span className="font-mono text-label text-fg-subtle uppercase">
            {Math.min(cursor, run.steps.length)}/{run.steps.length} steps · {scenarioLabel}
          </span>
        )}
      </header>

      <div className="flex flex-col gap-6 px-5 py-5">
        {!run ? (
          <div className="flex flex-col gap-2 py-6">
            <p className="font-display text-heading-l text-fg">
              Run the workflow to see each step.
            </p>
            <Text size="body-s" tone="muted">
              Runs are simulated in your browser. No email is sent, no payment is made and no data
              leaves this page; steps marked Sim describe what a real service would have done.
            </Text>
          </div>
        ) : run.status === "invalid" ? (
          <div className="flex flex-col gap-3" role="alert">
            <StatusIndicator tone="danger" label={RUN_STATUS.invalid.label} />
            <Text size="body-s" tone="muted">
              Fix the errors listed in the inspector first. Nothing was executed.
            </Text>
          </div>
        ) : (
          <>
            {finished && <Summary run={run} />}
            <ol role="list" aria-label="Steps" className="flex flex-col">
              {steps.map((step) => (
                <StepView key={step.nodeId} step={step} />
              ))}
              {playing && cursor < run.steps.length && (
                <li className="border-t border-border py-3 font-mono text-label text-fg-subtle uppercase">
                  Running {run.steps[cursor]?.label}…
                </li>
              )}
            </ol>
            {finished && (
              <details className="border-t border-border pt-4">
                <summary className="min-h-11 cursor-pointer font-mono text-label text-fg-muted uppercase">
                  Run data (JSON)
                </summary>
                <pre className="mt-3 max-h-80 overflow-auto border border-border bg-bg p-3 font-mono text-code text-fg-muted">
                  {JSON.stringify(run.data, null, 2)}
                </pre>
              </details>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function Summary({ run }: { run: RunResult }) {
  const status = RUN_STATUS[run.status];
  const { totals } = run;
  const facts = [
    { term: "Executed", detail: `${totals.executed} steps, ${totals.attempts} attempts` },
    { term: "Skipped", detail: String(totals.skipped) },
    { term: "Failed", detail: String(totals.failed) },
    { term: "Service time (modelled)", detail: formatMs(totals.simulatedMs) },
    { term: "Engine time (measured)", detail: formatMs(totals.engineMs) },
  ];
  return (
    <div className="flex flex-col gap-4 border-l-2 border-border-strong pl-4">
      <StatusIndicator
        tone={status.tone}
        label={status.label}
        variant="badge"
        className="self-start"
      />
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        {facts.map((fact) => (
          <div key={fact.term} className="flex flex-col gap-1">
            <Label as="dt">{fact.term}</Label>
            <dd className="text-body-s text-fg">{fact.detail}</dd>
          </div>
        ))}
      </dl>
      <p className="text-body-s text-fg-subtle">
        Service time is the modelled latency of the simulated services, including retries and
        backoff; nothing actually waited. Engine time is the CPU time this browser spent executing
        the steps; browsers round timers to about 0.1 ms, so per-step figures are approximate.
      </p>
    </div>
  );
}

function StepView({ step }: { step: StepRecord }) {
  const status = STEP_STATUS[step.status];
  const definition = getDefinition(step.type);
  return (
    <li
      className={cn(
        "flex flex-col gap-2 border-t border-border py-4",
        step.status === "skipped" && "text-fg-subtle",
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="flex items-baseline gap-3">
          <span className="font-mono text-label text-fg-subtle">
            {String(step.index + 1).padStart(2, "0")}
          </span>
          <span className={cn("text-body-s font-medium", step.status !== "skipped" && "text-fg")}>
            {step.label}
          </span>
        </span>
        <StatusIndicator tone={status.tone} label={status.label} hollow={status.hollow} />
      </div>
      {step.status === "skipped" ? (
        <p className="pl-8 text-body-s">{step.reason}</p>
      ) : (
        <>
          <p className="pl-8 font-mono text-label text-fg-subtle uppercase">
            {[
              definition?.integration ? `Sim · ${definition.integration}` : "Local logic",
              `${step.attempts} attempt${step.attempts > 1 ? "s" : ""}`,
              `${formatMs(step.simulatedMs)} modelled`,
              `${formatMs(step.engineMs)} engine`,
            ].join(" · ")}
          </p>
          <ul role="list" className="flex flex-col gap-1 pl-8">
            {step.logs.map((line, i) => (
              <li
                key={i}
                className={cn(
                  "flex gap-2 font-mono text-code",
                  line.level === "error"
                    ? "text-status-danger"
                    : line.level === "warn"
                      ? "text-status-warning"
                      : "text-fg-muted",
                )}
              >
                <span className="shrink-0 text-fg-subtle">+{formatMs(line.atMs)}</span>
                <span className="min-w-0 break-words">
                  {line.simulated && <span className="text-status-info">[sim] </span>}
                  {line.message}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </li>
  );
}
