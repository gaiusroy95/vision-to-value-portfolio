import Image from "next/image";
import Link from "next/link";
import { type ReactNode } from "react";

import { Container } from "@/components/layout/Container";
import { ProjectBadges } from "@/components/sections/work/ProjectBadges";
import { ProjectCard } from "@/components/sections/work/WorkGallery";
import { ProjectPreview } from "@/components/sections/work/ProjectPreview";
import { ButtonLink } from "@/components/ui/Button";
import { DraftMarker } from "@/components/ui/DraftMarker";
import { StageLabel } from "@/components/ui/Stage";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { TagList } from "@/components/ui/Tag";
import { TextLink } from "@/components/ui/TextLink";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { ValueNode } from "@/components/ui/ValueNode";
import { categoryLabel, kindLabels, statusLabels, workCopy } from "@/content/work";
import { routes } from "@/config/navigation";
import { objectiveContactHref } from "@/lib/content/expertise";
import { getAdjacentProjects, getRelatedProjects, isDraft } from "@/lib/content/projects";
import { cn } from "@/lib/utils/cn";
import { type Project, type Stage } from "@/types/content";

const copy = workCopy.caseStudy;
const l = copy.labels;

const STAGES: { stage: Stage; id: string }[] = [
  { stage: "F0", id: "context" },
  { stage: "F1", id: "approach" },
  { stage: "F2", id: "build" },
  { stage: "F3", id: "value" },
];

/* ── Building blocks ─────────────────────────────────────────────────── */

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <h3 className="font-mono text-label text-fg-subtle uppercase">{title}</h3>
      {children}
    </div>
  );
}

function SquareList({ items }: { items: readonly string[] }) {
  return (
    <ul role="list" className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-[0.7em] size-1.5 shrink-0 bg-fg-subtle" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function StageSection({ stage, id, children }: { stage: Stage; id: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 border-t border-border pt-10"
    >
      <StageLabel stage={stage} />
      <Heading as="h2" id={`${id}-title`} size="display-m" className="mt-4">
        {copy.stages[stage]}
      </Heading>
      <div className="mt-10 flex flex-col gap-14">{children}</div>
    </section>
  );
}

/* ── Header ──────────────────────────────────────────────────────────── */

