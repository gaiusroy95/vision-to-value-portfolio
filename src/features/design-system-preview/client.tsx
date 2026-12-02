"use client";

import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Typography";
import { Vector } from "@/components/ui/Vector";
import { contrastRatio, gradeContrast, parseColor, toHex } from "@/lib/design/contrast";

/* ── Swatch: reads the token's COMPUTED value, so the preview can't drift from CSS ── */

interface SwatchProps {
  /** CSS custom property, e.g. "--color-lime-400" or "--accent-value". */
  token: string;
  role: string;
  /** Contrast is measured against the surface background or foreground. */
  against?: "bg" | "fg";
}

export function Swatch({ token, role, against = "bg" }: SwatchProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [info, setInfo] = useState<{ hex: string; ratio: number | null } | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      const color = parseColor(getComputedStyle(el).backgroundColor);
      const reference = getComputedStyle(el).getPropertyValue(against === "bg" ? "--bg" : "--fg");
      if (!color) return;
      const hex = toHex(color);
      setInfo({ hex, ratio: contrastRatio(hex, reference) });
    });
    return () => cancelAnimationFrame(frame);
  }, [against]);

  return (
    <figure className="flex flex-col gap-3">
      <div
        ref={ref}
        className="aspect-4/3 border border-border"
        style={{ backgroundColor: `var(${token})` }}
      />
      <figcaption className="flex flex-col gap-1">
        <code className="font-mono text-label text-fg">{token}</code>
        <span className="text-body-s text-fg-muted">{role}</span>
        <span className="font-mono text-label text-fg-subtle">
          {info ? (
            <>
              {info.hex}
              {info.ratio !== null && (
                <>
                  {" · "}
                  {info.ratio.toFixed(2)}:1 vs {against} · {gradeContrast(info.ratio)}
                </>
              )}
            </>
          ) : (
            "…"
          )}
        </span>
      </figcaption>
    </figure>
  );
}

/* ── Live environment readouts ─────────────────────────────────────────── */

export function ReducedMotionStatus() {
  const reduced = useReducedMotion();
  return (
    <span role="status" className="font-mono text-label text-fg uppercase">
      prefers-reduced-motion: {reduced ? "reduce" : "no-preference"}
    </span>
  );
}

/* ── Motion lab ────────────────────────────────────────────────────────── */

const durations = ["instant", "quick", "base", "slow", "resolve"] as const;
const easings = ["resolve", "out", "in-out"] as const;

export function MotionLab() {
  const [played, setPlayed] = useState(false);
  const [vectorKey, setVectorKey] = useState(0);

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="secondary" onClick={() => setPlayed((value) => !value)}>
          {played ? "Reset tracks" : "Play tracks"}
        </Button>
        <ReducedMotionStatus />
      </div>

      <div className="flex flex-col gap-6">
        <Label as="p">Durations · ease-resolve</Label>
        {durations.map((name) => (
          <Track
            key={name}
            label={`duration-${name}`}
            played={played}
            duration={`var(--duration-${name})`}
            easing="var(--ease-resolve)"
          />
        ))}
      </div>

      <div className="flex flex-col gap-6">
        <Label as="p">Easings · duration-resolve</Label>
        {easings.map((name) => (
          <Track
            key={name}
            label={`ease-${name}`}
            played={played}
            duration="var(--duration-resolve)"
            easing={`var(--ease-${name})`}
          />
        ))}
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-4">
          <Label as="p">Vector Resolve (draw once, ≤ 1.6s)</Label>
          <Button variant="ghost" onClick={() => setVectorKey((key) => key + 1)}>
            Replay
          </Button>
        </div>
        <div className="max-w-media">
          <Vector key={vectorKey} motion="draw" />
        </div>
      </div>
    </div>
  );
}

function Track({
  label,
  played,
  duration,
  easing,
}: {
  label: string;
  played: boolean;
  duration: string;
  easing: string;
}) {
  return (
    <div className="grid grid-cols-4 items-center gap-4 sm:grid-cols-8 md:grid-cols-12">
      <code className="col-span-full font-mono text-label text-fg-muted sm:col-span-2 md:col-span-3">
        {label}
      </code>
      <div className="relative col-span-full h-3 border-b border-border sm:col-span-6 md:col-span-9">
        {/* The mover is (track − node) wide, so translateX(100%) lands the node at the end. */}
        <div
          className="h-full"
          style={{
            width: "calc(100% - 0.75rem)",
            transform: played ? "translateX(100%)" : "translateX(0)",
            transitionProperty: "transform",
            transitionDuration: duration,
            transitionTimingFunction: easing,
          }}
        >
          <span aria-hidden="true" className="block size-3 bg-accent-value" />
        </div>
      </div>
    </div>
  );
}
