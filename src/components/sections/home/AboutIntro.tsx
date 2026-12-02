import { Section } from "@/components/layout/Section";
import { ButtonLink } from "@/components/ui/Button";
import { DraftMarker } from "@/components/ui/DraftMarker";
import { Label, Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { aboutCopy } from "@/content/about";
import { buildAboutModel, strengthsFromEvidence } from "@/lib/content/about";

const copy = aboutCopy.home;

/**
 * Homepage introduction (Phase 14): the philosophy as a statement, then a
 * short introduction: the owner's own bio when verified, otherwise a
 * factual line built from the published work.
 */
export function AboutIntro({ index }: { index: string }) {
  const about = buildAboutModel();
  const { projectCount } = strengthsFromEvidence();
  if (!about.philosophy) return null;

  const intro = about.shortBio ? (
    about.shortBio.isDraft ? (
      <DraftMarker label="Draft bio">{about.shortBio.value}</DraftMarker>
    ) : (
      about.shortBio.value
    )
  ) : (
    copy.fallbackIntro(about.identity, projectCount)
  );

  return (
    <Section aria-labelledby="home-about-title" className="border-t border-border">
      <div className="grid grid-cols-4 gap-x-4 gap-y-8 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full flex items-center gap-3 self-start md:col-span-3 md:pt-4">
          <Label tone="default">{index}</Label>
          <span aria-hidden="true" className="h-px w-6 bg-border-strong" />
          <Label>{copy.eyebrow}</Label>
        </div>
        <div className="col-span-full flex flex-col gap-8 md:col-span-8 md:col-start-5">
          <h2 id="home-about-title" className="font-display text-display-m text-fg">
            {about.philosophy}
          </h2>
          <Text size="body-l" tone="muted" className="max-w-measure">
            {intro}
          </Text>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <ButtonLink href={routes.about} variant="secondary">
              {copy.more}
            </ButtonLink>
            <ButtonLink href={routes.work} variant="ghost">
              {copy.work}
            </ButtonLink>
          </div>
        </div>
      </div>
    </Section>
  );
}
