import { ExpertiseSection } from "@/components/sections/home/ExpertiseSection";
import { Hero } from "@/components/sections/home/Hero";
import { getSelectedWork, SelectedWork } from "@/components/sections/home/SelectedWork";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({ path: "/" });

/**
 * Home: hero (00), then numbered sections. Numbers are computed from the
 * sections actually rendered, so hiding Selected Work (no published projects
 * yet) never leaves a gap in the sequence.
 */
export default function HomePage() {
  const sections = [getSelectedWork().length > 0 ? "work" : null, "expertise"].filter(
    (id): id is string => id !== null,
  );
  const indexOf = (id: string) => String(sections.indexOf(id) + 1).padStart(2, "0");

  return (
    <>
      <Hero />
      {sections.includes("work") && <SelectedWork index={indexOf("work")} />}
      <ExpertiseSection index={indexOf("expertise")} />
    </>
  );
}
