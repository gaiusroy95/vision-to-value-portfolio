import { Container } from "@/components/layout/Container";
import { LabStatus } from "@/components/ui/StatusIndicator";
import { TextLink } from "@/components/ui/TextLink";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { type LabStatusLabel } from "@/types/content";

/**
 * Portfolio-branded heading for a Lab page (ADR 0009): Lab number, honest
 * status label, h1, one-line description and a link to the case study. The
 * product frame that follows may carry its own identity; this never does.
 */
export function LabIntro({
  index,
  status,
  name,
  description,
  caseStudy,
}: {
  index: string;
  status: LabStatusLabel;
  name: string;
  description: string;
  caseStudy: string;
}) {
  return (
    <Container>
      <div className="mb-10 grid grid-cols-4 gap-x-4 gap-y-6 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full flex flex-col gap-5 md:col-span-7">
          <div className="flex flex-wrap items-center gap-3">
            <Label tone="default">Lab · {index}</Label>
            <LabStatus status={status} />
          </div>
          <Heading as="h1" size="display-l">
            {name}
          </Heading>
        </div>
        <div className="col-span-full flex flex-col gap-4 md:col-span-4 md:col-start-9 md:self-end">
          <Text tone="muted">{description}</Text>
          <TextLink
            href={`${routes.work}/${caseStudy}`}
            variant="quiet"
            className="self-start text-body-s"
          >
            Read how it was built
          </TextLink>
        </div>
      </div>
    </Container>
  );
}
