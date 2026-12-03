import { siteConfig } from "@/config/site";
import { heroCopy } from "@/content/home";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/card";

/** Default sharing card for every page without its own (Phase 18). */
export const alt = `${siteConfig.name}: ${heroCopy.idea} ${heroCopy.outcome}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgCard({
    eyebrow: siteConfig.identity,
    idea: heroCopy.idea,
    title: heroCopy.outcome,
    body: heroCopy.statement,
  });
}
