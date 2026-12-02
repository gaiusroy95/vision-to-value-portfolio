import { notFound } from "next/navigation";

import { CaseStudy } from "@/components/sections/work/CaseStudy";
import { categoryLabel, kindLabels } from "@/content/work";
import { routes } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { allProjectSlugs, getProject, isDraft, isRoutable } from "@/lib/content/projects";
import { createPageMetadata } from "@/lib/metadata";

/**
 * Fully static, including unknown params: the first request for an unlisted
 * path waits for the complete render, so notFound() returns a real 404
 * instead of a 200 streamed shell (cacheComponents + Partial Prefetching).
 */
export const ensureStatic = "navigation";

/**
 * Every defined slug is listed (cacheComponents requires at least one).
 * Records that are not routable in this environment — drafts in production,
 * planned concepts — resolve to notFound(), as do unknown slugs.
 */
export function generateStaticParams() {
  return allProjectSlugs().map((slug) => ({ slug }));
}

async function resolve(params: PageProps<"/work/[slug]">["params"]) {
  const { slug } = await params;
  const project = getProject(slug);
  return project && isRoutable(project) ? project : undefined;
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const project = await resolve(params);
  if (!project) return {};
  const base = createPageMetadata({
    title: project.name,
    description: project.tagline,
    path: `${routes.work}/${project.slug}`,
    noIndex: isDraft(project),
  });
  return {
    ...base,
    keywords: [...project.categories.map(categoryLabel), ...project.stack],
    openGraph: { ...base.openGraph, type: "article" as const },
  };
}

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const project = await resolve(params);
  if (!project) notFound();

  // Structured data for verified work only.
  const jsonLd = isDraft(project)
    ? null
    : {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.name,
        description: project.tagline,
        url: `${siteConfig.url}${routes.work}/${project.slug}`,
        genre: kindLabels[project.kind],
        keywords: project.stack.join(", "),
        creativeWorkStatus: project.status,
        ...(project.year ? { dateCreated: String(project.year) } : {}),
      };

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }}
        />
      )}
      <CaseStudy project={project} />
    </>
  );
}
