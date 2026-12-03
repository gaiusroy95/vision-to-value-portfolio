import Image from "next/image";
import Link from "next/link";
import { type ReactNode } from "react";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { CareerTimeline } from "@/components/sections/about/CareerTimeline";
import { ButtonLink } from "@/components/ui/Button";
import { DraftMarker } from "@/components/ui/DraftMarker";
import { StageGlyph } from "@/components/ui/Stage";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { TagList } from "@/components/ui/Tag";
import { TextLink } from "@/components/ui/TextLink";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { aboutCopy as copy } from "@/content/about";
import { methodPassages } from "@/content/assistant";
import { processStages } from "@/content/process";
import { buildAboutModel, type Shown, strengthsFromEvidence } from "@/lib/content/about";
import { createPageMetadata } from "@/lib/metadata";
import { publicFile } from "@/lib/server/public-files";

export const metadata = createPageMetadata({
  title: "About",
  description:
    "Software, AI & Digital Product Engineer. Engineering philosophy, technical strengths shown through working projects, approach and working principles.",
  path: routes.about,
});

const FILE_TYPES = {
  resume: [".pdf"],
  image: [".jpg", ".jpeg", ".png", ".webp", ".avif"],
} as const;

/** Wrap draft content in a DraftMarker (development only). */
function D<T extends ReactNode>({
  item,
  label,
  block,
}: {
  item: Shown<T>;
  label: string;
  block?: boolean;
}) {
  return item.isDraft ? (
    <DraftMarker label={label} block={block}>
      {item.value}
    </DraftMarker>
  ) : (
    <>{item.value}</>
  );
}

function AboutSection({
  id,
  index,
  title,
  lede,
  children,
}: {
  id: string;
  index: string;
  title: string;
  lede?: string;
  children: ReactNode;
}) {
  return (
    <Section aria-labelledby={`about-${id}`} className="border-t border-border">
      <div className="grid grid-cols-4 gap-x-4 gap-y-10 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <header className="col-span-full flex flex-col gap-4 md:col-span-4">
          <Label tone="default">{index}</Label>
          <Heading as="h2" id={`about-${id}`} size="heading-l">
            {title}
          </Heading>
          {lede && <Text tone="muted">{lede}</Text>}
        </header>
        <div className="col-span-full md:col-span-8 md:col-start-5">{children}</div>
      </div>
    </Section>
  );
}

