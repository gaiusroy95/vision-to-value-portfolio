import { ExpertiseSection } from "@/components/sections/home/ExpertiseSection";
import { Hero } from "@/components/sections/home/Hero";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({ path: "/" });

/**
 * Home. Hero (Phase 5) and capabilities (Phase 6); further sections
 * (SITE_ARCHITECTURE.md §2.1) follow in later phases.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <ExpertiseSection />
    </>
  );
}
