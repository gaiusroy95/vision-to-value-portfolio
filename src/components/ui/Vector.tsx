import { cn } from "@/lib/utils/cn";

interface VectorProps {
  /**
   * `static` — section divider, no motion.
   * `draw`   — Vector Resolve: draws once on load (hero only; max one per page).
   */
  motion?: "static" | "draw";
  className?: string;
}

/**
 * The Vector — the signature line (BRAND_STRATEGY §4.2).
 * A loose, hand-drawn origin (vision) resolves into orthogonal segments
 * (structure, build) and terminates in the Value Node.
 * Purely decorative: aria-hidden.
 */
export function Vector({ motion = "static", className }: VectorProps) {
  const draw = motion === "draw";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 480 48"
      preserveAspectRatio="xMinYMid meet"
      fill="none"
      className={cn("block h-auto w-full overflow-visible", className)}
    >
      {/* Loose origin: the idea. */}
      <path
        d="M2 30 C 12 12, 24 42, 38 26 S 60 8, 74 22 S 94 36, 110 24"
        stroke="var(--fg-muted)"
        strokeWidth="1.5"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={draw ? 1 : undefined}
        className={draw ? "motion-safe:animate-vector-draw" : undefined}
      />
      {/* Resolved path: structure → build. */}
      <path
        d="M110 24 H 168 V 12 H 312 V 24 H 462"
        stroke="var(--fg)"
        strokeWidth="1.5"
        strokeLinejoin="miter"
        pathLength={1}
        strokeDasharray={draw ? 1 : undefined}
        className={draw ? "motion-safe:animate-vector-resolve" : undefined}
      />
      {/* Value Node. */}
      <rect
        x="462"
        y="18"
        width="12"
        height="12"
        fill="var(--accent-value)"
        style={draw ? { transformBox: "fill-box", transformOrigin: "center" } : undefined}
        className={draw ? "motion-safe:animate-node-arrive" : undefined}
      />
    </svg>
  );
}
