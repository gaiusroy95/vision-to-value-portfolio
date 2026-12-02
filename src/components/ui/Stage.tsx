import { cn } from "@/lib/utils/cn";
import { type Stage } from "@/types/content";

export const stageNames: Record<Stage, string> = {
  F0: "Vision",
  F1: "Structure",
  F2: "Build",
  F3: "Value",
};

interface StageGlyphProps {
  stage: Stage;
  size?: 16 | 24;
  className?: string;
}

/**
 * Fidelity Scale glyphs (BRAND_STRATEGY §4.1):
 * F0 ○ hollow circle · F1 ⊕ crosshair · F2 □ blue-edged square · F3 ■ value node.
 * Decorative — the adjacent StageLabel text carries the meaning.
 */
export function StageGlyph({ stage, size = 16, className }: StageGlyphProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className={cn("shrink-0", className)}
    >
      {stage === "F0" && <circle cx="8" cy="8" r="5.25" stroke="var(--fg)" strokeWidth="1.5" />}
      {stage === "F1" && (
        <>
          <circle cx="8" cy="8" r="5.25" stroke="var(--fg)" strokeWidth="1.5" />
          <path d="M8 1v14M1 8h14" stroke="var(--accent-signal)" strokeWidth="1" />
        </>
      )}
      {stage === "F2" && (
        <rect
          x="2.75"
          y="2.75"
          width="10.5"
          height="10.5"
          stroke="var(--accent-signal)"
          strokeWidth="1.5"
        />
      )}
      {stage === "F3" && <rect x="2" y="2" width="12" height="12" fill="var(--accent-value)" />}
    </svg>
  );
}

interface StageLabelProps {
  stage: Stage;
  className?: string;
}

/** Glyph + mono label, e.g. "F2 · Build". */
export function StageLabel({ stage, className }: StageLabelProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-mono text-label text-fg-subtle uppercase",
        className,
      )}
    >
      <StageGlyph stage={stage} />
      <span>
        {stage} · {stageNames[stage]}
      </span>
    </span>
  );
}
