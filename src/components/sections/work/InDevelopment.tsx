import Link from "next/link";

import { ProjectBadges } from "@/components/sections/work/ProjectBadges";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Label, Text } from "@/components/ui/Typography";
import { categoryLabel, workCopy } from "@/content/work";
import { routes } from "@/config/navigation";
import { isRoutable } from "@/lib/content/projects";
import { type Project } from "@/types/content";

/**
 * Unfinished work, listed separately from the gallery as compact rows — no
 * large previews, no results — so it can never read as completed.
 */
export function InDevelopment({ projects }: { projects: readonly Project[] }) {
  if (projects.length === 0) return null;
  return (
    <section
      aria-labelledby="in-development-title"
      className="mt-section-s border-t border-border pt-16"
    >
      <SectionHeading
        id="in-development-title"
        eyebrow={workCopy.page.inDevelopment}
        title={workCopy.page.inDevelopmentTitle}
        lede={workCopy.page.inDevelopmentLede}
        size="heading-l"
      />
      <ol role="list" className="mt-12 border-b border-border">
        {projects.map((project) => (
          <li
            key={project.slug}
            className="grid grid-cols-4 gap-x-4 gap-y-3 border-t border-border py-6 sm:grid-cols-8 md:grid-cols-12 md:gap-x-6"
          >
            <div className="col-span-full flex flex-col gap-2 md:col-span-3">
              <Label>{project.categories.map(categoryLabel).join(" · ")}</Label>
              <h3 className="font-display text-heading-m font-medium text-fg">
                {isRoutable(project) ? (
                  <Link
                    href={`${routes.work}/${project.slug}`}
                    className="underline decoration-border-strong underline-offset-4 transition-feedback is-hover:decoration-fg"
                  >
                    {project.name}
                  </Link>
                ) : (
                  project.name
                )}
              </h3>
            </div>
            <Text tone="muted" className="col-span-full sm:col-span-5 md:col-span-5 md:col-start-5">
              {project.tagline}
            </Text>
            <ProjectBadges
              project={project}
              className="col-span-full sm:col-span-3 md:col-span-3 md:justify-end"
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
