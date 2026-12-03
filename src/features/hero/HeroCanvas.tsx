"use client";

import { useEffect, useEffectEvent, useRef } from "react";

import {
  around,
  BASE_ROTATION,
  createLayout,
  DESKTOP_LAYOUT,
  DIAMOND,
  facetLight,
  type HeroLayout,
  lerp,
  lerp2,
  progressAt,
  projectDiamond,
  stageAt,
  TIMELINE,
  TIMELINE_TOTAL,
  type Vec2,
} from "@/features/hero/geometry";

interface HeroCanvasProps {
  /** Changing this value replays the transformation from F0. */
  replayToken: number;
  onStage: (stage: number) => void;
  onUnsupported: () => void;
}

interface Palette {
  fg: string;
  muted: string;
  subtle: string;
  signal: string;
  value: string;
  grid: string;
}

const POINTER_YAW = 0.55;
const POINTER_PITCH = 0.22;
const SMOOTHING = 0.085;

/**
 * Canvas 2D engine for the hero (loaded only on desktop with motion allowed).
 * Plays the F0 → F3 transformation once, then rests. A fine pointer tilts the
 * finished diamond; frames are requested only while something is changing,
 * so an idle hero costs nothing.
 */
export default function HeroCanvas({ replayToken, onStage, onUnsupported }: HeroCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reportStage = useEffectEvent(onStage);
  const reportUnsupported = useEffectEvent(onUnsupported);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx) {
      reportUnsupported();
      return;
    }

    const css = getComputedStyle(canvas);
    const token = (name: string) => css.getPropertyValue(name).trim();
    const palette: Palette = {
      fg: token("--fg"),
      muted: token("--fg-muted"),
      subtle: token("--fg-subtle"),
      signal: token("--accent-signal"),
      value: token("--accent-value"),
      grid: token("--border-strong"),
    };

    let layout: HeroLayout | null = null;
    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = true;
    let stage = -1;
    const start = performance.now();
    const rotation: { yaw: number; pitch: number } = { ...BASE_ROTATION };
    const target = { ...rotation };
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout = createLayout(width, height, DESKTOP_LAYOUT);
      request();
    };

    const draw = (now: number): boolean => {
      if (!layout) return false;
      const elapsed = now - start;
      const p = progressAt(elapsed);
      const intro = elapsed < TIMELINE_TOTAL;

      rotation.yaw = lerp(rotation.yaw, target.yaw, SMOOTHING);
      rotation.pitch = lerp(rotation.pitch, target.pitch, SMOOTHING);
      const turning =
        Math.abs(rotation.yaw - target.yaw) > 0.0005 ||
        Math.abs(rotation.pitch - target.pitch) > 0.0005;

      const nextStage = stageAt(p);
      if (nextStage !== stage) {
        stage = nextStage;
        reportStage(stage);
      }

      ctx.clearRect(0, 0, width, height);
      const { origin, radius, step, center } = layout;
      const live = projectDiamond(center, radius, rotation.yaw, rotation.pitch).points;

      // Particle positions along the Fidelity Scale.
      const positions: Vec2[] = layout.f0.map((f0, i) => {
        if (p <= 1) return lerp2(f0, layout!.f1[i]!, p);
        if (p <= 2) return lerp2(layout!.f1[i]!, layout!.f2[i]!, p - 1);
        return lerp2(layout!.f2[i]!, live[i]!, p - 2);
      });

      const w1 = around(p, 1);
      const w2 = around(p, 2);
      const w3 = Math.max(0, p - 2);

      // F2 grid — the structure the build snaps to.
      if (w2 > 0.01) {
        ctx.globalAlpha = w2 * 0.35;
        ctx.strokeStyle = palette.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const span = radius * 1.5;
        for (let x = center[0] - span; x <= center[0] + span + 0.5; x += step) {
          ctx.moveTo(Math.round(x) + 0.5, center[1] - span);
          ctx.lineTo(Math.round(x) + 0.5, center[1] + span);
        }
        for (let y = center[1] - span; y <= center[1] + span + 0.5; y += step) {
          ctx.moveTo(center[0] - span, Math.round(y) + 0.5);
          ctx.lineTo(center[0] + span, Math.round(y) + 0.5);
        }
        ctx.stroke();
      }

      // F0 signal — one pulse from the seed, never repeated.
      const pulse = Math.min(1, elapsed / (TIMELINE.hold + TIMELINE.toStructure * 0.6));
      if (pulse < 1) {
        ctx.globalAlpha = (1 - pulse) * 0.6;
        ctx.strokeStyle = palette.subtle;
        ctx.beginPath();
        ctx.arc(origin[0], origin[1], 3 + pulse * radius * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Dust — fragments of the idea that don't survive.
      const dustAlpha = p < 1 ? 0.55 : Math.max(0, (0.55 * (2.2 - p)) / 1.2);
      if (dustAlpha > 0.01) {
        ctx.globalAlpha = dustAlpha;
        ctx.fillStyle = palette.subtle;
        for (const d of layout.dust) {
          const pos = p <= 1 ? lerp2(d.f0, d.f1, p) : lerp2(d.f1, d.f2, Math.min(1, p - 1));
          ctx.fillRect(pos[0] - 0.75, pos[1] - 0.75, 1.5, 1.5);
        }
      }

      // Facet light — only once the object has resolved.
      if (w3 > 0.01) {
        ctx.fillStyle = palette.fg;
        for (const facet of DIAMOND.facets) {
          ctx.globalAlpha = w3 * (0.015 + facetLight(positions, facet) * 0.07);
          ctx.beginPath();
          facet.forEach((v, k) => {
            const [x, y] = positions[v]!;
            if (k === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.closePath();
          ctx.fill();
        }
      }

      // Edges: muted connections (F1) → signal blue (F2) → ivory (F3).
      const strokeEdges = (color: string, alpha: number) => {
        if (alpha < 0.01) return;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const [a, b] of DIAMOND.edges) {
          ctx.moveTo(positions[a]![0], positions[a]![1]);
          ctx.lineTo(positions[b]![0], positions[b]![1]);
        }
        ctx.stroke();
      };
      strokeEdges(palette.muted, Math.min(1, p) * (1 - w3) * 0.32);
      strokeEdges(palette.signal, w2 * 0.6);
      strokeEdges(palette.fg, w3 * 0.9);

      // Nodes: points (F0/F1) → squares (F2) → only the Value Node remains (F3).
      const pointAlpha = 1 - Math.min(1, p);
      if (pointAlpha + w1 > 0.01) {
        ctx.globalAlpha = Math.max(pointAlpha, w1) * 0.9;
        ctx.fillStyle = palette.fg;
        for (const [x, y] of positions) ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      if (w2 > 0.01) {
        ctx.globalAlpha = w2;
        ctx.fillStyle = palette.signal;
        for (const [x, y] of positions) ctx.fillRect(x - 2, y - 2, 4, 4);
      }
      // The seed itself stays brightest until it opens.
      if (p < 1) {
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = palette.fg;
        ctx.beginPath();
        ctx.arc(origin[0], origin[1], 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (w3 > 0.01) {
        const culet = positions[DIAMOND.culet]!;
        const size = Math.max(5, radius * 0.07) * (0.6 + 0.4 * w3);
        ctx.globalAlpha = w3;
        ctx.fillStyle = palette.value;
        ctx.fillRect(culet[0] - size / 2, culet[1] + size * 0.6, size, size);
      }
      ctx.globalAlpha = 1;

      return intro || turning;
    };

    const tick = (now: number) => {
      frame = 0;
      if (draw(now) && visible) request();
    };

    function request() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      // Scrolled away: nothing to draw, so don't schedule frames for every move.
      if (!visible) return;
      const rect = canvas.getBoundingClientRect();
      const nx = Math.max(
        -1,
        Math.min(1, (event.clientX - (rect.left + rect.width / 2)) / rect.width),
      );
      const ny = Math.max(
        -1,
        Math.min(1, (event.clientY - (rect.top + rect.height / 2)) / rect.height),
      );
      target.yaw = BASE_ROTATION.yaw + nx * POINTER_YAW;
      target.pitch = BASE_ROTATION.pitch + ny * POINTER_PITCH;
      request();
    };
    const onPointerLeave = () => {
      target.yaw = BASE_ROTATION.yaw;
      target.pitch = BASE_ROTATION.pitch;
      request();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) request();
    });
    visibility.observe(canvas);
    if (finePointer) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerLeave);
    }
    resize();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [replayToken]);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />;
}
