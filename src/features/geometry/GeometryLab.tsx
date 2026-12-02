"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Label } from "@/components/ui/Typography";
import { usePageActive } from "@/features/lab/usePageActive";
import { cn } from "@/lib/utils/cn";

import {
  DEFAULT_PARAMS,
  generate,
  PARAM_RANGES,
  projectMesh,
  type Rotation,
  type ShapeId,
  type ShapeParams,
} from "./engine/geometry";

const SHAPES: { id: ShapeId; label: string }[] = [
  { id: "torus-knot", label: "Torus knot" },
  { id: "superformula", label: "Superformula" },
  { id: "lissajous", label: "Lissajous ribbon" },
];
const INITIAL_ROTATION: Rotation = { x: -0.5, y: 0.6, z: 0 };
const BANDS = 8;
const DEG = 180 / Math.PI;
const smallAction =
  "min-h-11 font-mono text-label text-fg-muted uppercase underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg is-disabled:opacity-40";

const wrap = (angle: number) => {
  const tau = Math.PI * 2;
  return ((((angle + Math.PI) % tau) + tau) % tau) - Math.PI;
};

/**
 * Procedural Geometry (ADR 0010): parametric meshes rotated and projected by
 * hand onto a Canvas 2D. Nothing moves unless you move it; "Spin" is opt-in
 * and unavailable under reduced motion.
 */
