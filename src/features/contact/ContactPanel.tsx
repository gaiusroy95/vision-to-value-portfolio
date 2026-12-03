import { connection } from "next/server";
import { Suspense } from "react";

import { AvailabilityIndicator, ProfessionalLinks } from "@/components/layout/ProfileMeta";
import { DraftMarker } from "@/components/ui/DraftMarker";
import { TextLink } from "@/components/ui/TextLink";
import { Label, Text } from "@/components/ui/Typography";
import { serverFeatures } from "@/config/env.server";
import { contactCopy as copy } from "@/content/contact";
import { buildAboutModel } from "@/lib/content/about";
import { resolveAvailability } from "@/lib/content/availability";
import { resolveProfessionalLinks, toMailto } from "@/lib/content/links";
import { getContactEmail } from "@/lib/server/contact";

import { ContactForm } from "./ContactForm";

export type ContactMode = "deliver" | "mailto" | "none";

/**
 * Request-time contact panel (ADR 0014). The mode is decided by configuration:
 * - deliver: provider credentials, inbox and sender are all set;
 * - mailto: only CONTACT_EMAIL is set; the visitor sends from their own app;
 * - none: no way to deliver; the form is hidden and the page says so.
 */
export async function ContactPanel() {
  await connection();
  const email = getContactEmail() ?? null;
  const mode: ContactMode = serverFeatures.contactDelivery ? "deliver" : email ? "mailto" : "none";
  const links = resolveProfessionalLinks();
  const availability = resolveAvailability();
  const { responseTime } = buildAboutModel();

  return (
    <div
      data-contact-mode={mode}
      className="grid grid-cols-4 gap-x-4 gap-y-16 sm:grid-cols-8 sm:gap-x-5 md:grid-cols-12 md:gap-x-6"
    >
      <div className="col-span-full md:col-span-7">
        {mode === "none" ? (
          <div className="flex flex-col gap-4 border border-border-strong p-6">
            <p className="font-display text-heading-l text-fg">{copy.unavailable.title}</p>
            <Text tone="muted">
              {links.length ? copy.unavailable.withLinks : copy.unavailable.withoutLinks}
            </Text>
          </div>
        ) : (
          <Suspense fallback={null}>
            <ContactForm mode={mode} email={email} />
          </Suspense>
        )}
      </div>

      <aside
        aria-label="Other ways to get in touch"
        className="col-span-full flex flex-col gap-10 md:col-span-4 md:col-start-9"
      >
        {availability && (
          <div className="flex flex-col gap-3">
            <Label as="p">{copy.aside.availability}</Label>
            <AvailabilityIndicator availability={availability} />
            {availability.note && (
              <Text size="body-s" tone="muted">
                {availability.note}
              </Text>
            )}
          </div>
        )}
        {email && (
          <div className="flex flex-col gap-3">
            <Label as="p">{copy.aside.email}</Label>
            <TextLink href={toMailto(email)!} variant="quiet" className="self-start text-body">
              {email}
            </TextLink>
          </div>
        )}
        {responseTime && (
          <div className="flex flex-col gap-3">
            <Label as="p">{copy.aside.responseTime}</Label>
            <p className="text-body-s text-fg">
              {responseTime.isDraft ? (
                <DraftMarker label="Draft">{responseTime.value}</DraftMarker>
              ) : (
                responseTime.value
              )}
            </p>
          </div>
        )}
        <ProfessionalLinks
          links={links}
          heading={copy.aside.elsewhere}
          headingId="contact-elsewhere"
        />
        {mode !== "none" && (
          <div className="flex flex-col gap-3 border-t border-border pt-6">
            <Label as="p">{copy.aside.next}</Label>
            <Text size="body-s" tone="muted">
              {mode === "deliver" ? copy.aside.nextDeliver : copy.aside.nextMailto}
            </Text>
          </div>
        )}
      </aside>
    </div>
  );
}
