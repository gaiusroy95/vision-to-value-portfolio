import Image from "next/image";

import { categoryLabel, workCopy } from "@/content/work";
import { cn } from "@/lib/utils/cn";
import { type Project } from "@/types/content";

export type PreviewAspect = "panorama" | "wide" | "standard" | "tall";

const aspects: Record<PreviewAspect, { className: string; cols: number; rows: number }> = {
  panorama: { className: "aspect-16/7", cols: 64, rows: 28 },
  wide: { className: "aspect-16/10", cols: 48, rows: 30 },
  standard: { className: "aspect-4/3", cols: 40, rows: 30 },
  tall: { className: "aspect-4/5", cols: 28, rows: 35 },
};

/** Deterministic 0–1 noise from a string seed (FNV-1a + xorshift). */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
}

/**
 * Design plate: a typographic, procedural preview used until real screenshots
 * exist. It is clearly a plate, not a fake screenshot: the project name set
 * large, its categories, and a grid pattern unique to the slug (the F2 "build"
 * stage of the brand). Completed work carries the lime Value Node.
 */
function ProjectPlate({ project, aspect }: { project: Project; aspect: PreviewAspect }) {
  const { cols, rows } = aspects[aspect];
  const random = seeded(project.slug);
  const cells: { x: number; y: number; tone: "fg" | "signal" }[] = [];
  // A fine grid that thickens toward the upper right: structure resolving out
  // of empty space, kept clear of the name in the lower left.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const bias = Math.max(0, (x / cols) * 1.2 - (y / rows) * 0.35);
      const r = random();
      if (r < bias * 0.22) cells.push({ x, y, tone: r < bias * 0.025 ? "signal" : "fg" });
    }
  }
  const completed = project.status === "completed";

  return (
    <div className="relative size-full overflow-hidden bg-surface-1">
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${cols} ${rows}`}
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        {cells.map(({ x, y, tone }) => (
          <rect
            key={`${x}-${y}`}
            x={x + 0.35}
            y={y + 0.35}
            width={0.3}
            height={0.3}
            fill={tone === "signal" ? "var(--accent-signal)" : "var(--fg-subtle)"}
            opacity={tone === "signal" ? 0.85 : 0.4}
          />
        ))}
        {completed && (
          <rect x={cols - 3} y={rows - 3} width={1.2} height={1.2} fill="var(--accent-value)" />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-8">
        <p className="font-mono text-label text-fg-subtle uppercase">
          {project.categories.map(categoryLabel).join(" · ")}
        </p>
        <div className="flex items-end justify-between gap-4">
          {/* Ghosted: texture, not a second heading (the card heading names the project). */}
          <p
            aria-hidden="true"
            className={cn(
              "font-display leading-none font-medium text-border-strong",
              aspect === "panorama" ? "text-display-xl" : "text-display-m",
            )}
          >
            {project.name}
          </p>
          {(aspect === "panorama" || aspect === "wide") && (
            <p className="hidden shrink-0 font-mono text-label whitespace-nowrap text-fg-subtle uppercase md:block">
              {workCopy.page.previewNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** Cover screenshot when one exists, otherwise the design plate. */
export function ProjectPreview({
  project,
  aspect = "wide",
  priority = false,
  className,
}: {
  project: Project;
  aspect?: PreviewAspect;
  priority?: boolean;
  className?: string;
}) {
  const cover = project.media.cover;
  return (
    <div
      className={cn(
        "relative overflow-hidden border border-border",
        aspects[aspect].className,
        className,
      )}
    >
      {cover && cover.kind === "image" ? (
        <Image
          src={cover.src}
          alt={cover.alt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 66vw, 100vw"
          className="object-cover"
        />
      ) : (
        <ProjectPlate project={project} aspect={aspect} />
      )}
    </div>
  );
}
