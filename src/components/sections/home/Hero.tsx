import { Container } from "@/components/layout/Container";
import { Col, Grid } from "@/components/layout/Grid";
import { AvailabilityIndicator } from "@/components/layout/ProfileMeta";
import { ButtonLink } from "@/components/ui/Button";
import { Idea, Label, Outcome, Text } from "@/components/ui/Typography";
import { heroCopy } from "@/content/home";
import { HeroArt, HeroProvider, HeroStageCaption } from "@/features/hero/HeroArt";
import { COMPACT_LAYOUT, DESKTOP_LAYOUT } from "@/features/hero/geometry";
import { HeroArtStatic } from "@/features/hero/HeroArtStatic";
import { resolveAvailability } from "@/lib/content/availability";

/**
 * Signature homepage hero (DESIGN_SYSTEM §7.7).
 *
 * Composition: the full stop of "From vision." is the seed of the artwork,
 * which occupies the space to the right of that line and resolves into a cut
 * diamond. "To real value." runs full width beneath it. Identity, statement
 * and CTAs are all readable before any animation completes; the artwork is
 * decorative and described once for assistive technology.
 */
export function Hero() {
  const availability = resolveAvailability();

  return (
    <HeroProvider>
      <section
        aria-labelledby="hero-title"
        aria-describedby="hero-art-description"
        className="pt-12 pb-section-s sm:pt-16 md:pt-28 lg:pt-32"
      >
        <Container>
          {/* Identity — the first thing read. */}
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Label tone="default">{heroCopy.index}</Label>
            <span aria-hidden="true" className="h-px w-6 bg-border-strong" />
            <Label tone="default">{heroCopy.identity}</Label>
          </p>

          {/* Brand statement. On md+ the art fills the space right of line one. */}
          <h1
            id="hero-title"
            className="mt-8 font-display text-display-xl md:mt-10 md:grid md:grid-cols-[auto_1fr] md:gap-x-10"
          >
            <span className="block">
              <Idea>{heroCopy.idea}</Idea>
            </span>
            <span aria-hidden="true" className="relative hidden md:block">
              {/* Art box sized in headline ems: from above the identity line down
                  into line two's empty right side. The seed lands after "vision." */}
              <span className="absolute inset-x-0 -bottom-[0.95em] block h-[3.4em]">
                <HeroArt
                  fallback={
                    <HeroArtStatic
                      width={560}
                      height={420}
                      layout={DESKTOP_LAYOUT}
                      align="xMinYMax meet"
                      className="h-full w-full"
                    />
                  }
                />
              </span>
            </span>
            <span className="block md:col-span-2">
              <Outcome>{heroCopy.outcome}</Outcome>
            </span>
          </h1>
          <p id="hero-art-description" className="sr-only">
            {heroCopy.artDescription}
          </p>

          <Grid className="mt-10 gap-y-10 md:mt-14">
            <Col area="split-start" className="flex flex-col gap-8 sm:col-span-6 md:col-span-6">
              <Text size="body-l" tone="muted" measure>
                {heroCopy.statement}
              </Text>
              <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
                <ButtonLink href={heroCopy.primaryCta.href} size="lg" className="w-full sm:w-auto">
                  {heroCopy.primaryCta.label}
                </ButtonLink>
                <ButtonLink
                  href={heroCopy.secondaryCta.href}
                  variant="secondary"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  {heroCopy.secondaryCta.label}
                </ButtonLink>
              </div>
              <AvailabilityIndicator availability={availability} />
            </Col>

            {/* Small screens: the static long-exposure band. */}
            <div className="col-span-full md:hidden">
              <HeroArtStatic
                width={360}
                height={220}
                layout={COMPACT_LAYOUT}
                className="ml-auto max-w-media"
              />
            </div>

            <HeroStageCaption className="col-span-full self-end sm:col-span-6 md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-9" />
          </Grid>

          {/* Technical metadata — verified facts only. */}
          <dl className="mt-16 grid grid-cols-1 gap-x-6 gap-y-6 border-t border-border pt-6 sm:grid-cols-3 md:mt-24">
            {heroCopy.meta.map(({ term, detail }) => (
              <div key={term} className="flex flex-col gap-2">
                <Label as="dt">{term}</Label>
                <dd className="text-body-s text-fg-muted">{detail}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>
    </HeroProvider>
  );
}
