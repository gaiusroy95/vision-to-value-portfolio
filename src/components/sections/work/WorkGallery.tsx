import Link from "next/link";

import { ProjectBadges } from "@/components/sections/work/ProjectBadges";
import { type PreviewAspect, ProjectPreview } from "@/components/sections/work/ProjectPreview";
import { DraftMarker } from "@/components/ui/DraftMarker";
import { Label, Text } from "@/components/ui/Typography";
import { categoryLabel, workCopy } from "@/content/work";
import { routes } from "@/config/navigation";
import { isDraft } from "@/lib/content/projects";
import { cn } from "@/lib/utils/cn";
import { type Project } from "@/types/content";

const copy = workCopy.page;
const index = (i: number) => String(i + 1).padStart(2, "0");

type CardSize = "feature" | "large" | "small";

/**
 * One project in the gallery. The whole card is clickable through a
 * "stretched" heading link, so there is exactly one link per project for
 * keyboard and screen-reader users.
 */
export function ProjectCard({
  project,
  position,
  size,
  aspect,
  headingLevel = "h2",
  priority = false,
}: {
  project: Project;
  position: number;
  size: CardSize;
  aspect: PreviewAspect;
  headingLevel?: "h2" | "h3";
  priority?: boolean;
}) {
  const Heading = headingLevel;
  const card = (
    <article className="group/card relative flex flex-col gap-6">
      <ProjectPreview
        project={project}
        aspect={aspect}
        priority={priority}
        className="transition-feedback group-is-hover/card:border-border-strong"
      />
      <div
        className={cn(
          "grid gap-x-6 gap-y-4",
          size === "feature" ? "md:grid-cols-12" : "grid-cols-1",
        )}
      >
        <div className={cn("flex flex-col gap-3", size === "feature" && "md:col-span-7")}>
          <Label>
            {index(position)} · {project.categories.map(categoryLabel).join(" · ")}
            {project.year ? ` · ${project.year}` : ""}
          </Label>
          <Heading
            className={cn(
              "font-display font-medium text-fg",
              size === "small" ? "text-heading-l" : "text-display-m",
            )}
          >
            <Link
              href={`${routes.work}/${project.slug}`}
              className="underline decoration-transparent decoration-1 underline-offset-8 transition-feedback group-is-hover/card:decoration-current after:absolute after:inset-0"
            >
              {project.name}
            </Link>
          </Heading>
        </div>
        <div
          className={cn(
            "flex flex-col gap-4",
            size === "feature" && "md:col-span-4 md:col-start-9 md:pt-8",
          )}
        >
          <Text tone="muted" size={size === "small" ? "body" : "body-l"}>
            {project.tagline}
          </Text>
          <ProjectBadges project={project} />
          <span
            aria-hidden="true"
            className="font-mono text-label text-fg uppercase transition-state group-is-hover/card:translate-x-1"
          >
            {copy.readCase} →
          </span>
        </div>
      </div>
    </article>
  );
  return isDraft(project) ? (
    <DraftMarker label="Draft · not public" block>
      {card}
    </DraftMarker>
  ) : (
    card
  );
}

/**
 * Editorial gallery — compositions rotate so no two rows look alike:
 *   feature (full width, panorama) → pair (wide 7 cols + tall 4 cols, offset)
 *   → offset single (plate 9 cols, pushed right) → reversed pair → …
 */
export function WorkGallery({
  projects,
  headingLevel = "h2",
}: {
  projects: readonly Project[];
  headingLevel?: "h2" | "h3";
}) {
  const rows: {
    type: "feature" | "pair" | "pair-reversed" | "offset";
    items: Project[];
    start: number;
  }[] = [];
  const pattern = ["pair", "offset", "pair-reversed", "offset"] as const;
  let i = 0;
  if (projects.length > 0) {
    rows.push({ type: "feature", items: [projects[0]!], start: 0 });
    i = 1;
  }
  let p = 0;
  while (i < projects.length) {
    const type = pattern[p % pattern.length]!;
    const take = type === "offset" ? 1 : 2;
    rows.push({ type, items: projects.slice(i, i + take), start: i });
    i += take;
    p++;
  }

  return (
    <ol role="list" className="flex flex-col gap-24 md:gap-32">
      {rows.map((row) => {
        if (row.type === "feature") {
          return (
            <li key={row.items[0]!.slug}>
              <ProjectCard
                project={row.items[0]!}
                position={row.start}
                size="feature"
                aspect="panorama"
                headingLevel={headingLevel}
                priority
              />
            </li>
          );
        }
        if (row.type === "offset") {
          return (
            <li
              key={row.items[0]!.slug}
              className="grid grid-cols-4 sm:grid-cols-8 md:grid-cols-12 md:gap-x-6"
            >
              <div
                className={cn(
                  "col-span-full md:col-span-9",
                  row.start % 2 === 0 ? "md:col-start-4" : "md:col-start-1",
                )}
              >
                <ProjectCard
                  project={row.items[0]!}
                  position={row.start}
                  size="large"
                  aspect="wide"
                  headingLevel={headingLevel}
                />
              </div>
            </li>
          );
        }
        const reversed = row.type === "pair-reversed";
        return (
          <li
            key={row.items[0]!.slug}
            className="grid grid-cols-4 gap-y-24 sm:grid-cols-8 md:grid-cols-12 md:gap-x-6"
          >
            {row.items.map((project, k) => {
              const wideSlot = reversed ? k === 1 : k === 0;
              return (
                <div
                  key={project.slug}
                  className={cn(
                    "col-span-full",
                    wideSlot ? "md:col-span-7" : "md:col-span-4",
                    !wideSlot &&
                      (reversed ? "md:col-start-1 md:row-start-1" : "md:col-start-9 md:mt-32"),
                    wideSlot && reversed && "md:col-start-6 md:mt-32",
                  )}
                >
                  <ProjectCard
                    project={project}
                    position={row.start + k}
                    size={wideSlot ? "large" : "small"}
                    aspect={wideSlot ? "standard" : "tall"}
                    headingLevel={headingLevel}
                  />
                </div>
              );
            })}
          </li>
        );
      })}
    </ol>
  );
}
