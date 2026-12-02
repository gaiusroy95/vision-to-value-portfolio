import { Label } from "@/components/ui/Typography";
import { Vector } from "@/components/ui/Vector";
import { cn } from "@/lib/utils/cn";

interface DividerProps {
  /**
   * `hairline` — default separation.
   * `strong`   — between major groups.
   * `label`    — hairline with a mono label (e.g. a stage or index).
   * `vector`   — the signature Vector, static. Use once or twice per page at most.
   */
  variant?: "hairline" | "strong" | "label" | "vector";
  label?: string;
  className?: string;
}

export function Divider({ variant = "hairline", label, className }: DividerProps) {
  if (variant === "vector") {
    return (
      <div role="separator" className={cn("max-w-figure", className)}>
        <Vector />
      </div>
    );
  }

  if (variant === "label" && label) {
    return (
      <div role="separator" aria-label={label} className={cn("flex items-center gap-4", className)}>
        <Label aria-hidden="true">{label}</Label>
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </div>
    );
  }

  return (
    <hr
      className={cn(
        "border-0",
        variant === "strong" ? "h-0.5 bg-border-strong" : "h-px bg-border",
        className,
      )}
    />
  );
}
