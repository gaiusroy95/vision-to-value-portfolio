import { cn } from "@/lib/utils/cn";

/**
 * V/V. monogram (DESIGN_SYSTEM §7.4, ADR 0003).
 *
 *  - Vision — a light outline V in muted ivory: the idea, still loose.
 *  - Value  — a heavy solid V. The vision's right stroke merges into the
 *             value's left leg and becomes the "/": the moment of resolution.
 *  - The Value Node — a lime square sitting on the baseline like a full stop:
 *             the work is finished and delivering value.
 *
 * Reads as "V/V." and stays legible from 16px (favicon). Decorative by default;
 * pass `title` when the mark is the only label.
 */
export const BRAND_MARK_PATHS = {
  vision: "M1.5 6 H3.9 L10 21.4 L16.1 6 H18.5 L10 27.5 Z",
  value: "M16 6 H21.5 L24.5 14 L27.5 6 H33 L24.5 27.5 Z",
  node: { x: 28, y: 23.5, size: 4 },
} as const;

interface BrandMarkProps {
  className?: string;
  /** Accessible name. Omit when adjacent text already names the brand. */
  title?: string;
  /** `color` (default) uses brand tokens; `mono` uses currentColor only (print, forced colors). */
  tone?: "color" | "mono";
}

export function BrandMark({ className, title, tone = "color" }: BrandMarkProps) {
  const mono = tone === "mono";
  const { vision, value, node } = BRAND_MARK_PATHS;
  return (
    <svg
      viewBox="0.5 5 34 23.5"
      fill="none"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={cn("brand-mark h-auto shrink-0", className)}
    >
      <path d={vision} fill={mono ? "currentColor" : "var(--fg-muted)"} opacity={mono ? 0.5 : 1} />
      <path d={value} fill="currentColor" />
      <rect
        x={node.x}
        y={node.y}
        width={node.size}
        height={node.size}
        fill={mono ? "currentColor" : "var(--accent-value)"}
      />
    </svg>
  );
}