const Points = ({ items }: { items: readonly string[] }) => (
  <ul role="list" className="flex flex-col gap-3">
    {items.map((item) => (
      <li key={item} className="flex gap-3 text-body text-fg-muted">
        <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 bg-fg-subtle" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

/**
 * /about (Phase 14). Personal sections render only when their content is
 * confirmed in src/content/profile.ts; drafts show, marked, in development.
 * Section numbers are computed from what actually renders.
 */
export default function AboutPage() {
  const about = buildAboutModel(undefined, (href, kind) => publicFile(href, FILE_TYPES[kind]));
  const { strengths, technologies } = strengthsFromEvidence();
  const principles = methodPassages.filter((m) => m.id !== "method:process");

  const sections: { id: string; title: string; lede?: string; body: ReactNode }[] = [];

  if (about.philosophy) {
    sections.push({
      id: "philosophy",
      title: copy.philosophy.title,
      body: (
        <div className="flex flex-col gap-6">
          <p className="font-display text-display-m text-fg">{about.philosophy}</p>
          <Text size="body-l" tone="muted" className="max-w-measure">
            {copy.philosophy.inPractice}
          </Text>
          <TextLink href={copy.philosophy.link.href} className="self-start">
            {copy.philosophy.link.label} →
          </TextLink>
        </div>
      ),
    });
  }

  if (strengths.length) {
    sections.push({
      id: "strengths",
      title: copy.strengths.title,
      lede: copy.strengths.lede,
      body: (
        <div className="flex flex-col gap-10">
          <ul role="list" className="flex flex-col border-t border-border">
            {strengths.map((s) => (
              <li
                key={s.id}
                className="grid gap-x-6 gap-y-2 border-b border-border py-5 sm:grid-cols-2"
              >
                <div className="flex flex-col gap-1">
                  <p className="font-display text-heading-m text-fg">{s.title}</p>
                  <p className="text-body-s text-fg-muted">{s.promise}</p>
                </div>
                <ul role="list" className="flex flex-col gap-1 sm:items-end">
                  {s.evidence.map((e) => (
                    <li key={e.href} className="flex flex-wrap items-baseline gap-x-3 text-body-s">
                      <Link
                        href={e.href}
                        aria-label={`${e.name} case study`}
                        className="font-medium text-accent-signal underline-offset-4 is-hover:underline"
                      >
                        {e.name}
                      </Link>
                      {e.demo && (
                        <Link
                          href={e.demo}
                          aria-label={`${copy.strengths.demo}: ${e.name} demo`}
                          className="text-fg-subtle underline decoration-border-strong underline-offset-4 is-hover:text-fg"
                        >
                          {copy.strengths.demo}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          {technologies.length > 0 && (
            <div className="flex flex-col gap-3">
              <Label as="p">{copy.strengths.technologies}</Label>
              <TagList tags={technologies.map((t) => t.name)} />
            </div>
          )}
        </div>
      ),
    });
  }

  sections.push({
    id: "approach",
    title: copy.approach.title,
    lede: copy.approach.lede,
    body: (
      <div className="flex flex-col gap-6">
        <ol role="list" className="flex flex-col border-t border-border">
          {processStages.map((stage) => (
            <li
              key={stage.id}
              className="flex flex-col gap-1 border-b border-border py-4 sm:flex-row sm:gap-6"
            >
              <span className="flex shrink-0 items-center gap-3 sm:w-40">
                <span className="font-mono text-label text-fg-subtle">{stage.index}</span>
                <StageGlyph stage={stage.fidelity} />
                <span className="font-display text-body font-medium text-fg">{stage.name}</span>
              </span>
              <span className="text-body-s text-fg-muted">{stage.summary}</span>
            </li>
          ))}
        </ol>
        <TextLink href={routes.approach} className="self-start">
          {copy.approach.link} →
        </TextLink>
      </div>
    ),
  });

  if (about.experience.length || about.education.length) {
    sections.push({
      id: "experience",
      title: copy.experience.title,
      body: (
        <div className="flex flex-col gap-12">
          {about.experience.length > 0 && <CareerTimeline entries={about.experience} />}
          {about.education.length > 0 && (
            <div className="flex flex-col gap-4">
              <h3 className="font-mono text-label text-fg-subtle uppercase">
                {copy.experience.education}
              </h3>
              <ul role="list" className="flex flex-col border-t border-border">
                {about.education.map((e) => (
                  <li
                    key={`${e.institution}-${e.qualification}`}
                    className="flex flex-wrap justify-between gap-2 border-b border-border py-3"
                  >
                    <span className="text-body text-fg">
                      {e.isDraft ? <DraftMarker>{e.qualification}</DraftMarker> : e.qualification}
                      <span className="text-fg-muted"> · {e.institution}</span>
                    </span>
                    {e.year && (
                      <span className="font-mono text-label text-fg-subtle">{e.year}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ),
    });
  } else if (process.env.NODE_ENV !== "production") {
    sections.push({
      id: "experience",
      title: copy.experience.title,
      body: (
        <DraftMarker block label="Hidden in production">
          <p className="text-body-s text-fg-muted">{copy.experience.devEmpty}</p>
        </DraftMarker>
      ),
    });
  }

  sections.push({
    id: "principles",
    title: copy.principles.title,
    lede: copy.principles.lede,
    body: (
      <ol role="list" className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
        {principles.map((m) => (
          <li key={m.id} className="flex flex-col gap-2 border-t border-border pt-4">
            <p className="font-display text-body font-medium text-fg">{m.heading}</p>
            <p className="text-body-s text-fg-muted">{m.text}</p>
          </li>
        ))}
      </ol>
    ),
  });

  if (about.collaboration) {
    sections.push({
      id: "collaboration",
      title: copy.collaboration.title,
      body: about.collaboration.isDraft ? (
        <DraftMarker block label="Draft">
          <Points items={about.collaboration.value} />
        </DraftMarker>
      ) : (
        <Points items={about.collaboration.value} />
      ),
    });
  }

  if (about.careerDirection) {
    sections.push({
      id: "direction",
      title: copy.direction.title,
      body: (
        <p className="max-w-measure text-body-l text-fg-muted">
          <D item={about.careerDirection} label="Draft" />
        </p>
      ),
    });
  }

  if (about.availability || about.engagement || about.responseTime) {
    sections.push({
      id: "availability",
      title: copy.availability.title,
      body: (
        <dl className="grid gap-6 sm:grid-cols-3">
          {about.availability && (
            <div className="flex flex-col gap-2">
              <Label as="dt">Status</Label>
              <dd className="flex flex-col gap-1">
                <StatusIndicator tone={about.availability.tone} label={about.availability.label} />
                {about.availability.asOf && (
                  <span className="text-body-s text-fg-subtle">
                    As of {about.availability.asOf}
                  </span>
                )}
                {about.availability.note && (
                  <span className="text-body-s text-fg-muted">{about.availability.note}</span>
                )}
              </dd>
            </div>
          )}
          {about.engagement && (
            <div className="flex flex-col gap-2">
              <Label as="dt">{copy.availability.engagement}</Label>
              <dd className="text-body-s text-fg">
                <D
                  item={{ ...about.engagement, value: about.engagement.value.join(", ") }}
                  label="Draft"
                />
              </dd>
            </div>
          )}
          {about.responseTime && (
            <div className="flex flex-col gap-2">
              <Label as="dt">{copy.availability.responseTime}</Label>
              <dd className="text-body-s text-fg">
                <D item={about.responseTime} label="Draft" />
              </dd>
            </div>
          )}
        </dl>
      ),
    });
  }

  const index = (i: number) => String(i + 1).padStart(2, "0");

  return (
    <>
      <header className="pt-12 pb-16 md:pt-20 md:pb-24">
        <Container>
          <div className="grid grid-cols-4 gap-x-4 gap-y-10 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
            <div className="col-span-full flex flex-col gap-6 md:col-span-7">
              <Label tone="default">{copy.eyebrow}</Label>
              <Heading as="h1" size="display-l">
                {about.name ? <D item={about.name} label="Draft name" /> : about.identity}
              </Heading>
              {about.name && (
                <p className="font-display text-heading-m text-fg-muted">{about.identity}</p>
              )}
              {about.introduction ? (
                <div className="flex max-w-measure flex-col gap-4">
                  {about.introduction.value.map((p) =>
                    about.introduction!.isDraft ? (
                      <DraftMarker key={p} block label="Draft introduction">
                        <p className="text-body-l text-fg-muted">{p}</p>
                      </DraftMarker>
                    ) : (
                      <p key={p} className="text-body-l text-fg-muted">
                        {p}
                      </p>
                    ),
                  )}
                </div>
              ) : about.shortBio ? (
                <p className="max-w-measure text-body-l text-fg-muted">
                  <D item={about.shortBio} label="Draft bio" />
                </p>
              ) : null}
              {about.facts.length > 0 && (
                <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border pt-6 sm:grid-cols-4">
                  {about.facts.map((fact) => (
                    <div key={fact.term} className="flex flex-col gap-1">
                      <Label as="dt">{fact.term}</Label>
                      <dd className="text-body-s text-fg">
                        {fact.isDraft ? <DraftMarker>{fact.detail}</DraftMarker> : fact.detail}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            {about.portrait && (
              <figure className="col-span-full sm:col-span-4 md:col-span-4 md:col-start-9">
                {about.portrait.isDraft && <DraftMarker label="Draft photo"> </DraftMarker>}
                <Image
                  src={about.portrait.value.src}
                  alt={about.portrait.value.alt}
                  width={about.portrait.value.width}
                  height={about.portrait.value.height}
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                  priority
                  className="h-auto w-full border border-border"
                />
              </figure>
            )}
          </div>
        </Container>
      </header>

      {sections.map((section, i) => (
        <AboutSection
          key={section.id}
          id={section.id}
          index={index(i)}
          title={section.title}
          lede={section.lede}
        >
          {section.body}
        </AboutSection>
      ))}

      {/* The footer carries the main call to action; this block exists to offer the résumé. */}
      {about.resume && (
        <Section aria-labelledby="about-contact" className="border-t border-border">
          <div className="flex flex-col items-start gap-6">
            <Heading as="h2" id="about-contact" size="display-m">
              {copy.contact.title}
            </Heading>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
              <ButtonLink href={routes.contact}>{copy.contact.cta}</ButtonLink>
              {about.resume && (
                <>
                  {about.resume.isDraft && <DraftMarker label="Draft résumé"> </DraftMarker>}
                  <a
                    href={about.resume.value.href}
                    download
                    className="inline-flex min-h-11 items-center gap-2 border border-fg px-5 font-display text-body-s font-medium text-fg transition-feedback is-hover:bg-fg is-hover:text-bg"
                  >
                    {copy.contact.resume}
                    <span className="font-mono text-label text-current opacity-70">
                      PDF · {about.resume.value.size}
                    </span>
                  </a>
                </>
              )}
            </div>
          </div>
        </Section>
      )}
    </>
  );
}
