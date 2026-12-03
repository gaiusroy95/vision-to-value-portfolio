import { Suspense } from "react";

import { BrandLockup } from "@/components/brand/Brand";
import { Container } from "@/components/layout/Container";
import {
  ActiveDesktopNav,
  DesktopNav,
  HeaderBrand,
  HeaderFrame,
  MenuTriggerFallback,
  MobileMenu,
} from "@/components/layout/Navigation";
import { AvailabilityIndicator } from "@/components/layout/ProfileMeta";
import { serverEnv, serverFeatures } from "@/config/env.server";
import { linkable, primaryNav } from "@/config/navigation";
import { AssistantLauncher } from "@/features/assistant/AssistantLauncher";
import { resolveAvailability } from "@/lib/content/availability";
import { resolveProfessionalLinks, toMailto } from "@/lib/content/links";
import { getContactEmail } from "@/lib/server/contact";

/**
 * Global header (DESIGN_SYSTEM §7.5).
 * Editorial, not a SaaS bar: brand lockup left, indexed text navigation right,
 * no fills, a hairline that appears only once the page scrolls.
 *
 * Pathname-aware parts are wrapped in <Suspense> so pages with unresolved
 * dynamic params still prerender (cacheComponents); fallbacks render the same
 * markup without the active state.
 */
export function SiteHeader() {
  const items = linkable(primaryNav);
  const availability = resolveAvailability();
  const email = getContactEmail();
  const links = resolveProfessionalLinks();

  return (
    <HeaderFrame>
      <Container className="flex h-16 items-center justify-between gap-8 md:h-20">
        <Suspense fallback={<BrandLockup compact />}>
          <HeaderBrand />
        </Suspense>

        <div className="flex items-center gap-6 lg:gap-10">
          <Suspense fallback={<DesktopNav items={items} />}>
            <ActiveDesktopNav items={items} />
          </Suspense>
          <AssistantLauncher
            aiAvailable={serverFeatures.assistantAi}
            aiModel={serverFeatures.assistantAi ? serverEnv.assistant.model : null}
          />
          <AvailabilityIndicator
            availability={availability}
            showDate={false}
            className="hidden lg:inline-flex"
          />
          <Suspense fallback={<MenuTriggerFallback />}>
            <MobileMenu
              items={items}
              availability={availability}
              email={email}
              emailHref={toMailto(email)}
              links={links}
            />
          </Suspense>
        </div>
      </Container>
    </HeaderFrame>
  );
}
