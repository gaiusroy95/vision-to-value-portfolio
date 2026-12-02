import { Hero } from "@/components/sections/home/Hero";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({ path: "/" });

/**
 * Home. Phase 5 delivers the signature hero; further sections
 * (SITE_ARCHITECTURE.md §2.1) follow in later phases.
 */
export default function HomePage() {
  return <Hero />;
}
