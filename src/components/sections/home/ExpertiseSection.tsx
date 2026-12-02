import { Section } from "@/components/layout/Section";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ObjectiveIndex } from "@/components/sections/expertise/ObjectiveIndex";
import { expertiseCopy, objectives } from "@/content/expertise";
import { routes } from "@/config/navigation";

const copy = expertiseCopy.home;

/**
 * Homepage capabilities: a sticky statement on the left, the six business
 * objectives as an editorial index on the right. Every row links to its
 * detailed section on /expertise.
 */
export function ExpertiseSection({ index }: { index: string }) {
  return (
    <Section aria-labelledby="home-expertise-title" className="border-t border-border">
      <div className="grid grid-cols-4 gap-x-4 gap-y-12 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full flex flex-col gap-8 md:sticky md:top-28 md:col-span-4 md:self-start">
          <SectionHeading
            id="home-expertise-title"
            layout="stack"
            index={index}
            eyebrow={copy.eyebrow}
            title={copy.title}
            lede={copy.lede}
            reveal
          />
          <ButtonLink href={routes.expertise} variant="ghost" className="self-start">
            {copy.all}
          </ButtonLink>
        </div>
        <div className="col-span-full md:col-span-7 md:col-start-6">
          <ObjectiveIndex objectives={objectives} />
        </div>
      </div>
    </Section>
  );
}
