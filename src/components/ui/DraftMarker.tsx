import { type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

interface DraftMarkerProps {
  children: ReactNode;
  /** What's missing — shown to developers only. */
  label?: string;
  /** Render as a block (`div`) when wrapping block content such as lists. */
  block?: boolean;
}

/**
 * Wraps content backed by a draft field (DESIGN_SYSTEM §7.5).
 * Never renders in production: draft content must not ship.
 */
export function DraftMarker({ children, label = "Draft", block = false }: DraftMarkerProps) {
  if (process.env.NODE_ENV === "production") return null;

  const Element = block ? "div" : "span";
  return (
    <Element
      className={cn(
        "relative border border-dashed border-status-warning",
        block ? "block px-2 pt-4 pb-2" : "inline-block px-1",
      )}
    >
      <span className="absolute -top-2.5 left-1 bg-status-warning px-1 font-mono text-label text-obsidian-950 uppercase">
        {label}
      </span>
      {children}
    </Element>
  );
}
