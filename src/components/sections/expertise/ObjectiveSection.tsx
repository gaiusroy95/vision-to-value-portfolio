import { type ReactNode } from "react";

import { Section } from "@/components/layout/Section";
import { ButtonLink } from "@/components/ui/Button";
import { LabStatus } from "@/components/ui/StatusIndicator";
import { Tag } from "@/components/ui/Tag";
import { TextLink } from "@/components/ui/TextLink";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { expertiseCopy, objectiveIndex, objectives } from "@/content/expertise";
import { routes } from "@/config/navigation";
import { objectiveContactHref, resolveRelatedWork } from "@/lib/content/expertise";
import { cn } from "@/lib/utils/cn";
import { type BusinessObjective } from "@/types/content";

/**
 * Three editorial compositions, rotated so neighbouring objectives never
 * share a layout (DESIGN_SYSTEM §7.9):
 *  - statement — rail + large promise, then offers/approaches side by side
 *  - split     — sticky summary left, stacked detail right
 *  - ledger    — spec sheet: four columns on the Paper surface
 */
export type ObjectiveLayout = "statement" | "split" | "ledger";

export const OBJECTIVE_LAYOUTS: readonly ObjectiveLayout[] = ["statement", "split", "ledger"];

const labels = expertiseCopy.labels;

/* ── Shared blocks ───────────────────────────────────────────────────── */

function BlockHeading({ children }: { children: ReactNode }) {
  return <h3 className="mb-5 font-mono text-label text-fg-subtle uppercase">{children}</h3>;
}

