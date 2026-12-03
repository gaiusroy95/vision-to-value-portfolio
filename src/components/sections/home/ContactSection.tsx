import Link from "next/link";

import { Section } from "@/components/layout/Section";
import { AvailabilityIndicator } from "@/components/layout/ProfileMeta";
import { ButtonLink } from "@/components/ui/Button";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { Vector } from "@/components/ui/Vector";
import { routes } from "@/config/navigation";
import { contactCopy } from "@/content/contact";
import { OPPORTUNITIES } from "@/features/contact/engine/contact";
import { resolveAvailability } from "@/lib/content/availability";

const copy = contactCopy;

/**
 * Homepage closing section (Phase 15, ADR 0014). Replaces the footer's
 * closing statement on "/" so the page ends on one call to action.
 * Each opportunity links to /contact with the type preselected.
 */
export function ContactSection({ index }: { index: string }) {
  const availability = resolveAvailability();

  return (
    <Section aria-labelledby="home-contact-title" className="border-t border-border">
      <div className="grid grid-cols-4 gap-x-4 gap-y-12 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6">
        <div className="col-span-full flex items-center gap-3 md:col-span-3 md:pt-4">
          <Label tone="default">{index}</Label>
          <span aria-hidden="true" className="h-px w-6 bg-border-strong" />
          <Label>{copy.home.eyebrow}</Label>
        </div>

        <div className="col-span-full flex flex-col gap-8 md:col-span-9 md:col-start-4">
          <Heading as="h2" id="home-contact-title" size="display-l" className="max-w-statement">
            {copy.statement} <span className="text-fg-muted">{copy.resolution}</span>
          </Heading>
          <Text size="body-l" tone="muted" className="max-w-measure">
            {copy.home.lede}
          </Text>
        </div>

        <div className="col-span-full md:col-span-9 md:col-start-4">
          <ul role="list" aria-label="Ways to work together" className="border-t border-border">
            {OPPORTUNITIES.map((o) => (
              <li key={o.id} className="border-b border-border">
                <Link
                  href={`${routes.contact}?type=${o.id}`}
                  className="group/row flex min-h-14 flex-col gap-1 py-4 transition-feedback sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <span className="font-display text-heading-m text-fg">{o.label}</span>
                  <span className="flex items-baseline gap-3 text-body-s text-fg-muted transition-feedback group-is-hover/row:text-fg">
                    {o.description}
                    <span
                      aria-hidden="true"
                      className="transition-state group-is-hover/row:translate-x-1"
                    >
                      →
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-full hidden md:col-span-3 md:block md:self-center">
          <Vector />
        </div>
        <div className="col-span-full flex flex-col items-start gap-6 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-12 md:col-span-9 md:col-start-4">
          <ButtonLink href={routes.contact} size="lg">
            {copy.home.cta}
          </ButtonLink>
          <AvailabilityIndicator availability={availability} />
        </div>
      </div>
    </Section>
  );
}
