import { type MetadataRoute } from "next";

import { env } from "@/config/env";
import { getRouteStatus, liveRoutes, routes } from "@/config/navigation";
import { getPublishedExperiments } from "@/content/lab";
import { getRoutableProjects, isDraft } from "@/lib/content/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = liveRoutes.map((path) => `${env.siteUrl}${path === "/" ? "" : path}`);
  // Case studies join the sitemap once /work itself is live; never drafts.
  const caseStudies =
    getRouteStatus(routes.work) === "live"
      ? getRoutableProjects()
          .filter((project) => !isDraft(project))
          .map((project) => `${env.siteUrl}${routes.work}/${project.slug}`)
      : [];
  // Published Lab exhibits join once /lab itself is live.
  const exhibits =
    getRouteStatus(routes.lab) === "live"
      ? getPublishedExperiments().map((e) => `${env.siteUrl}${routes.lab}/${e.slug}`)
      : [];
  return [...pages, ...caseStudies, ...exhibits].map((url) => ({ url }));
}
