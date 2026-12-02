/**
 * Motion tokens for JavaScript-driven animation (DESIGN_SYSTEM §6).
 * Mirrors the CSS custom properties in src/styles/tokens.css — keep in sync.
 * Prefer CSS (utilities `transition-feedback`, `transition-state`, `reveal`,
 * `animate-*`) and reach for these only when CSS cannot express the motion.
 */
export const duration = {
  instant: 100,
  quick: 180,
  base: 320,
  slow: 560,
  resolve: 900,
} as const;

export const easing = {
  resolve: "cubic-bezier(0.2, 0, 0, 1)",
  out: "cubic-bezier(0.16, 1, 0.3, 1)",
  inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
} as const;

export type DurationToken = keyof typeof duration;
export type EasingToken = keyof typeof easing;

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Non-reactive check, for event handlers. Returns true on the server (safe default). */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}
