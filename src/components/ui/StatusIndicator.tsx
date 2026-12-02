import { cn } from "@/lib/utils/cn";
import { type LabStatusLabel } from "@/types/content";

const tones = {
  live: { mark: "bg-status-live", text: "text-status-live", border: "border-status-live/40" },
  info: { mark: "bg-status-info", text: "text-status-info", border: "border-status-info/40" },
  warning: {
    mark: "bg-status-warning",
    text: "text-status-warning",
    border: "border-status-warning/40",
  },
  danger: {
    mark: "bg-status-danger",
    text: "text-status-danger",
    border: "border-status-danger/40",
  },
  neutral: {
    mark: "bg-status-neutral",
    text: "text-status-neutral",
    border: "border-status-neutral/40",
  },
} as const;

export type StatusTone = keyof typeof tones;

interface StatusIndicatorProps {
  tone: StatusTone;
  /** Always required — color is never the only signal (WCAG 1.4.1). */
  label: string;
  /** `inline` — square + text. `badge` — bordered mono badge. */
  variant?: "inline" | "badge";
  /** Hollow square — for "planned / not yet" states. */
  hollow?: boolean;
  className?: string;
}

/**
 * Status: square marks (never circles — the square is the brand shape), never animated.
 * For live-updating values, wrap the region in role="status" at the call site.
 */
export function StatusIndicator({
  tone,
  label,
  variant = "inline",
  hollow = false,
  className,
}: StatusIndicatorProps) {
  const t = tones[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-mono text-label uppercase",
        variant === "badge" ? cn("border px-2 py-1", t.border, t.text) : "text-fg-muted",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0", hollow ? cn("border border-current", t.text) : t.mark)}
      />
      {label}
    </span>
  );
}

const labTones: Record<LabStatusLabel, StatusTone> = {
  "LIVE AI": "live",
  LIVE: "live",
  SIMULATION: "info",
  "SAMPLE DATA": "neutral",
};

/** Honest Lab status label (CLAUDE.md rule 9). */
export function LabStatus({ status, className }: { status: LabStatusLabel; className?: string }) {
  return (
    <StatusIndicator tone={labTones[status]} label={status} variant="badge" className={className} />
  );
}
