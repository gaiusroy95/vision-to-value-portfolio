"use client";

import { type ReactNode, useEffect } from "react";

/**
 * Module-level flag: false for the initial document, true once the app has
 * hydrated. The server and the hydrating client both see `false`, so markup
 * matches; every later template mount (a client navigation) sees `true`.
 */
let hasHydrated = false;

/**
 * Remounts on every top-level navigation (header and footer persist in the
 * layout). Client navigations settle in with a short opacity + 8px rise — a
 * quiet cue that the content changed. The initial load is NOT animated, so the
 * first paint (and LCP) is never delayed. Disabled under reduced motion.
 */
export default function Template({ children }: { children: ReactNode }) {
  const animate = hasHydrated;

  useEffect(() => {
    hasHydrated = true;
  }, []);

  return <div className={animate ? "motion-safe:animate-page-enter" : undefined}>{children}</div>;
}
