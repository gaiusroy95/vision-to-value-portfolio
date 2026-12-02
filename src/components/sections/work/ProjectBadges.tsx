import { StatusIndicator, type StatusTone } from "@/components/ui/StatusIndicator";
import { kindLabels, statusLabels } from "@/content/work";
import { cn } from "@/lib/utils/cn";
import { type Project, type ProjectStatus } from "@/types/content";

const statusTone: Record<ProjectStatus, StatusTone> = {
  completed: "live",
  "in-progress": "info",
  planned: "neutral",
};

/**
 * Kind + status, always together, so a personal demonstration is never
 * mistaken for client work and unfinished work never reads as finished.
 */
export function ProjectBadges({ project, className }: { project: Project; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <StatusIndicator tone="neutral" label={kindLabels[project.kind]} variant="badge" hollow />
      <StatusIndicator
        tone={statusTone[project.status]}
        label={statusLabels[project.status]}
        variant="badge"
        hollow={project.status === "planned"}
      />
    </div>
  );
}
