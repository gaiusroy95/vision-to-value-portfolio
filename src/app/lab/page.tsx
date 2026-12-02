import Link from "next/link";

import { Container } from "@/components/layout/Container";
import { LabStatus } from "@/components/ui/StatusIndicator";
import { TextLink } from "@/components/ui/TextLink";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { getPublishedExperiments, labCopy } from "@/content/lab";
import { createPageMetadata } from "@/lib/metadata";
import { type LabExperimentMeta } from "@/types/content";

export const metadata = createPageMetadata({
  title: "Lab · Working exhibits",
  description:
    "Nine working pieces of software: product demonstrations with case studies, and focused engineering experiments that explain how they work and where they stop.",
  path: routes.lab,
});

/**
 * /lab: an exhibition, not a grid (ADR 0010). One numbered sequence of wall
 * labels in two rooms, products and experiments, from src/content/lab.ts.
 */
export default function LabPage() {
  const exhibits = getPublishedExperiments();
  const groups = (["product", "experiment"] as const).map((group) => ({
    group,
    ...labCopy.groups[group],
    items: exhibits.filter((e) => e.group === group),
  }));

  return (
    <div className="pt-12 pb-section-s md:pt-20">
      <Container>
        <header className="grid grid-cols-4 gap-x-4 gap-y-8 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
          <div className="col-span-full flex flex-col gap-6 md:col-span-8">
            <Label tone="default">
              {labCopy.eyebrow} · {String(exhibits.length).padStart(2, "0")} exhibits
            </Label>
            <Heading as="h1" size="display-xl">
              {labCopy.title}
            </Heading>
          </div>
          <div className="col-span-full flex flex-col gap-5 md:col-span-4 md:col-start-9 md:self-end">
            <Text tone="muted">{labCopy.lede}</Text>
            <Text size="body-s" tone="subtle">
              {labCopy.statusKey}
            </Text>
          </div>
        </header>

        {groups.map(({ group, title, lede, items }) => (
          <section key={group} aria-labelledby={`lab-${group}`} className="mt-section-s">
            <div className="flex flex-col gap-3 border-t border-border pt-8 md:flex-row md:items-baseline md:justify-between md:gap-12">
              <Heading as="h2" id={`lab-${group}`} size="display-m">
                {title}
              </Heading>
              <Text tone="muted" className="md:max-w-caption">
                {lede}
              </Text>
            </div>
            <ol role="list" className="mt-6">
              {items.map((exhibit) => (
                <Exhibit key={exhibit.slug} exhibit={exhibit} />
              ))}
            </ol>
          </section>
        ))}
      </Container>
    </div>
  );
}

function Exhibit({ exhibit }: { exhibit: LabExperimentMeta }) {
  const href = `${routes.lab}/${exhibit.slug}`;
  return (
    <li className="group/exhibit grid grid-cols-4 gap-x-4 gap-y-4 border-b border-border py-10 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
      <span
        aria-hidden="true"
        className="col-span-1 font-display text-display-m text-border-control transition-feedback group-is-hover/exhibit:text-fg-subtle md:col-span-2"
      >
        {exhibit.index}
      </span>
      <div className="col-span-3 flex flex-col gap-4 sm:col-span-7 md:col-span-6">
        <h3 className="font-display text-display-m text-fg">
          <Link
            href={href}
            className="underline decoration-transparent decoration-1 underline-offset-8 transition-feedback is-hover:decoration-fg"
          >
            <span className="sr-only">Exhibit {exhibit.index}: </span>
            {exhibit.name}
          </Link>
        </h3>
        <Text size="body-l" tone="muted">
          {exhibit.summary}
        </Text>
      </div>
      <div className="col-span-full flex flex-col gap-5 sm:col-span-7 sm:col-start-2 md:col-span-4 md:col-start-9">
        <dl className="flex flex-col gap-3 text-body-s">
          <div className="flex flex-col gap-1">
            <Label as="dt">{labCopy.labels.demonstrates}</Label>
            <dd className="text-fg">{exhibit.proves}</dd>
          </div>
          {exhibit.medium && (
            <div className="flex flex-col gap-1">
              <Label as="dt">{labCopy.labels.medium}</Label>
              <dd className="text-fg-muted">{exhibit.medium}</dd>
            </div>
          )}
          <div className="flex flex-col items-start gap-1">
            <Label as="dt">Status</Label>
            <dd>
              <LabStatus status={exhibit.statusLabel} />
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <TextLink href={href} aria-label={`${labCopy.labels.open}: ${exhibit.name}`}>
            {labCopy.labels.open} →
          </TextLink>
          {exhibit.caseStudy && (
            <TextLink
              href={`${routes.work}/${exhibit.caseStudy}`}
              variant="quiet"
              aria-label={`${labCopy.labels.caseStudy}: ${exhibit.name}`}
            >
              {labCopy.labels.caseStudy}
            </TextLink>
          )}
        </div>
      </div>
    </li>
  );
}
