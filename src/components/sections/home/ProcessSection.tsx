import { Section } from "@/components/layout/Section";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { routes } from "@/config/navigation";
import { processCopy } from "@/content/process";
import { StageExplorer } from "@/features/process/StageExplorer";

const copy = processCopy.home;

/**
 * Homepage methodology (ADR 0012): the five stages with the "Resolution"
 * visualisation. Compact: summary and deliverables; details live on /approach.
 */
export function ProcessSection({ index }: { index: string }) {
  return (
    <Section aria-labelledby="home-process-title" className="border-t border-border">
      <div className="flex flex-col gap-12">
        <SectionHeading
          id="home-process-title"
          index={index}
          eyebrow={copy.eyebrow}
          title={copy.title}
          lede={copy.lede}
          reveal
        />
        <StageExplorer variant="compact" />
        <ButtonLink href={routes.approach} variant="ghost" className="self-start">
          {copy.cta}
        </ButtonLink>
      </div>
    </Section>
  );
}