export default function GeometryLab() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawCostRef = useRef<HTMLElement>(null);
  const active = usePageActive(rootRef);
  const reducedMotion = useReducedMotion();
  const [shape, setShape] = useState<ShapeId>("torus-knot");
  const [params, setParams] = useState<ShapeParams>(DEFAULT_PARAMS);
  const [rotation, setRotation] = useState<Rotation>(INITIAL_ROTATION);
  const [spin, setSpin] = useState(false);
  const [size, setSize] = useState({ width: 600, height: 420 });
  const drag = useRef<{ x: number; y: number; rotation: Rotation; id: number } | null>(null);
  const base = useId();

  // Geometry is regenerated only when the shape or its parameters change.
  const mesh = useMemo(() => generate(shape, params[shape]), [shape, params]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const update = () => setSize({ width: canvas.clientWidth, height: canvas.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // Draw: project, sort back to front, stroke in depth bands.
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const t0 = performance.now();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);
    context.setTransform(dpr, 0, 0, dpr, (size.width / 2) * dpr, (size.height / 2) * dpr);
    context.clearRect(-size.width / 2, -size.height / 2, size.width, size.height);
    const edges = projectMesh(mesh, rotation, Math.min(size.width, size.height) * 0.36);
    const style = getComputedStyle(canvas);
    context.strokeStyle = style.getPropertyValue("--fg").trim();
    context.lineWidth = 1;
    context.lineCap = "round";
    for (let band = 0; band < BANDS; band++) {
      const lo = -1 + (2 * band) / BANDS;
      const hi = lo + 2 / BANDS;
      context.globalAlpha = 0.12 + 0.88 * ((band + 0.5) / BANDS) ** 1.4;
      context.beginPath();
      for (const e of edges) {
        if (e.depth < lo || (e.depth >= hi && band < BANDS - 1)) continue;
        context.moveTo(e.x1, e.y1);
        context.lineTo(e.x2, e.y2);
      }
      context.stroke();
    }
    context.globalAlpha = 1;
    if (drawCostRef.current) {
      drawCostRef.current.textContent = `${(performance.now() - t0).toFixed(2)} ms for ${edges.length.toLocaleString("en-GB")} edges`;
    }
  }, [mesh, rotation, size]);

  const spinning = spin && !reducedMotion && active;
  useEffect(() => {
    if (!spinning) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      setRotation((r) => ({ ...r, y: wrap(r.y + dt * 0.0006) }));
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [spinning]);

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, rotation, id: event.pointerId };
  };
  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    setRotation({
      ...d.rotation,
      y: wrap(d.rotation.y + (event.clientX - d.x) * 0.01),
      x: wrap(d.rotation.x + (event.clientY - d.y) * 0.01),
    });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const step = (event.shiftKey ? 15 : 5) / DEG;
    const moves: Record<string, Partial<Rotation>> = {
      ArrowLeft: { y: rotation.y - step },
      ArrowRight: { y: rotation.y + step },
      ArrowUp: { x: rotation.x - step },
      ArrowDown: { x: rotation.x + step },
    };
    if (event.key === "Home") {
      event.preventDefault();
      setRotation(INITIAL_ROTATION);
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setRotation((r) => ({ x: wrap(move.x ?? r.x), y: wrap(move.y ?? r.y), z: r.z }));
  };

  const ranges = PARAM_RANGES[shape] as Record<
    string,
    { min: number; max: number; step: number; label: string }
  >;
  const current = params[shape] as Record<string, number>;
  const shapeLabel = SHAPES.find((s) => s.id === shape)!.label;
  const summary = `${shapeLabel}: ${mesh.vertices.length.toLocaleString("en-GB")} vertices, ${mesh.edges.length.toLocaleString("en-GB")} edges, rotated ${Math.round(rotation.x * DEG)}° around x and ${Math.round(rotation.y * DEG)}° around y.`;

  return (
    <div ref={rootRef} className="grid items-start gap-6 lg:grid-cols-12">
      <section
        aria-labelledby="geometry-view"
        className="flex min-w-0 flex-col gap-3 border border-border p-4 lg:col-span-8"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="geometry-view" className="text-body-s font-medium text-fg">
            {shapeLabel}
          </h2>
          <span className="font-mono text-label text-fg-subtle uppercase">
            Drag, or focus and use the arrow keys
          </span>
        </div>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label={`${summary} Arrow keys rotate; Shift rotates faster; Home resets.`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={onKeyDown}
          className="h-96 w-full cursor-grab touch-none bg-surface-1 active:cursor-grabbing"
        />
        <p className="text-body-s text-fg-muted" aria-live="polite">
          {summary}
        </p>
      </section>

      <div className="flex min-w-0 flex-col gap-6 lg:col-span-4">
        <section
          aria-labelledby="geometry-controls"
          className="flex flex-col gap-5 border border-border p-4"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="geometry-controls" className="font-mono text-label text-fg-subtle uppercase">
              Parameters
            </h2>
            <button
              type="button"
              onClick={() => {
                setParams(DEFAULT_PARAMS);
                setRotation(INITIAL_ROTATION);
                setSpin(false);
              }}
              className={smallAction}
            >
              Reset
            </button>
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-body-s text-fg">Shape</legend>
            {SHAPES.map((s) => (
              <label
                key={s.id}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center border px-3 text-body-s transition-feedback has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus",
                  shape === s.id
                    ? "border-fg text-fg"
                    : "border-border text-fg-muted is-hover:border-border-strong",
                )}
              >
                <input
                  type="radio"
                  name="geometry-shape"
                  className="sr-only"
                  checked={shape === s.id}
                  onChange={() => setShape(s.id)}
                />
                {s.label}
              </label>
            ))}
          </fieldset>
          {Object.entries(ranges).map(([key, range]) => {
            const id = `${base}-${key}`;
            return (
              <div key={`${shape}-${key}`} className="flex flex-col gap-1">
                <div className="flex justify-between gap-3">
                  <label htmlFor={id} className="text-body-s text-fg">
                    {range.label}
                  </label>
                  <output htmlFor={id} className="font-mono text-label text-fg-muted">
                    {current[key]}
                  </output>
                </div>
                <input
                  id={id}
                  type="range"
                  min={range.min}
                  max={range.max}
                  step={range.step}
                  value={current[key]}
                  onChange={(e) =>
                    setParams((p) => ({
                      ...p,
                      [shape]: { ...p[shape], [key]: Number(e.target.value) },
                    }))
                  }
                  className="min-h-11 w-full accent-accent-signal"
                />
              </div>
            );
          })}
        </section>

        <section
          aria-labelledby="geometry-motion"
          className="flex flex-col gap-4 border border-border p-4"
        >
          <h2 id="geometry-motion" className="font-mono text-label text-fg-subtle uppercase">
            Rotation
          </h2>
          {(["x", "y"] as const).map((axis) => {
            const id = `${base}-rot-${axis}`;
            return (
              <div key={axis} className="flex flex-col gap-1">
                <div className="flex justify-between gap-3">
                  <label htmlFor={id} className="text-body-s text-fg">
                    Around {axis}
                  </label>
                  <output htmlFor={id} className="font-mono text-label text-fg-muted">
                    {Math.round(rotation[axis] * DEG)}°
                  </output>
                </div>
                <input
                  id={id}
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={Math.round(rotation[axis] * DEG)}
                  onChange={(e) =>
                    setRotation((r) => ({ ...r, [axis]: Number(e.target.value) / DEG }))
                  }
                  className="min-h-11 w-full accent-accent-signal"
                />
              </div>
            );
          })}
          <div className="flex flex-col items-start gap-2">
            <Button
              variant="secondary"
              plain
              aria-pressed={spin}
              disabled={reducedMotion}
              onClick={() => setSpin((s) => !s)}
            >
              {spin ? "Stop spinning" : "Spin"}
            </Button>
            <p className="text-body-s text-fg-subtle">
              {reducedMotion
                ? "Spinning is off because your system asks for reduced motion. Drag or use the sliders instead."
                : "Off by default. Stops automatically when the experiment is out of view."}
            </p>
          </div>
        </section>

        <section
          aria-labelledby="geometry-actual"
          className="flex flex-col gap-2 border border-dashed border-status-live p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="geometry-actual" className="font-mono text-label text-fg-subtle uppercase">
              Actual measurement
            </h2>
            <StatusIndicator tone="live" variant="badge" label="Measured" />
          </div>
          <Label as="p">Last frame: project, sort and draw</Label>
          <p className="font-display text-heading-m text-fg tabular-nums">
            <span ref={drawCostRef}>—</span>
          </p>
        </section>
      </div>
    </div>
  );
}
