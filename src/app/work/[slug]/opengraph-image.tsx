import { categoryLabel, kindLabels } from "@/content/work";
import { allProjectSlugs, getProject, isDraft, isRoutable } from "@/lib/content/projects";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og/card";

/**
 * Case-study sharing card: the project's verified name, tagline, kind and
 * categories only. Draft or unroutable projects fall back to a neutral card.
 */
export const alt = "Case study sharing card";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return allProjectSlugs().map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project || !isRoutable(project) || isDraft(project)) {
    return renderOgCard({ eyebrow: "Case study", title: "From Vision to Value" });
  }
  return renderOgCard({
    eyebrow: [
      `Case study · ${kindLabels[project.kind]}`,
      ...project.categories.map(categoryLabel),
    ].join(" · "),
    title: project.name,
    body: project.tagline,
  });
}
