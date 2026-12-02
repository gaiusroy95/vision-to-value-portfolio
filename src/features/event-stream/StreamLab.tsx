"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { BarList } from "@/components/charts/BarList";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Label } from "@/components/ui/Typography";
import { usePageActive } from "@/features/lab/usePageActive";
import { cn } from "@/lib/utils/cn";

import {
  createGenerator,
  EVENT_TYPES,
  type Generator,
  type StreamEvent,
  WINDOW_SECONDS,
  WindowAggregator,
  type WindowSnapshot,
} from "./engine/stream";

const RATES = [5, 50, 200, 1000, 5000];
const BURST_SECONDS = 3;
const smallAction =
  "min-h-11 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg is-disabled:opacity-40";

const typeLabel = (id: string) => EVENT_TYPES.find((t) => t.id === id)?.label ?? id;
const euro = (cents: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(cents / 100);

interface Engine {
  generator: Generator;
  window: WindowAggregator;
  time: number;
  feed: StreamEvent[];
  version: number;
}

const newEngine = (): Engine => ({
  generator: createGenerator(11),
  window: new WindowAggregator(),
  time: 0,
  feed: [],
  version: 0,
});

interface Perf {
  frameMs: number;
  drawMs: number;
  processed: number;
}

/**
 * Event Stream (ADR 0010): synthetic events generated and aggregated in the
 * browser, drawn on a canvas only when data changed. Event figures are
 * SIMULATED; frame and draw times are MEASURED.
 */
export default function StreamLab() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = usePageActive(rootRef);
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(200);
  const [burstUntil, setBurstUntil] = useState(0);
  const [bursting, setBursting] = useState(false);
  const [snapshot, setSnapshot] = useState<WindowSnapshot | null>(null);
  const [feed, setFeed] = useState<StreamEvent[]>([]);
  const [perf, setPerf] = useState<Perf | null>(null);
  const engine = useRef<Engine>(newEngine());
  const settings = useRef({ rate, burstUntil });
  const rateId = useId();

  useEffect(() => {
    settings.current = { rate, burstUntil };
  }, [rate, burstUntil]);

  const draw = useCallback((snap: WindowSnapshot) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return 0;
    const t0 = performance.now();
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const style = getComputedStyle(canvas);
    const color = (name: string) => style.getPropertyValue(name).trim();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);

    const pad = { left: 52, right: 12, top: 12, bottom: 24 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const max = Math.max(10, ...snap.perSecond) * 1.1;
    const step = 10 ** Math.floor(Math.log10(max / 3));
    const tick = [1, 2, 5, 10].map((m) => m * step).find((s) => max / s <= 5) ?? step * 10;

    context.font = `12px ${style.getPropertyValue("--font-jetbrains-mono") || "monospace"}`;
    context.textAlign = "right";
    context.textBaseline = "middle";
    for (let value = 0; value <= max; value += tick) {
      const y = pad.top + innerH - (value / max) * innerH;
      context.strokeStyle = color(value === 0 ? "--border-strong" : "--border");
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(pad.left, Math.round(y) + 0.5);
      context.lineTo(width - pad.right, Math.round(y) + 0.5);
      context.stroke();
      context.fillStyle = color("--fg-subtle");
      context.fillText(value.toLocaleString("en-GB"), pad.left - 8, y);
    }
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    ["−60 s", "−30 s", "now"].forEach((text, i) => {
      context.fillText(text, pad.left + (innerW * i) / 2, height - 6);
    });

    const n = snap.perSecond.length;
    const x = (i: number) => pad.left + (i / (n - 1)) * innerW;
    const y = (v: number) => pad.top + innerH - (v / max) * innerH;
    // Area wash (~10%), then the 2px line.
    context.beginPath();
    snap.perSecond.forEach((v, i) =>
      i === 0 ? context.moveTo(x(i), y(v)) : context.lineTo(x(i), y(v)),
    );
    context.lineTo(x(n - 1), y(0));
    context.lineTo(x(0), y(0));
    context.closePath();
    context.globalAlpha = 0.1;
    context.fillStyle = color("--chart-1");
    context.fill();
    context.globalAlpha = 1;
    context.beginPath();
    snap.perSecond.forEach((v, i) =>
      i === 0 ? context.moveTo(x(i), y(v)) : context.lineTo(x(i), y(v)),
    );
    context.strokeStyle = color("--chart-1");
    context.lineWidth = 2;
    context.lineJoin = "round";
    context.lineCap = "round";
    context.stroke();
    return performance.now() - t0;
  }, []);

  // Animation loop: runs only while unpaused and visible.
  useEffect(() => {
    if (paused || !active) return;
    let frame = 0;
    let last = performance.now();
    let lastDraw = 0;
    let lastUi = 0;
    let drawnVersion = -1;
    const frameTimes: number[] = [];
    let drawMs = 0;
    let processed = 0;

    const loop = (now: number) => {
      // rAF timestamps can precede the time recorded at setup: never go backwards.
      const dt = Math.max(0, Math.min(250, now - last));
      last = now;
      frameTimes.push(dt);
      if (frameTimes.length > 60) frameTimes.shift();

      const e = engine.current;
      const burst = now < settings.current.burstUntil ? 10 : 1;
      const events = e.generator.next(e.time, dt, settings.current.rate * burst);
      e.window.add(events);
      e.time += dt;
      e.window.advance(e.time);
      processed += events.length;
      if (events.length) {
        // Back-pressure by sampling: the feed shows at most 2 events per frame.
        e.feed = [...events.slice(-2).reverse(), ...e.feed].slice(0, 10);
        e.version++;
      }

      const interval = reducedMotion ? 1000 : 0;
      if (e.version !== drawnVersion && now - lastDraw >= interval) {
        drawMs = draw(e.window.snapshot());
        drawnVersion = e.version;
        lastDraw = now;
      }
      if (now - lastUi > 250) {
        lastUi = now;
        setSnapshot(e.window.snapshot());
        setFeed(e.feed);
        setPerf({
          frameMs: frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length,
          drawMs,
          processed,
        });
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [paused, active, reducedMotion, draw]);

  // Clear the "Bursting" label when the burst ends.
  useEffect(() => {
    if (!bursting) return;
    const timer = window.setTimeout(() => setBursting(false), BURST_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [bursting]);

  const reset = () => {
    engine.current = newEngine();
    setBursting(false);
    setSnapshot(null);
    setFeed([]);
    setPerf(null);
    setBurstUntil(0);
    const canvas = canvasRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const running = !paused && active;

  return (
    <div ref={rootRef} className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border border-border p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-end gap-4">
          <Button
            variant="secondary"
            plain
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
          >
            {paused ? "Resume" : "Pause"}
          </Button>
          <div className="flex flex-col gap-1">
            <label htmlFor={rateId} className="text-body-s text-fg-muted">
              Arrival rate
            </label>
            <select
              id={rateId}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="min-h-11 border border-border-control bg-bg px-3 text-body-s text-fg"
            >
              {RATES.map((r) => (
                <option key={r} value={r}>
                  {r.toLocaleString("en-GB")} events/s
                </option>
              ))}
            </select>
          </div>
          <Button
            variant="secondary"
            plain
            disabled={paused}
            onClick={() => {
              setBurstUntil(performance.now() + BURST_SECONDS * 1000);
              setBursting(true);
            }}
          >
            Burst ×10 for {BURST_SECONDS} s
          </Button>
          <button type="button" onClick={reset} className={smallAction}>
            Reset
          </button>
        </div>
        <span className="font-mono text-label text-fg-muted uppercase">
          {running
            ? bursting
              ? "Bursting"
              : "Streaming"
            : paused
              ? "Paused"
              : "Paused while not visible"}
          {reducedMotion && " · chart redraws once per second (reduced motion)"}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="stream-throughput"
          className="flex min-w-0 flex-col gap-4 border border-border p-4 lg:col-span-8"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="stream-throughput" className="text-body-s font-medium text-fg">
              Events per second, last {WINDOW_SECONDS} s
            </h2>
            <StatusIndicator tone="info" variant="badge" label="Simulated events" />
          </div>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={
              snapshot
                ? `Events per second over the last ${WINDOW_SECONDS} seconds: latest ${snapshot.lastSecond}, peak ${snapshot.peak}.`
                : "Events per second chart, waiting for data."
            }
            className="h-64 w-full"
          />
          <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-4">
            {[
              ["Last second", snapshot ? snapshot.lastSecond.toLocaleString("en-GB") : "—"],
              ["Peak", snapshot ? snapshot.peak.toLocaleString("en-GB") : "—"],
              [`In window`, snapshot ? snapshot.total.toLocaleString("en-GB") : "—"],
              ["Revenue in window", snapshot ? euro(snapshot.revenue) : "—"],
            ].map(([term, value]) => (
              <div key={term} className="flex flex-col gap-1">
                <Label as="dt">{term}</Label>
                <dd className="font-display text-heading-m text-fg tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="stream-actual"
          className="flex min-w-0 flex-col gap-4 border border-dashed border-status-live p-4 lg:col-span-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="stream-actual" className="font-mono text-label text-fg-subtle uppercase">
              Actual measurements
            </h2>
            <StatusIndicator tone="live" variant="badge" label="Measured" />
          </div>
          <dl className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <Label as="dt">Frame interval</Label>
              <dd className="font-display text-heading-m text-fg tabular-nums">
                {perf ? `${perf.frameMs.toFixed(1)} ms` : "—"}
              </dd>
              <dd className="text-body-s text-fg-subtle">
                {perf
                  ? `≈ ${Math.round(1000 / Math.max(1, perf.frameMs))} frames per second`
                  : "Average of the last 60 frames."}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <Label as="dt">Canvas draw cost</Label>
              <dd className="font-display text-heading-m text-fg tabular-nums">
                {perf ? `${perf.drawMs.toFixed(2)} ms` : "—"}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <Label as="dt">Events processed since start</Label>
              <dd className="font-display text-heading-m text-fg tabular-nums">
                {perf ? perf.processed.toLocaleString("en-GB") : "—"}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section
          className="min-w-0 border border-border p-4 lg:col-span-7"
          aria-label="Events by type"
        >
          <ChartFrame
            title="Events by type, last 60 s"
            description="Single-hue bars; counts at the tip."
            rows={EVENT_TYPES.map((t) => ({
              id: t.id,
              label: t.label,
              count: snapshot?.totals[t.id] ?? 0,
            }))}
            rowKey={(r) => r.id}
            columns={[
              { header: "Type", cell: (r) => r.label },
              { header: "Events", cell: (r) => r.count.toLocaleString("en-GB"), numeric: true },
            ]}
          >
            <BarList
              data={EVENT_TYPES.map((t) => {
                const count = snapshot?.totals[t.id] ?? 0;
                return {
                  id: t.id,
                  label: t.label,
                  value: count,
                  display: count.toLocaleString("en-GB"),
                };
              })}
            />
          </ChartFrame>
        </section>
        <section
          aria-labelledby="stream-feed"
          className="min-w-0 border border-border p-4 lg:col-span-5"
        >
          <h2 id="stream-feed" className="text-body-s font-medium text-fg">
            Sampled feed
          </h2>
          <p className="mt-1 text-body-s text-fg-subtle">At most two events per frame are shown.</p>
          <ol role="list" aria-label="Recent sampled events" className="mt-4 flex flex-col">
            {feed.length === 0 ? (
              <li className="text-body-s text-fg-muted">
                {paused ? "Paused." : "Waiting for events…"}
              </li>
            ) : (
              feed.map((event, i) => (
                <li
                  key={`${event.t}-${i}`}
                  className="flex justify-between gap-3 border-t border-border py-1.5 font-mono text-label"
                >
                  <span
                    className={cn(event.type === "error" ? "text-status-danger" : "text-fg-muted")}
                  >
                    {typeLabel(event.type)}
                  </span>
                  <span className="text-fg-subtle">
                    {event.amount ? `${euro(event.amount)} · ` : ""}
                    {(event.t / 1000).toFixed(2)} s
                  </span>
                </li>
              ))
            )}
          </ol>
        </section>
      </div>
    </div>
  );
}
