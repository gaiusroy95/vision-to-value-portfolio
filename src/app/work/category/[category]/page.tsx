import { notFound } from "next/navigation";

import { WorkIndex } from "@/components/sections/work/WorkIndex";
import { categories } from "@/content/work";
import { getRouteStatus, routes } from "@/config/navigation";
import { getGalleryProjects } from "@/lib/content/projects";
import { createPageMetadata } from "@/lib/metadata";
import { type ProjectCategory } from "@/types/content";

const findCategory = (id: string) => categories.find((category) => category.id === id);

/**
 * Fully static, including unknown params: the first request for an unlisted
 * path waits for the complete render, so notFound() returns a real 404
 * instead of a 200 streamed shell (cacheComponents + Partial Prefetching).
 */
export const ensureStatic = "navigation";

/** Every category is prerendered, so filtering works without JavaScript. */
export function generateStaticParams() {
  return categories.map((category) => ({ category: category.id }));
}

export async function generateMetadata({ params }: PageProps<"/work/category/[category]">) {
  const { category } = await params;
  const found = findCategory(category);
  if (!found) return {};
  return createPageMetadata({
    title: `${found.label} work`,
    description: found.description,
    path: `${routes.work}/category/${found.id}`,
    // Thin pages stay out of search until they contain published work.
    noIndex: getRouteStatus(routes.work) !== "live" || getGalleryProjects(found.id).length === 0,
  });
}

export default async function WorkCategoryPage({ params }: PageProps<"/work/category/[category]">) {
  const { category } = await params;
  if (!findCategory(category)) notFound();
  return <WorkIndex category={category as ProjectCategory} />;
}
