import { Section } from "@/components/layout/Section";
import { CategoryFilter } from "@/components/sections/work/CategoryFilter";
import { InDevelopment } from "@/components/sections/work/InDevelopment";
import { WorkGallery } from "@/components/sections/work/WorkGallery";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Text } from "@/components/ui/Typography";
import { categories, workCopy } from "@/content/work";
import { getGalleryProjects, getInDevelopmentProjects } from "@/lib/content/projects";
import { type ProjectCategory } from "@/types/content";

const copy = workCopy.page;

/** /work and /work/category/<id>: heading, filter, gallery, in-development list. */
export function WorkIndex({ category }: { category?: ProjectCategory }) {
  const projects = getGalleryProjects(category);
  const label = category && categories.find((c) => c.id === category);

  return (
    <Section aria-labelledby="page-title" spacing="none" className="pt-16 pb-section md:pt-24">
      <SectionHeading
        as="h1"
        id="page-title"
        size="display-l"
        index={copy.index}
        eyebrow={label ? `${copy.eyebrow} · ${label.label}` : copy.eyebrow}
        title={copy.title}
        lede={label ? label.description : copy.lede}
      />
      <div className="mt-12 grid grid-cols-4 gap-x-4 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full md:col-span-9 md:col-start-4">
          <CategoryFilter active={category} />
        </div>
      </div>

      <div className="mt-20 md:mt-24">
        {projects.length > 0 ? (
          <WorkGallery projects={projects} />
        ) : (
          <div className="grid grid-cols-4 gap-x-4 sm:grid-cols-8 md:grid-cols-12 md:gap-x-6">
            <Text
              tone="muted"
              size="body-l"
              className="col-span-full max-w-measure md:col-span-8 md:col-start-4"
            >
              {category ? copy.emptyCategory : copy.empty}
            </Text>
          </div>
        )}
      </div>

      {!category && <InDevelopment projects={getInDevelopmentProjects()} />}
    </Section>
  );
}
