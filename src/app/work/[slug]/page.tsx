import { notFound } from "next/navigation";

import { CaseStudy } from "@/components/sections/work/CaseStudy";
import { categoryLabel } from "@/content/work";
import { routes } from "@/config/navigation";
import { allProjectSlugs, getProject, isDraft, isRoutable } from "@/lib/content/projects";
import { createPageMetadata } from "@/lib/metadata";
import { breadcrumbJsonLd, JsonLd, projectJsonLd } from "@/lib/seo/jsonld";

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
    title: `${project.name} case study`,
    description: project.tagline,
    path: `${routes.work}/${project.slug}`,
    noIndex: isDraft(project),
  });
  const card = {
    url: `${routes.work}/${project.slug}/opengraph-image`,
    width: 1200,
    height: 630,
    alt: `${project.name} case study: ${project.tagline}`,
  };
  return {
    ...base,
    keywords: [...project.categories.map(categoryLabel), ...project.stack],
    // Config-based images take precedence over the colocated opengraph-image
    // file, so the project's own card is named explicitly.
    openGraph: { ...base.openGraph, type: "article" as const, images: [card] },
    twitter: { ...base.twitter, images: [card] },
  };
}

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const project = await resolve(params);
  if (!project) notFound();

  // Structured data for verified work only (no drafts).
  const jsonLd = isDraft(project)
    ? null
    : [
        projectJsonLd(project),
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Work", path: routes.work },
          { name: project.name, path: `${routes.work}/${project.slug}` },
        ]),
      ];

  return (
    <>
      {jsonLd && <JsonLd data={jsonLd} />}
      <CaseStudy project={project} />
    </>
  );
}