/** List with square markers — the brand shape, never bullets. */
function SquareList({ items, large = false }: { items: readonly string[]; large?: boolean }) {
  return (
    <ul role="list" className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item} className={cn("flex gap-3", large ? "text-body-l" : "text-body")}>
          <span aria-hidden="true" className="mt-[0.7em] size-1.5 shrink-0 bg-fg-subtle" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Approaches({
  objective,
  compact = false,
}: {
  objective: BusinessObjective;
  compact?: boolean;
}) {
  return (
    <dl className={cn("flex flex-col", compact ? "gap-4" : "gap-6")}>
      {objective.approaches.map((approach) => (
        <div key={approach.title} className="flex flex-col gap-1">
          <dt
            className={cn(
              "font-display font-medium text-fg",
              compact ? "text-body" : "text-heading-m",
            )}
          >
            {approach.title}
          </dt>
          <dd className="text-body-s text-fg-muted">{approach.detail}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Numbered deliverables: D1, D2… */
function Deliverables({
  objective,
  layout,
}: {
  objective: BusinessObjective;
  layout: "row" | "column" | "tags";
}) {
  if (layout === "tags") {
    return (
      <ul role="list" className="flex flex-wrap gap-2">
        {objective.deliverables.map((item) => (
          <li key={item}>
            <Tag>{item}</Tag>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ol
      role="list"
      className={cn(
        "grid gap-x-6 gap-y-4",
        layout === "row" ? "sm:grid-cols-2 md:grid-cols-4" : "grid-cols-1",
      )}
    >
      {objective.deliverables.map((item, i) => (
        <li key={item} className="flex flex-col gap-1 border-t border-border pt-3">
          <span className="font-mono text-label text-fg-subtle">D{i + 1}</span>
          <span className="text-body-s text-fg">{item}</span>
        </li>
      ))}
    </ol>
  );
}

/** Evidence + action. Only verified projects / published Lab items appear. */
function RelatedAndAction({ objective }: { objective: BusinessObjective }) {
  const related = resolveRelatedWork(objective);
  const hasWork = related.projects.length > 0 || related.lab.length > 0;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <BlockHeading>{labels.related}</BlockHeading>
        {hasWork ? (
          // One row per piece of work: a project and its Lab demo share a row
          // instead of appearing twice under the same name.
          <ul role="list" className="flex flex-col border-t border-border">
            {related.projects.map((project) => {
              const demo = related.lab.find((e) => e.slug === project.slug);
              return (
                <li
                  key={project.slug}
                  className="flex flex-wrap items-baseline gap-x-4 gap-y-2 border-b border-border py-3"
                >
                  <span className="min-w-24 font-display text-body font-medium text-fg">
                    {project.name}
                  </span>
                  <TextLink
                    href={`${routes.work}/${project.slug}`}
                    aria-label={`${project.name} ${labels.caseStudy.toLowerCase()}`}
                    className="text-body-s"
                  >
                    {labels.caseStudy}
                  </TextLink>
                  {demo && (
                    <span className="inline-flex flex-wrap items-center gap-3">
                      <TextLink
                        href={`${routes.lab}/${demo.slug}`}
                        aria-label={`${labels.tryDemo}: ${project.name}`}
                        className="text-body-s"
                      >
                        {labels.tryDemo}
                      </TextLink>
                      <LabStatus status={demo.statusLabel} />
                    </span>
                  )}
                </li>
              );
            })}
            {related.lab
              .filter((e) => !related.projects.some((p) => p.slug === e.slug))
              .map((experiment) => (
                <li
                  key={experiment.slug}
                  className="flex flex-wrap items-baseline gap-x-4 gap-y-2 border-b border-border py-3"
                >
                  <span className="min-w-24 font-display text-body font-medium text-fg">
                    {experiment.name}
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-3">
                    <TextLink
                      href={`${routes.lab}/${experiment.slug}`}
                      aria-label={`${labels.openExperiment}: ${experiment.name}`}
                      className="text-body-s"
                    >
                      {labels.openExperiment}
                    </TextLink>
                    <LabStatus status={experiment.statusLabel} />
                  </span>
                </li>
              ))}
          </ul>
        ) : (
          <Text size="body-s" tone="subtle" className="max-w-caption">
            {labels.relatedEmpty}{" "}
            <TextLink href={routes.work} variant="quiet">
              {labels.seeWork}
            </TextLink>
          </Text>
        )}
      </div>
      <ButtonLink
        href={objectiveContactHref(objective.id)}
        variant="secondary"
        className="self-start"
      >
        {objective.cta}
      </ButtonLink>
    </div>
  );
}

function ObjectiveTitle({
  objective,
  size = "display-m",
}: {
  objective: BusinessObjective;
  size?: "display-m" | "display-l";
}) {
  return (
    <div className="flex flex-col gap-5">
      <Label tone="default">
        {objectiveIndex(objective.id)} / {String(objectives.length).padStart(2, "0")}
      </Label>
      <Heading as="h2" id={`${objective.id}-title`} size={size}>
        {objective.title}
      </Heading>
      <Label>{objective.scope}</Label>
    </div>
  );
}

/* ── Compositions ────────────────────────────────────────────────────── */

function Statement({ objective }: { objective: BusinessObjective }) {
  return (
    <>
      <div className="grid grid-cols-4 gap-x-4 gap-y-10 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full md:col-span-3">
          <ObjectiveTitle objective={objective} />
        </div>
        <div className="col-span-full flex flex-col gap-10 md:col-span-8 md:col-start-5">
          <p className="font-display text-heading-l text-fg">{objective.promise}</p>
          <div>
            <BlockHeading>{labels.problems}</BlockHeading>
            <SquareList items={objective.problems} large />
          </div>
        </div>
      </div>
      <div className="mt-16 grid grid-cols-4 gap-x-4 gap-y-12 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full sm:col-span-4 md:col-span-4 md:col-start-5">
          <BlockHeading>{labels.offers}</BlockHeading>
          <SquareList items={objective.offers} />
        </div>
        <div className="col-span-full sm:col-span-4 md:col-span-4 md:col-start-9">
          <BlockHeading>{labels.approaches}</BlockHeading>
          <Approaches objective={objective} />
        </div>
        <div className="col-span-full md:col-span-8 md:col-start-5">
          <BlockHeading>{labels.deliverables}</BlockHeading>
          <Deliverables objective={objective} layout="row" />
        </div>
        <div className="col-span-full md:col-span-8 md:col-start-5">
          <RelatedAndAction objective={objective} />
        </div>
      </div>
    </>
  );
}

function Split({ objective }: { objective: BusinessObjective }) {
  return (
    <div className="grid grid-cols-4 gap-x-4 gap-y-12 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
      <div className="col-span-full flex flex-col gap-8 md:sticky md:top-28 md:col-span-5 md:self-start">
        <ObjectiveTitle objective={objective} />
        <Text size="body-l" tone="muted">
          {objective.promise}
        </Text>
        <RelatedAndAction objective={objective} />
      </div>
      <div className="col-span-full flex flex-col md:col-span-6 md:col-start-7">
        <div className="border-t border-border py-8 first:pt-0 md:first:border-t-0">
          <BlockHeading>{labels.problems}</BlockHeading>
          <SquareList items={objective.problems} large />
        </div>
        <div className="border-t border-border py-8">
          <BlockHeading>{labels.offers}</BlockHeading>
          <SquareList items={objective.offers} />
        </div>
        <div className="border-t border-border py-8">
          <BlockHeading>{labels.approaches}</BlockHeading>
          <Approaches objective={objective} />
        </div>
        <div className="border-t border-border pt-8">
          <BlockHeading>{labels.deliverables}</BlockHeading>
          <Deliverables objective={objective} layout="tags" />
        </div>
      </div>
    </div>
  );
}

function Ledger({ objective }: { objective: BusinessObjective }) {
  return (
    <>
      <div className="grid grid-cols-4 gap-x-4 gap-y-8 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full md:col-span-7">
          <ObjectiveTitle objective={objective} size="display-l" />
        </div>
        <div className="col-span-full md:col-span-4 md:col-start-9 md:self-end">
          <Text size="body-l" tone="muted">
            {objective.promise}
          </Text>
        </div>
      </div>
      <div className="mt-12 grid grid-cols-1 gap-x-6 gap-y-10 border-t border-border pt-8 sm:grid-cols-2 md:mt-16 md:grid-cols-4">
        <div>
          <BlockHeading>{labels.problems}</BlockHeading>
          <SquareList items={objective.problems} />
        </div>
        <div>
          <BlockHeading>{labels.offers}</BlockHeading>
          <SquareList items={objective.offers} />
        </div>
        <div>
          <BlockHeading>{labels.approaches}</BlockHeading>
          <Approaches objective={objective} compact />
        </div>
        <div>
          <BlockHeading>{labels.deliverables}</BlockHeading>
          <Deliverables objective={objective} layout="column" />
        </div>
      </div>
      <div className="mt-12 border-t border-border pt-8">
        <RelatedAndAction objective={objective} />
      </div>
    </>
  );
}

/* ── Section ─────────────────────────────────────────────────────────── */

interface ObjectiveSectionProps {
  objective: BusinessObjective;
  layout: ObjectiveLayout;
}

/** One business objective on /expertise. Ledger sections use the Paper surface. */
export function ObjectiveSection({ objective, layout }: ObjectiveSectionProps) {
  return (
    <Section
      id={objective.id}
      aria-labelledby={`${objective.id}-title`}
      surface={layout === "ledger" ? "paper" : "default"}
      spacing="compact"
      className={cn(layout !== "ledger" && "border-t border-border")}
    >
      {layout === "statement" && <Statement objective={objective} />}
      {layout === "split" && <Split objective={objective} />}
      {layout === "ledger" && <Ledger objective={objective} />}
    </Section>
  );
}
