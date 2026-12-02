"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { ChartFrame, LegendKey } from "@/components/charts/ChartFrame";
import { LineChart } from "@/components/charts/LineChart";
import { Button } from "@/components/ui/Button";
import { StatusIndicator, type StatusTone } from "@/components/ui/StatusIndicator";
import { Label, Text } from "@/components/ui/Typography";
import { usePageActive } from "@/features/lab/usePageActive";
import { cn } from "@/lib/utils/cn";

import {
  clock,
  createPulse,
  currentSamples,
  type FaultType,
  type Health,
  HISTORY,
  type PulseAction,
  type PulseEvent,
  pulseReducer,
  type PulseState,
  SERVICES,
  type ServiceId,
  serviceLabel,
  THRESHOLDS,
} from "./engine/simulation";

const HEALTH: Record<Health, { tone: StatusTone; label: string }> = {
  healthy: { tone: "live", label: "Healthy" },
  degraded: { tone: "warning", label: "Degraded" },
  down: { tone: "danger", label: "Down" },
};

const FAULTS: { value: FaultType; label: string }[] = [
  { value: "latency", label: "Latency spike" },
  { value: "errors", label: "Error burst" },
  { value: "outage", label: "Outage" },
];

const control = "min-h-11 border border-border-control bg-bg px-3 py-2 text-body-s text-fg";
const smallAction =
  "min-h-11 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg is-disabled:opacity-40";

const percent = (rate: number) => `${(rate * 100).toFixed(rate < 0.1 ? 1 : 0)}%`;
const ms = (value: number) => `${Math.round(value).toLocaleString("en-GB")} ms`;

function describe(event: PulseEvent): string {
  const name = serviceLabel(event.service);
  switch (event.kind) {
    case "fault":
      return `Fault injected: ${FAULTS.find((f) => f.value === event.fault)?.label.toLowerCase()} on ${name}.`;
    case "fault-cleared":
      return `Fault cleared on ${name}.`;
    case "status":
      return `${name}: ${HEALTH[event.from].label.toLowerCase()} → ${HEALTH[event.to].label.toLowerCase()}.`;
    case "incident-opened":
      return `${event.incident} opened for ${name}.`;
    case "incident-resolved":
      return `${event.incident} resolved for ${name} after ${event.duration} s.`;
  }
}

interface Ping {
  median: number;
  min: number;
  max: number;
  samples: number;
}

/**
 * Pulse: synthetic infrastructure monitoring (ADR 0010). Every service metric
 * is SIMULATED; the "Actual" panel shows real measurements from your browser.
 */
