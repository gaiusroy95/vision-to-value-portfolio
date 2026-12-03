"use client";

import { useCallback, useEffect, useId, useMemo, useReducer, useRef, useState } from "react";

import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { useHydrated } from "@/lib/hooks/useMediaQuery";
import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Text } from "@/components/ui/Typography";
import { cn } from "@/lib/utils/cn";

import { Canvas, type NodeRunState } from "./editor/Canvas";
import { controlClass, Inspector } from "./editor/Inspector";
import { formatMs, RunPanel } from "./editor/RunPanel";
import {
  canConnect,
  createEditorState,
  type EditorAction,
  editorReducer,
  type Selection,
} from "./editor/state";
import { catalog, getDefinition } from "./engine/catalog";
import { executeWorkflow, type RunResult } from "./engine/execute";
import { LIMITS, parseWorkflow, type PortId } from "./engine/model";
import { getTemplate, scenariosFor, templates } from "./engine/templates";
import { validateWorkflow } from "./engine/validate";

const STORAGE_KEY = "flowpilot:editor:v1";
const ZOOM_STEPS = [0.5, 0.65, 0.8, 1, 1.25];
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.25;

const smallAction =
  "min-h-11 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg is-disabled:opacity-40";

const KIND_GROUPS = [
  { kind: "trigger", label: "Triggers" },
  { kind: "action", label: "Actions" },
  { kind: "condition", label: "Conditions" },
] as const;

/** Playback delay per revealed step: proportional to modelled latency, clamped. */
const stepDelay = (run: RunResult, index: number) => {
  const step = run.steps[index];
  if (!step || step.status === "skipped") return 120;
  return Math.min(900, Math.max(240, step.simulatedMs / 2));
};

const OUTCOME = {
  succeeded: "Run succeeded",
  completed_with_errors: "Run completed with errors",
  failed: "Run failed",
  invalid: "The workflow has errors and was not run",
} as const;

const outcome = (run: RunResult) =>
  `${OUTCOME[run.status]}: ${run.totals.executed} steps executed, ${run.totals.skipped} skipped, engine time ${formatMs(run.totals.engineMs)}.`;

/**
 * FlowPilot: a visual workflow editor (editor/) over a framework-free,
 * deterministic execution engine (engine/). Everything runs in the browser;
 * every integration is simulated and labelled.
 */
