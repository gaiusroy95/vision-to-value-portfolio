import { type ReactNode } from "react";

interface DraftMarkerProps {
  children: ReactNode;
  /** What's missing — shown to developers only. */
  label?: string;
}

/**
 * Wraps content backed by a draft field (DESIGN_SYSTEM §7.5).
 * Never renders in production: draft content must not ship.
 */
export function DraftMarker({ children, label = "Draft" }: DraftMarkerProps) {
  if (process.env.NODE_ENV === "production") return null;

  return (
    <span className="relative inline-block border border-dashed border-status-warning px-1">
      <span className="absolute -top-2.5 left-1 bg-status-warning px-1 font-mono text-label text-obsidian-950 uppercase">
        {label}
      </span>
      {children}
    </span>
  );
}
