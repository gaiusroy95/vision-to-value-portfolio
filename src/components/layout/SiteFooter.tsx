import Link from "next/link";

import { BrandLockup } from "@/components/brand/Brand";
import { Col, Grid } from "@/components/layout/Grid";
import { Container } from "@/components/layout/Container";
import { HideOnPaths } from "@/components/layout/HideOnPaths";
import {
  AvailabilityIndicator,
  EmailLink,
  ProfessionalLinks,
} from "@/components/layout/ProfileMeta";
import { ButtonLink } from "@/components/ui/Button";
import { Divider } from "@/components/ui/Divider";
import { TextLink } from "@/components/ui/TextLink";
import { Heading, Label, Text } from "@/components/ui/Typography";
import { Vector } from "@/components/ui/Vector";
import { footerCopy, navCopy } from "@/content/copy";
import { linkable, primaryNav, routes, secondaryNav } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { resolveAvailability } from "@/lib/content/availability";
import { resolveProfessionalLinks, toMailto } from "@/lib/content/links";
import { getContactEmail } from "@/lib/server/contact";

/** Pages that close with their own contact section (ADR 0014). */
const STATEMENT_HIDDEN_ON = ["/", routes.contact] as const;

/**
 * Global footer (DESIGN_SYSTEM §7.5) — a closing statement, not a link dump.
 * The Vector runs from the question to the call to action: the page itself
 * ends by resolving into the next valuable step.
 */
export function SiteFooter() {
  const availability = resolveAvailability();
  const email = getContactEmail();
  const links = resolveProfessionalLinks();
  const index = [...linkable(primaryNav), ...linkable(secondaryNav)];
  const contactLinkable = linkable(primaryNav).some((item) => item.href === routes.contact);

  return (
    <footer className="border-t border-border">
      <Container>
        {/* ── Closing statement (hidden where the page ends with its own CTA) ── */}
        <HideOnPaths paths={STATEMENT_HIDDEN_ON}>
          <section aria-labelledby="footer-statement" className="py-section-s">
            <Label as="p">{footerCopy.eyebrow}</Label>
            <Heading
              as="h2"
              id="footer-statement"
              size="display-l"
              className="mt-6 max-w-statement"
            >
              {footerCopy.statement} <span className="text-fg-muted">{footerCopy.resolution}</span>
            </Heading>

            <Grid className="mt-12 items-center gap-y-8 md:mt-16">
              <Col area="title" className="hidden sm:block">
                <Vector />
              </Col>
              {contactLinkable && (
                <Col area="aside" className="md:justify-self-start">
                  <ButtonLink href={routes.contact} size="lg">
                    {footerCopy.cta}
                  </ButtonLink>
                </Col>
              )}
            </Grid>

            {(availability || toMailto(email)) && (
              <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-12">
                <AvailabilityIndicator availability={availability} />
                <EmailLink href={toMailto(email)} email={email} label={footerCopy.emailLabel} />
              </div>
            )}
          </section>

          <Divider />
        </HideOnPaths>

        {/* ── Index & elsewhere ─────────────────────────────── */}
        <Grid className="gap-y-12 py-12 md:py-16">
          <Col area="split-start" className="flex flex-col gap-4">
            <BrandLockup />
            <Text size="body-s" tone="muted" className="max-w-caption">
              {siteConfig.identity}
            </Text>
          </Col>

          <nav
            aria-label={navCopy.footerLabel}
            className="col-span-2 sm:col-span-4 md:col-span-3 md:col-start-7"
          >
            <Label as="p" className="mb-4">
              {footerCopy.indexHeading}
            </Label>
            <ul className="flex flex-col gap-2" role="list">
              {index.map((item) => (
                <li key={item.href}>
                  <TextLink href={item.href} variant="quiet" className="text-body-s">
                    {item.label}
                  </TextLink>
                </li>
              ))}
            </ul>
          </nav>

          <ProfessionalLinks
            links={links}
            heading={footerCopy.elsewhereHeading}
            headingId="footer-elsewhere"
            className="col-span-2 sm:col-span-4 md:col-span-3"
          />
        </Grid>

        <Divider />

        {/* ── Base line ─────────────────────────────────────── */}
        <div className="flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <Label>© {siteConfig.name}</Label>
          <Link
            href="#top"
            className="group/top inline-flex min-h-11 items-center gap-2 self-start font-mono text-label text-fg-muted uppercase transition-feedback sm:self-auto is-hover:text-fg"
          >
            {footerCopy.backToTop}
            <span
              aria-hidden="true"
              className="transition-state group-is-hover/top:-translate-y-0.5"
            >
              ↑
            </span>
          </Link>
        </div>
      </Container>
    </footer>
  );
}
