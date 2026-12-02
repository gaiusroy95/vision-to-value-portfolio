import { type MetadataRoute } from "next";

import { env } from "@/config/env";
import { liveRoutes } from "@/config/navigation";

export default function sitemap(): MetadataRoute.Sitemap {
  return liveRoutes.map((path) => ({
    url: `${env.siteUrl}${path === "/" ? "" : path}`,
  }));
}
