import { type ReactNode } from "react";

/**
 * Remounts on every top-level navigation (header and footer persist in the
 * layout). The page settles in with a short opacity + 8px rise — a quiet cue
 * that the content changed. Disabled under reduced motion.
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="motion-safe:animate-page-enter">{children}</div>;
}
