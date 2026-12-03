import { Suspense } from "react";

import { Container } from "@/components/layout/Container";
import { Heading, Idea, Label, Outcome, Text } from "@/components/ui/Typography";
import { routes } from "@/config/navigation";
import { contactCopy as copy } from "@/content/contact";
import { ContactPanel } from "@/features/contact/ContactPanel";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Contact",
  description:
    "Full-time remote roles, long-term collaboration, freelance projects, startup product development, and AI and business automation. Have a vision? Let's turn it into value.",
  path: routes.contact,
});

/**
 * Contact (Phase 15, ADR 0014). The heading is static; the panel reads
 * delivery configuration at request time, so the page never offers a form
 * that can't deliver.
 */
export default function ContactPage() {
  return (
    <div className="pt-12 pb-section md:pt-20">
      <Container>
        <header className="flex max-w-statement flex-col gap-6">
          <Label tone="default">{copy.page.eyebrow}</Label>
          <Heading as="h1" size="display-l">
            <Idea>{copy.statement}</Idea> <Outcome>{copy.resolution}</Outcome>
          </Heading>
          <Text size="body-l" tone="muted" className="max-w-measure">
            {copy.page.lede}
          </Text>
        </header>
        <div className="mt-16 md:mt-20">
          <Suspense fallback={<div className="min-h-96" aria-hidden="true" />}>
            <ContactPanel />
          </Suspense>
        </div>
      </Container>
    </div>
  );
}
