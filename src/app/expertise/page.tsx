import { Section } from "@/components/layout/Section";
import { ObjectiveIndex } from "@/components/sections/expertise/ObjectiveIndex";
import {
  OBJECTIVE_LAYOUTS,
  ObjectiveSection,
} from "@/components/sections/expertise/ObjectiveSection";
import { TechExpertise } from "@/components/sections/expertise/TechExpertise";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Label } from "@/components/ui/Typography";
import { expertiseCopy, objectives } from "@/content/expertise";
import { routes } from "@/config/navigation";
import { createPageMetadata } from "@/lib/metadata";

const copy = expertiseCopy.page;

export const metadata = createPageMetadata({
  title: "Expertise",
  description: copy.lede,
  path: routes.expertise,
});

/**
 * /expertise — six business objectives in rotating editorial layouts, then
 * the technical disciplines behind them. All content: src/content/expertise.ts.
 */
export default function ExpertisePage() {
  return (
    <>
      <Section aria-labelledby="page-title" spacing="none" className="pt-16 pb-section-s md:pt-24">
        <SectionHeading
          as="h1"
          id="page-title"
          size="display-l"
          index={copy.index}
          eyebrow={copy.eyebrow}
          title={copy.title}
          lede={copy.lede}
        />
        <nav
          aria-labelledby="expertise-contents"
          className="mt-14 grid grid-cols-4 gap-x-4 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6"
        >
          <div className="col-span-full md:col-span-9 md:col-start-4">
            <Label as="p" id="expertise-contents" className="mb-4">
              {copy.contents}
            </Label>
            <ObjectiveIndex objectives={objectives} variant="contents" />
          </div>
        </nav>
      </Section>

      {objectives.map((objective, i) => (
        <ObjectiveSection
          key={objective.id}
          objective={objective}
          layout={OBJECTIVE_LAYOUTS[i % OBJECTIVE_LAYOUTS.length]!}
        />
      ))}

      <TechExpertise />
    </>
  );
}
