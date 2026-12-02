import { Container } from "@/components/layout/Container";
import { LabStatus } from "@/components/ui/StatusIndicator";
import { TextLink } from "@/components/ui/TextLink";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { getExperiment } from "@/content/lab";

/**
 * Portfolio-branded heading for a Lab page (ADR 0009/0010): exhibit number,
 * honest status label, h1, one-line description, and a link to the case
 * study or to the experiment's notes. Number, name and status come from
 * src/content/lab.ts. The product frame that follows may carry its own
 * identity; this never does.
 */
export function LabIntro({ slug, description }: { slug: string; description: string }) {
  const exhibit = getExperiment(slug);
  if (!exhibit) throw new Error(`Unknown Lab exhibit: ${slug}`);
  return (
    <Container>
      <div className="mb-10 grid grid-cols-4 gap-x-4 gap-y-6 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full flex flex-col gap-5 md:col-span-7">
          <div className="flex flex-wrap items-center gap-3">
            <TextLink href={routes.lab} variant="quiet" className="font-mono text-label uppercase">
              Lab
            </TextLink>
            <Label tone="default">· {exhibit.index}</Label>
            <LabStatus status={exhibit.statusLabel} />
          </div>
          <Heading as="h1" size="display-l">
            {exhibit.name}
          </Heading>
        </div>
        <div className="col-span-full flex flex-col gap-4 md:col-span-4 md:col-start-9 md:self-end">
          <Text tone="muted">{description}</Text>
          {exhibit.caseStudy ? (
            <TextLink
              href={`${routes.work}/${exhibit.caseStudy}`}
              variant="quiet"
              className="self-start text-body-s"
            >
              Read how it was built
            </TextLink>
          ) : (
            <TextLink href="#notes" variant="quiet" className="self-start text-body-s">
              How it works and its limits
            </TextLink>
          )}
        </div>
      </div>
    </Container>
  );
}