export function PulseDashboard() {
  const rootRef = useRef<HTMLDivElement>(null);
  const active = usePageActive(rootRef);
  const [state, setState] = useState<PulseState>(() => createPulse());
  const stateRef = useRef(state);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<1 | 4>(1);
  const [selected, setSelected] = useState<ServiceId>("orders");
  const [faultService, setFaultService] = useState<ServiceId>("payments");
  const [faultType, setFaultType] = useState<FaultType>("outage");
  const [announcement, setAnnouncement] = useState("");
  const [stepCost, setStepCost] = useState<{
    last: number;
    average: number;
    samples: number;
  } | null>(null);
  const [ping, setPing] = useState<Ping | null>(null);
  const [pinging, setPinging] = useState(false);
  const costs = useRef<number[]>([]);
  const ids = { service: useId(), fault: useId() };

  const apply = useCallback((action: PulseAction) => {
    const next = pulseReducer(stateRef.current, action);
    stateRef.current = next;
    setState(next);
  }, []);

  const running = !paused && active;

  // Advance the simulation while running; measure each tick's compute time (ACTUAL).
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const before = stateRef.current;
      const t0 = performance.now();
      const next = pulseReducer(before, { type: "tick" });
      const cost = performance.now() - t0;
      costs.current = [...costs.current.slice(-29), cost];
      stateRef.current = next;
      setState(next);
      setStepCost({
        last: cost,
        average: costs.current.reduce((a, b) => a + b, 0) / costs.current.length,
        samples: costs.current.length,
      });
      const fresh = next.events.filter(
        (e) =>
          e.tick === next.tick && (e.kind === "incident-opened" || e.kind === "incident-resolved"),
      );
      if (fresh.length) setAnnouncement(fresh.map(describe).join(" "));
    }, 1000 / speed);
    return () => window.clearInterval(timer);
  }, [running, speed]);

  const measurePing = useCallback(async () => {
    setPinging(true);
    const samples: number[] = [];
    try {
      for (let i = 0; i < 5; i++) {
        const t0 = performance.now();
        const response = await fetch("/api/lab/ping", { cache: "no-store" });
        await response.json();
        samples.push(performance.now() - t0);
      }
      const sorted = [...samples].sort((a, b) => a - b);
      setPing({ median: sorted[2]!, min: sorted[0]!, max: sorted[4]!, samples: samples.length });
    } catch {
      setPing(null);
      setAnnouncement("The ping request failed. Check your connection.");
    } finally {
      setPinging(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void measurePing(), 0);
    return () => window.clearTimeout(timer);
  }, [measurePing]);

  const now = currentSamples(state);
  const history = state.history[selected];
  const openIncidents = state.incidents.filter((i) => i.resolvedAt === null);
  const activeFaults = Object.entries(state.faults) as [ServiceId, FaultType][];
  const offsetLabels = history.map((s) =>
    s.tick === state.tick ? "now" : `−${state.tick - s.tick} s`,
  );

  return (
    <div ref={rootRef} className="flex flex-col gap-6">
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {/* Controls */}
      <div className="flex flex-col gap-5 border border-border p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <Button
            variant="secondary"
            plain
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
          >
            {paused ? "Resume" : "Pause"}
          </Button>
          <fieldset className="flex items-center gap-2">
            <legend className="sr-only">Simulation speed</legend>
            {([1, 4] as const).map((value) => (
              <label
                key={value}
                className={cn(
                  "flex min-h-11 min-w-11 cursor-pointer items-center justify-center border px-3 font-mono text-label uppercase transition-feedback has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
                  speed === value
                    ? "border-fg bg-fg text-bg"
                    : "border-border-strong text-fg-muted",
                )}
              >
                <input
                  type="radio"
                  name="pulse-speed"
                  className="sr-only"
                  checked={speed === value}
                  onChange={() => setSpeed(value)}
                />
                {value}× speed
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            onClick={() => {
              apply({ type: "reset" });
              costs.current = [];
              setStepCost(null);
              setAnnouncement("Simulation reset.");
            }}
            className={smallAction}
          >
            Reset
          </button>
        </div>
        <div className="flex flex-col gap-1 lg:items-end">
          <StatusIndicator tone="info" variant="badge" label="Simulated telemetry" />
          <span className="font-mono text-label text-fg-muted uppercase" aria-live="off">
            Simulated time {clock(state.tick)}
            {!running && " · paused"}
            {!active && !paused && " (not visible)"}
          </span>
        </div>
      </div>

      {/* Fault injection */}
      <section
        aria-labelledby="pulse-faults"
        className="flex flex-col gap-4 border border-border p-4"
      >
        <h2 id="pulse-faults" className="font-mono text-label text-fg-subtle uppercase">
          Failure simulation
        </h2>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            apply({ type: "inject", service: faultService, fault: faultType });
            setAnnouncement(`Injected ${faultType} on ${serviceLabel(faultService)}.`);
          }}
        >
          <div className="flex flex-col gap-1">
            <label htmlFor={ids.service} className="text-body-s text-fg-muted">
              Service
            </label>
            <select
              id={ids.service}
              value={faultService}
              onChange={(e) => setFaultService(e.target.value as ServiceId)}
              className={control}
            >
              {SERVICES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={ids.fault} className="text-body-s text-fg-muted">
              Fault
            </label>
            <select
              id={ids.fault}
              value={faultType}
              onChange={(e) => setFaultType(e.target.value as FaultType)}
              className={control}
            >
              {FAULTS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit">Inject fault</Button>
          <button
            type="button"
            disabled={activeFaults.length === 0}
            onClick={() => {
              apply({ type: "clearAll" });
              setAnnouncement("All faults cleared. Services recover over the next ticks.");
            }}
            className={smallAction}
          >
            Recover all
          </button>
        </form>
        {activeFaults.length > 0 && (
          <ul role="list" className="flex flex-wrap gap-2">
            {activeFaults.map(([service, fault]) => (
              <li
                key={service}
                className="flex items-center gap-3 border border-status-danger px-3"
              >
                <span className="text-body-s text-fg">
                  {serviceLabel(service)}: {FAULTS.find((f) => f.value === fault)?.label}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    apply({ type: "clear", service });
                    setAnnouncement(`Fault cleared on ${serviceLabel(service)}.`);
                  }}
                  className={smallAction}
                >
                  Recover
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Services */}
      <section aria-labelledby="pulse-services" className="border border-border">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-border px-4 py-3">
          <h2 id="pulse-services" className="font-mono text-label text-fg-subtle uppercase">
            Services · {openIncidents.length} open incident{openIncidents.length === 1 ? "" : "s"}
          </h2>
          <span className="text-body-s text-fg-subtle">
            Degraded above {THRESHOLDS.degradedP95} ms p95 or {percent(THRESHOLDS.degradedErrors)}{" "}
            errors; down from {percent(THRESHOLDS.downErrors)}.
          </span>
        </div>
        <div
          className="relative overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="Service health table"
        >
          <table className="w-full min-w-media border-collapse text-body-s">
            <caption className="sr-only">
              Simulated health of each service at the current tick
            </caption>
            <thead>
              <tr className="text-left font-mono text-label text-fg-subtle uppercase">
                <th scope="col" className="px-4 py-2 font-normal">
                  Service
                </th>
                <th scope="col" className="px-4 py-2 font-normal">
                  Status
                </th>
                <th scope="col" className="px-4 py-2 text-right font-normal">
                  p95
                </th>
                <th scope="col" className="px-4 py-2 text-right font-normal">
                  Errors
                </th>
                <th scope="col" className="px-4 py-2 text-right font-normal">
                  Req/s
                </th>
                <th scope="col" className="px-4 py-2 font-normal">
                  <span className="sr-only">Trend</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {SERVICES.map((spec) => {
                const sample = now[spec.id];
                const isSelected = selected === spec.id;
                return (
                  <tr
                    key={spec.id}
                    className={cn("border-t border-border", isSelected && "bg-surface-1")}
                  >
                    <th scope="row" className="px-4 py-1 text-left font-normal">
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelected(spec.id)}
                        className={cn(
                          "min-h-11 text-left underline-offset-4 transition-feedback is-hover:underline",
                          isSelected ? "font-medium text-fg" : "text-accent-signal",
                        )}
                      >
                        {spec.label}
                      </button>
                      {state.faults[spec.id] && (
                        <span className="ml-2 text-status-danger">· fault</span>
                      )}
                    </th>
                    <td className="px-4 py-1">
                      <StatusIndicator
                        tone={HEALTH[sample.health].tone}
                        label={HEALTH[sample.health].label}
                      />
                    </td>
                    <td className="px-4 py-1 text-right text-fg tabular-nums">{ms(sample.p95)}</td>
                    <td className="px-4 py-1 text-right text-fg tabular-nums">
                      {percent(sample.errorRate)}
                    </td>
                    <td className="px-4 py-1 text-right text-fg-muted tabular-nums">
                      {sample.rps}
                    </td>
                    <td className="px-4 py-1">
                      <Sparkline values={state.history[spec.id].slice(-40).map((s) => s.p95)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <section
          className="min-w-0 border border-border p-4 lg:col-span-7"
          aria-label="Latency chart"
        >
          <ChartFrame
            title={`Latency · ${serviceLabel(selected)} (simulated)`}
            description={`Last ${HISTORY} simulated seconds. Select a service in the table to switch.`}
            legend={
              <>
                <LegendKey label="p95 (tail)" swatch="chart-1" />
                <LegendKey label="p50 (median)" swatch="chart-2" />
              </>
            }
            rows={[...history].reverse().slice(0, 30)}
            rowKey={(s) => String(s.tick)}
            columns={[
              { header: "Time", cell: (s) => clock(s.tick) },
              { header: "p50", cell: (s) => ms(s.p50), numeric: true },
              { header: "p95", cell: (s) => ms(s.p95), numeric: true },
              { header: "Errors", cell: (s) => percent(s.errorRate), numeric: true },
            ]}
          >
            <LineChart
              height={220}
              series={[
                {
                  id: "p50",
                  label: "p50",
                  swatch: "chart-2",
                  values: history.map((s) => s.p50),
                  reference: true,
                },
                { id: "p95", label: "p95", swatch: "chart-1", values: history.map((s) => s.p95) },
              ]}
              xLabels={offsetLabels}
              format={(v) => ms(v)}
              summary={`Simulated p50 and p95 latency of ${serviceLabel(selected)} over the last ${HISTORY} seconds; p95 is now ${ms(now[selected].p95)}.`}
            />
          </ChartFrame>
        </section>

        <section
          aria-labelledby="pulse-actual"
          className="flex min-w-0 flex-col gap-4 border border-dashed border-status-live p-4 lg:col-span-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="pulse-actual" className="font-mono text-label text-fg-subtle uppercase">
              Actual measurements
            </h2>
            <StatusIndicator tone="live" variant="badge" label="Measured in your browser" />
          </div>
          <Text size="body-s" tone="muted">
            Unlike the services above, these numbers are real.
          </Text>
          <dl className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Label as="dt">Round trip to this server (GET /api/lab/ping)</Label>
              <dd className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-display text-heading-l text-fg tabular-nums">
                  {ping ? `${ping.median.toFixed(1)} ms` : pinging ? "Measuring…" : "—"}
                </span>
                {ping && (
                  <span className="text-body-s text-fg-subtle">
                    median of {ping.samples}, range {ping.min.toFixed(1)}–{ping.max.toFixed(1)} ms
                  </span>
                )}
              </dd>
              <dd>
                <button
                  type="button"
                  onClick={() => void measurePing()}
                  disabled={pinging}
                  className={smallAction}
                >
                  Measure again
                </button>
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <Label as="dt">Simulation cost per tick (CPU in this tab)</Label>
              <dd className="font-display text-heading-l text-fg tabular-nums">
                {stepCost ? `${stepCost.average.toFixed(2)} ms` : "—"}
              </dd>
              <dd className="text-body-s text-fg-subtle">
                {stepCost
                  ? `average of the last ${stepCost.samples} ticks; last ${stepCost.last.toFixed(2)} ms`
                  : "Appears once the simulation runs."}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="pulse-incidents"
          className="min-w-0 border border-border p-4 lg:col-span-5"
        >
          <h2 id="pulse-incidents" className="font-mono text-label text-fg-subtle uppercase">
            Incidents
          </h2>
          {state.incidents.length === 0 ? (
            <p className="mt-4 text-body-s text-fg-muted">
              No incidents. Inject a fault: an incident opens after 3 unhealthy seconds.
            </p>
          ) : (
            <ul role="list" className="mt-4 flex flex-col">
              {state.incidents.slice(0, 8).map((incident) => (
                <li
                  key={incident.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border py-2"
                >
                  <span className="flex items-center gap-3">
                    <StatusIndicator
                      tone={incident.resolvedAt === null ? HEALTH[incident.worst].tone : "neutral"}
                      label={incident.resolvedAt === null ? "Open" : "Resolved"}
                      hollow={incident.resolvedAt !== null}
                    />
                    <span className="text-body-s text-fg">
                      {incident.id} · {serviceLabel(incident.service)} ·{" "}
                      {HEALTH[incident.worst].label.toLowerCase()}
                    </span>
                  </span>
                  <span className="font-mono text-label text-fg-subtle">
                    {clock(incident.openedAt)}
                    {incident.resolvedAt === null
                      ? ` · ${state.tick - incident.openedAt + 1} s ongoing`
                      : ` · ${incident.resolvedAt - incident.openedAt} s`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section
          aria-labelledby="pulse-events"
          className="min-w-0 border border-border p-4 lg:col-span-7"
        >
          <h2 id="pulse-events" className="font-mono text-label text-fg-subtle uppercase">
            Event log
          </h2>
          {state.events.length === 0 ? (
            <p className="mt-4 text-body-s text-fg-muted">
              Status changes, faults and incidents appear here.
            </p>
          ) : (
            <ol
              role="list"
              aria-label="Recent events, newest first"
              className="mt-4 flex max-h-80 flex-col overflow-y-auto"
            >
              {state.events.slice(0, 40).map((event, i) => (
                <li
                  key={`${event.tick}-${i}-${event.kind}`}
                  className="flex gap-3 border-t border-border py-1.5"
                >
                  <span className="shrink-0 font-mono text-label text-fg-subtle">
                    {clock(event.tick)}
                  </span>
                  <span
                    className={cn(
                      "text-body-s",
                      event.kind === "incident-opened" ||
                        (event.kind === "status" && event.to !== "healthy")
                        ? "text-fg"
                        : "text-fg-muted",
                    )}
                  >
                    {describe(event)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

/** Tiny trend line of p95 (decorative: the table and chart carry the values). */
function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const points = values
    .map((v, i) => `${(i / Math.max(1, values.length - 1)) * 80},${20 - (v / max) * 18}`)
    .join(" ");
  return (
    <svg aria-hidden="true" width={80} height={22} className="block">
      <polyline
        points={points}
        fill="none"
        strokeWidth={1.5}
        className="stroke-chart-1"
        strokeLinejoin="round"
      />
    </svg>
  );
}
