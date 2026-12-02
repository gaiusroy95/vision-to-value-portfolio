import { Section } from "@/components/layout/Section";
import { ProjectCard } from "@/components/sections/work/WorkGallery";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { workCopy } from "@/content/work";
import { routes } from "@/config/navigation";
import { getGalleryProjects } from "@/lib/content/projects";

const copy = workCopy.home;

/** Up to three gallery projects for the homepage, or none (the section is then omitted). */
export const getSelectedWork = () => getGalleryProjects().slice(0, 3);

/**
 * Homepage selected work: one large project, then two in an offset pair.
 * Only completed, verified work appears (drafts in development, marked).
 */
export function SelectedWork({ index }: { index: string }) {
  const projects = getSelectedWork();
  if (projects.length === 0) return null;
  const [lead, ...rest] = projects;

  return (
    <Section aria-labelledby="home-work-title" className="border-t border-border">
      <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <SectionHeading
          id="home-work-title"
          layout="stack"
          index={index}
          eyebrow={copy.eyebrow}
          title={copy.title}
          lede={copy.lede}
          reveal
        />
        <ButtonLink href={routes.work} variant="ghost" className="self-start md:self-end">
          {copy.all}
        </ButtonLink>
      </div>

      <div className="mt-16 flex flex-col gap-24">
        {lead && (
          <ProjectCard
            project={lead}
            position={0}
            size="feature"
            aspect="panorama"
            headingLevel="h3"
          />
        )}
        {rest.length > 0 && (
          <div className="grid grid-cols-4 gap-y-24 sm:grid-cols-8 md:grid-cols-12 md:gap-x-6">
            {rest.map((project, i) => (
              <div
                key={project.slug}
                className={
                  i === 0
                    ? "col-span-full md:col-span-7"
                    : "col-span-full md:col-span-4 md:col-start-9 md:mt-32"
                }
              >
                <ProjectCard
                  project={project}
                  position={i + 1}
                  size={i === 0 ? "large" : "small"}
                  aspect={i === 0 ? "standard" : "tall"}
                  headingLevel="h3"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}
