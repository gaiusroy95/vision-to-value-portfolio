import Link from "next/link";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Heading, Idea, Label, Outcome, Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { methodPassages } from "@/content/assistant";
import { processCopy } from "@/content/process";
import { ChallengeExplorer } from "@/features/process/ChallengeExplorer";
import { buildChallenges } from "@/features/process/engine/challenges";
import { StageExplorer } from "@/features/process/StageExplorer";
import { createPageMetadata } from "@/lib/metadata";

const copy = processCopy.page;

export const metadata = createPageMetadata({
  title: "Approach · From vision to value",
  description:
    "The five-stage engineering methodology (Vision, Blueprint, Build, Launch, Value) with deliverables, decisions and examples from the portfolio, plus a business challenge explorer.",
  path: routes.approach,
});

/**
 * /approach (ADR 0012; /process redirects here): the five stages in depth,
 * the business challenge explorer, and verifiable working principles.
 */
export default function ApproachPage() {
  const challenges = buildChallenges();
  return (
    <>
      <header className="pt-12 md:pt-20">
        <Container>
          <div className="grid grid-cols-4 gap-x-4 gap-y-8 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
            <div className="col-span-full flex flex-col gap-6 md:col-span-8">
              <Label tone="default">{copy.eyebrow}</Label>
              <Heading as="h1" size="display-xl">
                <Idea>{copy.idea}</Idea> <Outcome>{copy.outcome}</Outcome>
              </Heading>
            </div>
            <Text
              size="body-l"
              tone="muted"
              className="col-span-full md:col-span-4 md:col-start-9 md:self-end"
            >
              {copy.lede}
            </Text>
          </div>
        </Container>
      </header>

      <Section aria-labelledby="approach-stages">
        <div className="flex flex-col gap-12">
          <SectionHeading
            id="approach-stages"
            index="01"
            eyebrow="Method"
            title={copy.stagesTitle}
            reveal
          />
          <StageExplorer variant="full" />
        </div>
      </Section>

      <Section aria-labelledby="approach-challenges" className="border-t border-border">
        <div className="flex flex-col gap-12">
          <SectionHeading
            id="approach-challenges"
            index="02"
            eyebrow="Explorer"
            title={copy.challengesTitle}
            lede={copy.challengesLede}
            reveal
          />
          <ChallengeExplorer challenges={challenges} />
        </div>
      </Section>

      <Section aria-labelledby="approach-principles" className="border-t border-border">
        <div className="flex flex-col gap-12">
          <SectionHeading
            id="approach-principles"
            index="03"
            eyebrow="Principles"
            title={copy.principlesTitle}
            lede={copy.principlesLede}
            reveal
          />
          <ol role="list" className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {methodPassages
              .filter((m) => m.id !== "method:process")
              .map((m, i) => (
                <li key={m.id} className="flex flex-col gap-3 border-t border-border pt-4">
                  <span className="font-mono text-label text-fg-subtle">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="font-display text-heading-m text-fg">{m.heading}</p>
                  <Text size="body-s" tone="muted">
                    {m.text}
                  </Text>
                  <Link
                    href={m.href}
                    aria-label={`See it in practice: ${m.heading}`}
                    className="self-start text-body-s text-fg-muted underline decoration-border-strong underline-offset-4 transition-feedback is-hover:text-fg"
                  >
                    See it in practice
                  </Link>
                </li>
              ))}
          </ol>
        </div>
      </Section>
    </>
  );
}
