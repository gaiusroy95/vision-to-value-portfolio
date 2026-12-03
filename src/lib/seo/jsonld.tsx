import { routes } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { kindLabels } from "@/content/work";
import { type Project } from "@/types/content";

/**
 * Structured data (Phase 18). Only verified, public facts: the brand, the
 * site, and published work. No Person entity: the owner's name and personal
 * details are not verified (CONTENT_STRATEGY §6.1), so none is claimed.
 */

type Json = Record<string, unknown>;

const abs = (path: string) => `${siteConfig.url}${path === "/" ? "" : path}`;

/**
 * Serialises JSON-LD safely inside a <script>: "<" is escaped so no value can
 * close the script element. (The escape must reach the output as the six
 * characters <, hence the double backslash in source.)
 */
export function JsonLd({ data }: { data: Json | Json[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export const websiteJsonLd = (): Json => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: siteConfig.name,
  url: abs("/"),
  description: siteConfig.description,
  inLanguage: siteConfig.locale.replace("_", "-"),
});

export const breadcrumbJsonLd = (trail: { name: string; path: string }[]): Json => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: trail.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: abs(item.path),
  })),
});

export const projectJsonLd = (project: Project): Json => ({
  "@context": "https://schema.org",
  "@type": "CreativeWork",
  name: project.name,
  description: project.tagline,
  url: abs(`${routes.work}/${project.slug}`),
  genre: kindLabels[project.kind],
  keywords: project.stack.join(", "),
  creativeWorkStatus: project.status,
  ...(project.year ? { dateCreated: String(project.year) } : {}),
  ...(project.media.cover ? { image: abs(project.media.cover.src) } : {}),
  isPartOf: { "@type": "WebSite", name: siteConfig.name, url: abs("/") },
});
