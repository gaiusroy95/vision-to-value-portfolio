import { processCopy, type ProcessStageId } from "@/content/process";
import { cn } from "@/lib/utils/cn";

import { type Mark, stageLayout, VIEW } from "./engine/layout";

const BASE = 16;

/** One mark: a fixed 16-unit shape, placed and scaled by a CSS transform so it can transition. */
function MarkShape({ mark, index }: { mark: Mark; index: number }) {
  const scale = mark.size / BASE;
  const round = mark.shape === "ring" || mark.shape === "node";
  return (
    <g
      style={{
        transform: `translate(${mark.x - mark.size / 2}px, ${mark.y - mark.size / 2}px) scale(${scale})`,
        transitionDelay: `${index * 12}ms`,
      }}
      className="transition-state motion-reduce:transition-none"
    >
      <rect
        width={BASE}
        height={BASE}
        rx={round ? BASE / 2 : 0}
        vectorEffect="non-scaling-stroke"
        strokeWidth={1.5}
        className={cn(
          mark.shape === "ring" && "fill-none stroke-fg-subtle",
          mark.shape === "node" && "fill-bg stroke-fg",
          mark.shape === "module" && "fill-bg stroke-accent-signal",
          mark.shape === "solid" && "fill-fg stroke-fg",
          mark.shape === "value" && "fill-accent-value stroke-accent-value",
        )}
      />
      {mark.shape === "node" && (
        <path
          d={`M${BASE / 2} 2V${BASE - 2}M2 ${BASE / 2}H${BASE - 2}`}
          vectorEffect="non-scaling-stroke"
          strokeWidth={1}
          className="stroke-accent-signal"
        />
      )}
    </g>
  );
}

/**
 * "Resolution": the same 16 marks rearranged for each stage (ADR 0012). It
 * changes only when the visitor selects a stage: a state transition, never a
 * loop. Under reduced motion it changes instantly. The tab panel carries all
 * the content; this graphic is described, not relied on.
 */
export function ResolutionVisual({
  stage,
  className,
}: {
  stage: ProcessStageId;
  className?: string;
}) {
  const layout = stageLayout(stage);
  return (
    <svg
      role="img"
      aria-label={`${processCopy.visual.label(stage)}: ${processCopy.visual.descriptions[stage]}`}
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      className={cn("block h-auto w-full", className)}
    >
      {/* Connections and the baseline appear with their stage. */}
      <g key={stage} className="motion-safe:animate-fidelity-reveal">
        {layout.lines.map((l, i) => (
          <line key={i} {...l} strokeWidth={1} className="stroke-accent-signal" />
        ))}
        {layout.baseline && (
          <>
            <line {...layout.baseline} strokeWidth={1} className="stroke-fg-subtle" />
            {layout.marks.slice(8).map((m, i) => (
              <line
                key={i}
                x1={m.x}
                x2={m.x}
                y1={layout.baseline!.y1 + 4}
                y2={layout.baseline!.y1 + 10}
                strokeWidth={1}
                className="stroke-fg-subtle"
              />
            ))}
          </>
        )}
      </g>
      {layout.marks.map((mark, i) => (
        <MarkShape key={i} mark={mark} index={i} />
      ))}
    </svg>
  );
}