export function FlowPilotWorkspace() {
  const reducedMotion = useReducedMotion();
  const hydrated = useHydrated();
  const first = templates[0]!;
  const [state, dispatch] = useReducer(editorReducer, undefined, () =>
    createEditorState(first.id, first.workflow),
  );
  const [scenarioId, setScenarioId] = useState(first.scenarios[0]!.id);
  const [run, setRun] = useState<RunResult | null>(null);
  const [cursor, setCursor] = useState(0);
  const [autoplay, setAutoplay] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [addType, setAddType] = useState("");
  const [zoom, setZoom] = useState<number | "fit">("fit");
  const [fitScale, setFitScale] = useState(1);
  const [viewportWidth, setViewportWidth] = useState<number | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const ids = { template: useId(), scenario: useId(), add: useId() };

  const { workflow, selection } = state;
  const validation = useMemo(() => validateWorkflow(workflow), [workflow]);
  const trigger = workflow.nodes.find((n) => getDefinition(n.type)?.kind === "trigger");
  const scenarios = scenariosFor(trigger?.type);
  const scenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0];
  const scale = zoom === "fit" ? fitScale : zoom;

  /* Restore this session's workflow once, after hydration. */
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      const stored = raw ? (JSON.parse(raw) as { templateId?: unknown; workflow?: unknown }) : null;
      const restoredWorkflow = stored ? parseWorkflow(stored.workflow) : null;
      const templateId = typeof stored?.templateId === "string" ? stored.templateId : null;
      if (restoredWorkflow && templateId && getTemplate(templateId)) {
        dispatch({ type: "load", templateId, workflow: restoredWorkflow });
      }
    } catch {
      /* Storage unavailable or corrupt: start from the template. */
    }
  }, []);

  /* Persist edits for this browser session (runs after the restore above). */
  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ templateId: state.templateId, workflow }),
      );
    } catch {
      /* best effort */
    }
  }, [state.templateId, workflow]);

  /* Fit the canvas to its container. */
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const update = () => {
      setViewportWidth(viewport.clientWidth);
      setFitScale(Math.min(1, Math.max(MIN_ZOOM, viewport.clientWidth / LIMITS.canvas.width)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const playing = autoplay && run !== null && cursor < run.steps.length;

  /* Playback: reveal the precomputed run one step at a time. */
  useEffect(() => {
    if (!playing || !run) return;
    const timer = window.setTimeout(
      () => {
        const next = cursor + 1;
        setCursor(next);
        if (next >= run.steps.length) {
          setAutoplay(false);
          setAnnouncement(outcome(run));
        }
      },
      stepDelay(run, cursor),
    );
    return () => window.clearTimeout(timer);
  }, [playing, run, cursor]);

  const resetRun = useCallback(() => {
    setRun(null);
    setCursor(0);
    setAutoplay(false);
    setAnnouncement("");
  }, []);

  /** Every workflow change invalidates the run on screen. */
  const edit = useCallback(
    (action: EditorAction) => {
      dispatch(action);
      if (action.type !== "select") resetRun();
    },
    [resetRun],
  );

  const execute = () => {
    if (!scenario) return null;
    const result = executeWorkflow(workflow, scenario);
    setRun(result);
    if (result.status === "invalid") {
      setCursor(0);
      setAutoplay(false);
      setAnnouncement("The workflow has errors and was not run.");
      return null;
    }
    return result;
  };

  const runAll = () => {
    const result = execute();
    if (!result) return;
    if (reducedMotion) {
      setCursor(result.steps.length);
      setAutoplay(false);
      setAnnouncement(outcome(result));
    } else {
      setCursor(0);
      setAutoplay(true);
      setAnnouncement("Running workflow…");
    }
  };

  const stepOnce = () => {
    const reveal = (result: RunResult, index: number) => {
      setAutoplay(false);
      setCursor(index + 1);
      const step = result.steps[index];
      const done = index + 1 >= result.steps.length;
      if (step) {
        setAnnouncement(
          `Step ${index + 1}: ${step.label}, ${step.status}.${done ? ` ${outcome(result)}` : ""}`,
        );
      }
    };
    if (run && run.status !== "invalid" && cursor < run.steps.length) {
      reveal(run, cursor);
      return;
    }
    const result = execute();
    if (result) reveal(result, 0);
  };

  const loadTemplate = (id: string) => {
    const template = getTemplate(id);
    if (!template) return;
    edit({ type: "load", templateId: template.id, workflow: template.workflow });
    setScenarioId(template.scenarios[0]!.id);
  };

  const connect = (source: string, port: PortId, target: string) => {
    const check = canConnect(workflow, source, port, target);
    if (!check.ok) {
      setAnnouncement(`Not connected: ${check.reason}`);
      return;
    }
    edit({ type: "connect", source, sourcePort: port, target });
    setAnnouncement("Connected.");
  };

  /* Canvas state derived from the revealed part of the run. */
  const { runState, activeEdges } = useMemo(() => {
    const states = new Map<string, NodeRunState>();
    const edges = new Set<string>();
    if (run && run.status !== "invalid") {
      const revealed = new Set<string>();
      for (const step of run.steps.slice(0, cursor)) {
        states.set(step.nodeId, step.status);
        revealed.add(step.nodeId);
      }
      const next = run.steps[cursor];
      if (playing && next && next.status !== "skipped") states.set(next.nodeId, "running");
      for (const edgeId of run.activeEdges) {
        const edge = workflow.edges.find((e) => e.id === edgeId);
        if (edge && revealed.has(edge.source)) edges.add(edgeId);
      }
    }
    return { runState: states, activeEdges: edges };
  }, [run, cursor, playing, workflow.edges]);

  const issueCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const issue of validation.issues) {
      if (issue.severity === "error" && issue.nodeId) {
        counts.set(issue.nodeId, (counts.get(issue.nodeId) ?? 0) + 1);
      }
    }
    return counts;
  }, [validation]);

  const template = getTemplate(state.templateId);
  const zoomIndex = ZOOM_STEPS.findIndex((z) => z >= scale - 0.001);
  const runnable = validation.valid && Boolean(scenario);

  return (
    <div className="flex flex-col gap-6" data-ready={hydrated || undefined}>
      {/* Toolbar */}
      <div className="flex flex-col gap-5 border border-border p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid gap-4 sm:grid-cols-2 lg:flex lg:flex-1">
          <div className="flex flex-col gap-2 lg:w-72">
            <label htmlFor={ids.template} className="font-mono text-label text-fg-subtle uppercase">
              Workflow
            </label>
            <select
              id={ids.template}
              value={state.templateId}
              onChange={(e) => loadTemplate(e.target.value)}
              className={controlClass}
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2 lg:w-72">
            <label htmlFor={ids.scenario} className="font-mono text-label text-fg-subtle uppercase">
              Sample input (synthetic)
            </label>
            <select
              id={ids.scenario}
              value={scenario?.id ?? ""}
              onChange={(e) => {
                setScenarioId(e.target.value);
                resetRun();
              }}
              disabled={scenarios.length === 0}
              className={controlClass}
            >
              {scenarios.length === 0 && <option value="">Add a trigger first</option>}
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={runAll} disabled={!runnable || playing}>
            {run && cursor >= run.steps.length && run.status !== "invalid"
              ? "Run again"
              : "Run workflow"}
          </Button>
          <Button variant="secondary" plain onClick={stepOnce} disabled={!runnable}>
            Step
          </Button>
          <Button variant="secondary" plain onClick={resetRun} disabled={!run}>
            Reset run
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between md:gap-8">
        <Text size="body-s" tone="muted" className="md:max-w-media">
          {scenario?.description ?? "Add a trigger to choose a sample input."}{" "}
          {template && <span className="text-fg-subtle">{template.summary}</span>}
        </Text>
        <p className="shrink-0">
          {validation.valid ? (
            <StatusIndicator
              tone="live"
              label={
                validation.warnings
                  ? `Valid · ${validation.warnings} warning${validation.warnings > 1 ? "s" : ""}`
                  : "Valid workflow"
              }
            />
          ) : (
            <StatusIndicator
              tone="danger"
              label={`${validation.errors} error${validation.errors > 1 ? "s" : ""} · cannot run`}
            />
          )}
        </p>
      </div>

      {/* Canvas */}
      <section
        aria-labelledby="flowpilot-canvas"
        className="flex min-w-0 flex-col border border-border"
      >
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-4 py-2">
          <h2 id="flowpilot-canvas" className="font-mono text-label text-fg-subtle uppercase">
            Canvas · {workflow.nodes.length}/{LIMITS.maxNodes} steps
          </h2>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <form
              className="flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!addType) return;
                edit({ type: "addNode", nodeType: addType });
                setAddType("");
              }}
            >
              <label htmlFor={ids.add} className="sr-only">
                Step type to add
              </label>
              <select
                id={ids.add}
                value={addType}
                onChange={(e) => setAddType(e.target.value)}
                className={cn(controlClass, "w-56")}
              >
                <option value="">Add a step…</option>
                {KIND_GROUPS.map((group) => (
                  <optgroup key={group.kind} label={group.label}>
                    {catalog
                      .filter((d) => d.kind === group.kind)
                      .map((d) => (
                        <option key={d.type} value={d.type}>
                          {d.title}
                          {d.integration ? ` (simulated ${d.integration})` : ""}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
              <Button
                type="submit"
                variant="secondary"
                plain
                disabled={!addType || workflow.nodes.length >= LIMITS.maxNodes}
              >
                Add
              </Button>
            </form>
            <div className="flex items-center gap-3" role="group" aria-label="History">
              <button
                type="button"
                onClick={() => edit({ type: "undo" })}
                disabled={state.past.length === 0}
                className={smallAction}
              >
                Undo
              </button>
              <button
                type="button"
                onClick={() => edit({ type: "redo" })}
                disabled={state.future.length === 0}
                className={smallAction}
              >
                Redo
              </button>
              <button
                type="button"
                onClick={() => loadTemplate(state.templateId)}
                className={smallAction}
              >
                Restore template
              </button>
            </div>
            <div className="flex items-center gap-3" role="group" aria-label="Zoom">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom(ZOOM_STEPS[Math.max(0, zoomIndex - 1)]!)}
                disabled={scale <= MIN_ZOOM}
                className={smallAction}
              >
                −
              </button>
              <button
                type="button"
                aria-label={`Fit to width, ${Math.round(scale * 100)}%`}
                onClick={() => setZoom("fit")}
                className={smallAction}
              >
                {Math.round(scale * 100)}%
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom(ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, zoomIndex + 1)]!)}
                disabled={scale >= MAX_ZOOM}
                className={smallAction}
              >
                +
              </button>
            </div>
          </div>
        </header>
        <div ref={viewportRef} className="overflow-auto bg-bg">
          <Canvas
            workflow={workflow}
            selection={selection}
            scale={scale}
            runState={runState}
            activeEdges={activeEdges}
            issueCount={issueCount}
            onSelect={(next: Selection) => dispatch({ type: "select", selection: next })}
            onMove={(id, position) => edit({ type: "moveNode", id, position })}
            onConnect={connect}
            onRemove={(id) => edit({ type: "removeNode", id })}
          />
        </div>
        {viewportWidth !== null && LIMITS.canvas.width * scale > viewportWidth + 1 && (
          <p className="border-t border-border px-4 py-2 font-mono text-label text-fg-subtle uppercase">
            Scroll the canvas to see the whole workflow
          </p>
        )}
      </section>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="min-w-0 md:col-span-5">
          <Inspector
            workflow={workflow}
            selection={selection}
            validation={validation}
            onSelect={(next) => dispatch({ type: "select", selection: next })}
            onUpdate={(id, patch, coalesce) => edit({ type: "updateNode", id, patch, coalesce })}
            onConnect={connect}
            onRemoveEdge={(id) => edit({ type: "removeEdge", id })}
            onRemoveNode={(id) => edit({ type: "removeNode", id })}
          />
        </div>
        <div className="min-w-0 md:col-span-7">
          <RunPanel
            run={run}
            cursor={cursor}
            playing={playing}
            scenarioLabel={scenario?.label ?? ""}
          />
        </div>
      </div>
    </div>
  );
}