function CaseStudyHeader({ project }: { project: Project }) {
  // Only links that exist are shown; no placeholder buttons.
  const links: { href: string; label: string }[] = [];
  if (project.links.repo) links.push({ href: project.links.repo, label: l.repo });
  if (project.links.live) links.push({ href: project.links.live, label: l.live });
  if (project.links.demo) links.push({ href: project.links.demo, label: l.demo });
  const lab = project.links.lab;

  const meta: { term: string; detail: ReactNode }[] = [
    { term: l.type, detail: kindLabels[project.kind] },
    { term: l.status, detail: statusLabels[project.status] },
    ...(project.year ? [{ term: l.year, detail: String(project.year) }] : []),
    { term: l.role, detail: project.contribution.role },
    { term: l.team, detail: project.contribution.team },
    { term: l.categories, detail: project.categories.map(categoryLabel).join(" · ") },
  ];

  return (
    <header className="pt-12 md:pt-20">
      <Container>
        <TextLink href={routes.work} variant="quiet" className="font-mono text-label uppercase">
          ← {copy.back}
        </TextLink>
        <div className="mt-10 grid grid-cols-4 gap-x-4 gap-y-8 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
          <div className="col-span-full flex flex-col gap-6 md:col-span-8">
            <ProjectBadges project={project} />
            <Heading as="h1" size="display-xl">
              {project.name}
            </Heading>
          </div>
          <Text
            size="body-l"
            tone="muted"
            className="col-span-full md:col-span-4 md:col-start-9 md:self-end"
          >
            {project.tagline}
          </Text>
        </div>

        {project.status !== "completed" && (
          <div className="mt-10 flex items-start gap-3 border-l-2 border-status-info py-1 pl-4">
            <StatusIndicator
              tone={project.status === "planned" ? "neutral" : "info"}
              label={statusLabels[project.status]}
              hollow={project.status === "planned"}
            />
            <Text size="body-s" tone="muted">
              {project.status === "planned" ? l.planned : l.wip}
            </Text>
          </div>
        )}

        <figure className="mt-12 flex flex-col gap-3">
          <ProjectPreview project={project} aspect="panorama" priority />
          {(project.media.cover?.caption || lab) && (
            <figcaption className="flex flex-col gap-2 text-body-s text-fg-subtle sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <span>{project.media.cover?.caption}</span>
              {lab && (
                <TextLink href={lab} className="shrink-0 self-start">
                  {l.lab} →
                </TextLink>
              )}
            </figcaption>
          )}
        </figure>

        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-border pt-8 sm:grid-cols-3 md:grid-cols-6">
          {meta.map(({ term, detail }) => (
            <div key={term} className="flex flex-col gap-2">
              <Label as="dt">{term}</Label>
              <dd className="text-body-s text-fg">{detail}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {project.stack.length > 0 && (
            <div className="flex flex-col gap-3">
              <Label as="p">{l.stack}</Label>
              <TagList tags={project.stack} />
            </div>
          )}
          {(links.length > 0 || lab) && (
            <div className="flex flex-col gap-3">
              <Label as="p">{l.links}</Label>
              <ul role="list" className="flex flex-col gap-2">
                {lab && (
                  <li>
                    <TextLink href={lab}>{l.lab} →</TextLink>
                  </li>
                )}
                {links.map((link) => (
                  <li key={link.href}>
                    <TextLink href={link.href} external>
                      {link.label}
                    </TextLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Container>
    </header>
  );
}

/* ── Stages ──────────────────────────────────────────────────────────── */

function Context({ project }: { project: Project }) {
  return (
    <StageSection stage="F0" id="context">
      <Block title={l.problem}>
        <p className="font-display text-heading-l text-fg">{project.problem}</p>
      </Block>
      {project.users.length > 0 && (
        <Block title={l.users}>
          <SquareList items={project.users} />
        </Block>
      )}
    </StageSection>
  );
}

function Approach({ project }: { project: Project }) {
  return (
    <StageSection stage="F1" id="approach">
      <Block title={l.solution}>
        <Text size="body-l">{project.solution}</Text>
      </Block>
      <Block title={l.architecture}>
        <Text tone="muted">{project.architecture.summary}</Text>
        {project.architecture.components.length > 0 && (
          <dl className="border-b border-border">
            {project.architecture.components.map((component) => (
              <div
                key={component.name}
                className="grid gap-x-6 gap-y-1 border-t border-border py-4 sm:grid-cols-3"
              >
                <dt className="font-display text-body font-medium text-fg">{component.name}</dt>
                <dd className="text-body-s text-fg-muted sm:col-span-2">
                  {component.responsibility}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Block>
      {project.specification && project.specification.length > 0 && (
        <Block title={l.specification}>
          <div className="flex flex-col gap-10">
            {project.specification.map((section) => (
              <div
                key={section.heading}
                className="grid gap-x-6 gap-y-4 border-t border-border pt-5 sm:grid-cols-3"
              >
                <h4 className="font-display text-body font-medium text-fg">{section.heading}</h4>
                <div className="flex flex-col gap-4 text-body-s text-fg-muted sm:col-span-2">
                  {section.intro && <p className="text-fg">{section.intro}</p>}
                  <SquareList items={section.points} />
                </div>
              </div>
            ))}
          </div>
        </Block>
      )}
      {project.decisions.length > 0 && (
        <Block title={l.decisions}>
          <ol role="list" className="flex flex-col gap-8">
            {project.decisions.map((decision, i) => (
              <li key={decision.decision} className="grid gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
                <span className="font-mono text-label text-fg-subtle">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="flex flex-col gap-2">
                  <p className="font-display text-heading-m font-medium text-fg">
                    {decision.decision}
                  </p>
                  <Text tone="muted">{decision.rationale}</Text>
                  <p className="text-body-s text-fg-subtle">
                    <span className="font-mono text-label uppercase">{l.tradeOff}: </span>
                    {decision.tradeOff}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Block>
      )}
    </StageSection>
  );
}

function Build({ project }: { project: Project }) {
  return (
    <StageSection stage="F2" id="build">
      <Block title={l.contribution}>
        <p className="font-display text-heading-m text-fg">
          {project.contribution.role} · {project.contribution.team}
        </p>
        {project.contribution.responsibilities.length > 0 && (
          <SquareList items={project.contribution.responsibilities} />
        )}
      </Block>
      {project.features.length > 0 && (
        <Block title={l.features}>
          <ol role="list" className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {project.features.map((feature, i) => (
              <li key={feature} className="flex flex-col gap-1 border-t border-border pt-3">
                <span className="font-mono text-label text-fg-subtle">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>{feature}</span>
              </li>
            ))}
          </ol>
        </Block>
      )}
      {project.challenges.length > 0 && (
        <Block title={l.challenges}>
          {/* One small definition list per challenge: dl > div > dt + dd. */}
          <ul role="list" className="flex flex-col gap-8">
            {project.challenges.map((item) => (
              <li key={item.challenge}>
                <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label as="dt">{l.challenge}</Label>
                    <dd className="text-fg">{item.challenge}</dd>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label as="dt">{l.solutionLabel}</Label>
                    <dd className="text-fg-muted">{item.solution}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </Block>
      )}
      {project.media.gallery.length > 0 && (
        <Block title={l.media}>
          <div className="flex flex-col gap-10">
            {project.media.gallery.map((media) => (
              <figure key={media.src} className="flex flex-col gap-3">
                {media.kind === "image" ? (
                  <Image
                    src={media.src}
                    alt={media.alt}
                    width={media.width}
                    height={media.height}
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    className="h-auto w-full border border-border"
                  />
                ) : (
                  <video
                    controls
                    preload="none"
                    poster={media.poster}
                    width={media.width}
                    height={media.height}
                    className="h-auto w-full border border-border"
                    aria-label={media.alt}
                  >
                    <source src={media.src} />
                  </video>
                )}
                {media.caption && (
                  <figcaption className="text-body-s text-fg-subtle">{media.caption}</figcaption>
                )}
              </figure>
            ))}
          </div>
        </Block>
      )}
    </StageSection>
  );
}

function Value({ project }: { project: Project }) {
  return (
    <StageSection stage="F3" id="value">
      <Block title={l.results}>
        {project.results.length > 0 ? (
          <ul role="list" className="flex flex-col gap-8">
            {project.results.map((result) => (
              <li key={result.statement} className="flex gap-4">
                <ValueNode size="md" className="mt-3" />
                <div className="flex flex-col gap-2">
                  <p className="font-display text-heading-l text-fg">
                    {result.metric && <span className="font-medium">{result.metric} </span>}
                    <span className={cn(result.metric && "text-fg-muted")}>{result.statement}</span>
                  </p>
                  <p className="text-body-s text-fg-subtle">
                    <span className="font-mono text-label uppercase">{l.source}: </span>
                    {result.source}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Text tone="subtle">{l.noResults}</Text>
        )}
      </Block>
      {project.lessons.length > 0 && (
        <Block title={l.lessons}>
          <SquareList items={project.lessons} />
        </Block>
      )}
      {project.limitations && project.limitations.length > 0 && (
        <Block title={l.limitations}>
          <SquareList items={project.limitations} />
        </Block>
      )}
    </StageSection>
  );
}

/* ── Footer: related, adjacent, action ───────────────────────────────── */

function CaseStudyFooter({ project }: { project: Project }) {
  const related = getRelatedProjects(project);
  const { previous, next } = getAdjacentProjects(project);
  const objective = project.objectives[0];

  return (
    <Container className="mt-section-s">
      {related.length > 0 && (
        <section aria-labelledby="related-title" className="border-t border-border pt-10">
          <h2 id="related-title" className="font-mono text-label text-fg-subtle uppercase">
            {l.related}
          </h2>
          <ul role="list" className="mt-10 grid gap-x-6 gap-y-16 md:grid-cols-2">
            {related.map((other, i) => (
              <li key={other.slug}>
                <ProjectCard
                  project={other}
                  position={i}
                  size="small"
                  aspect="standard"
                  headingLevel="h3"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav
        aria-label="Project navigation"
        className="mt-16 grid gap-6 border-t border-border pt-8 sm:grid-cols-2"
      >
        {previous ? (
          <Link href={`${routes.work}/${previous.slug}`} className="group/adj flex flex-col gap-2">
            <span className="font-mono text-label text-fg-subtle uppercase">← {l.previous}</span>
            <span className="font-display text-heading-l text-fg-muted transition-feedback group-is-hover/adj:text-fg">
              {previous.name}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`${routes.work}/${next.slug}`}
            className="group/adj flex flex-col gap-2 sm:items-end sm:text-right"
          >
            <span className="font-mono text-label text-fg-subtle uppercase">{l.next} →</span>
            <span className="font-display text-heading-l text-fg-muted transition-feedback group-is-hover/adj:text-fg">
              {next.name}
            </span>
          </Link>
        )}
      </nav>

      {objective && (
        <div className="mt-16 border-t border-border pt-10 pb-section-s">
          <ButtonLink href={objectiveContactHref(objective)} variant="secondary" size="lg">
            {l.cta}
          </ButtonLink>
        </div>
      )}
    </Container>
  );
}

/* ── Page composition ────────────────────────────────────────────────── */

/**
 * Case study (SITE_ARCHITECTURE §2.3): header, then the Fidelity Scale —
 * Context (F0) → Approach (F1) → Build (F2) → Value (F3) — with a sticky
 * stage index on desktop. Empty sub-sections are omitted, never padded.
 */
export function CaseStudy({ project }: { project: Project }) {
  const body = (
    <article>
      <CaseStudyHeader project={project} />
      <Container className="mt-section-s">
        <div className="grid grid-cols-4 gap-x-4 gap-y-12 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
          <nav
            aria-label="Case study sections"
            className="col-span-full hidden md:sticky md:top-28 md:col-span-3 md:block md:self-start"
          >
            <ol role="list" className="flex flex-col gap-4 border-l border-border pl-5">
              {STAGES.map(({ stage, id }) => (
                <li key={id}>
                  <a href={`#${id}`} className="group/stage flex flex-col gap-1">
                    <StageLabel stage={stage} />
                    <span className="font-display text-body text-fg-muted transition-feedback group-is-hover/stage:text-fg">
                      {copy.stages[stage]}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="col-span-full flex flex-col gap-section-s md:col-span-8 md:col-start-5">
            <Context project={project} />
            <Approach project={project} />
            <Build project={project} />
            <Value project={project} />
          </div>
        </div>
      </Container>
      <CaseStudyFooter project={project} />
    </article>
  );

  return isDraft(project) ? (
    <>
      <Container className="pt-6">
        <DraftMarker label="Draft · visible in development only">
          <span className="font-mono text-label text-fg-muted uppercase">
            Not public. Verify every fact in src/content/projects.ts first.
          </span>
        </DraftMarker>
      </Container>
      {body}
    </>
  ) : (
    body
  );
}
