import Link from "next/link";

import { objectiveIndex } from "@/content/expertise";
import { objectiveHref } from "@/lib/content/expertise";
import { cn } from "@/lib/utils/cn";
import { type BusinessObjective } from "@/types/content";

interface ObjectiveIndexProps {
  objectives: readonly BusinessObjective[];
  /**
   * `feature` — large editorial rows (homepage).
   * `contents` — compact two-column table of contents (/expertise).
   */
  variant?: "feature" | "contents";
  className?: string;
}

/**
 * Editorial index of business objectives (not cards). Each row links to the
 * objective's detailed section on /expertise. Hover/focus brightens the title
 * and advances the arrow.
 */
export function ObjectiveIndex({
  objectives,
  variant = "feature",
  className,
}: ObjectiveIndexProps) {
  const feature = variant === "feature";
  return (
    <ol
      role="list"
      className={cn(
        "border-b border-border",
        !feature && "md:grid md:grid-cols-2 md:gap-x-6 md:border-b-0",
        className,
      )}
    >
      {objectives.map((objective) => (
        <li key={objective.id} className={cn("border-t border-border", !feature && "md:border-b")}>
          <Link
            href={objectiveHref(objective.id)}
            className={cn(
              "group/row grid grid-cols-[auto_1fr_auto] items-baseline gap-x-5",
              feature ? "py-6 md:gap-x-8 md:py-8" : "py-4",
            )}
          >
            <span className="font-mono text-label text-fg-subtle">
              {objectiveIndex(objective.id)}
            </span>
            <span className="flex flex-col gap-2">
              <span
                className={cn(
                  "font-display font-medium transition-feedback",
                  feature
                    ? "text-heading-l text-fg-muted group-is-hover/row:text-fg"
                    : "text-heading-m text-fg",
                )}
              >
                {objective.title}
              </span>
              <span className="text-body-s text-fg-subtle">{objective.scope}</span>
            </span>
            <span
              aria-hidden="true"
              className="text-fg-muted transition-state group-is-hover/row:translate-x-1 group-is-hover/row:text-fg"
            >
              →
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
