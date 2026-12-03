import { AboutIntro } from "@/components/sections/home/AboutIntro";
import { ContactSection } from "@/components/sections/home/ContactSection";
import { ExpertiseSection } from "@/components/sections/home/ExpertiseSection";
import { Hero } from "@/components/sections/home/Hero";
import { ProcessSection } from "@/components/sections/home/ProcessSection";
import { getSelectedWork, SelectedWork } from "@/components/sections/home/SelectedWork";
import { createPageMetadata } from "@/lib/metadata";
import { JsonLd, websiteJsonLd } from "@/lib/seo/jsonld";

export const metadata = createPageMetadata({ path: "/" });

/**
 * Home: hero (00), then numbered sections. Numbers are computed from the
 * sections actually rendered, so hiding Selected Work (no published projects
 * yet) never leaves a gap in the sequence.
 */
export default function HomePage() {
  const sections = [
    "about",
    getSelectedWork().length > 0 ? "work" : null,
    "process",
    "expertise",
    "contact",
  ].filter((id): id is string => id !== null);
  const indexOf = (id: string) => String(sections.indexOf(id) + 1).padStart(2, "0");

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <Hero />
      <AboutIntro index={indexOf("about")} />
      {sections.includes("work") && <SelectedWork index={indexOf("work")} />}
      <ProcessSection index={indexOf("process")} />
      <ExpertiseSection index={indexOf("expertise")} />
      <ContactSection index={indexOf("contact")} />
    </>
  );
}
