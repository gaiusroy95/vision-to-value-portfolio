import { type Metadata } from "next";

import { env } from "@/config/env";
import { siteConfig } from "@/config/site";

interface PageMetadataInput {
  title?: string;
  description?: string;
  /** Path relative to the site root, e.g. "/work". */
  path?: string;
  noIndex?: boolean;
}

/** Root metadata shared by every route (layout.tsx). */
export const rootMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — ${siteConfig.identity}`,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    url: "/",
    title: siteConfig.name,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
  },
  robots: env.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
  formatDetection: { email: false, telephone: false, address: false },
};

/** Per-page metadata helper — keeps canonical + OG URLs consistent. */
export function createPageMetadata({
  title,
  description = siteConfig.description,
  path = "/",
  noIndex = false,
}: PageMetadataInput): Metadata {
  return {
    // Only set when provided: an explicit `undefined` would erase the root default title.
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: { title: title ?? siteConfig.name, description, url: path },
    twitter: { title: title ?? siteConfig.name, description },
    ...(noIndex || !env.allowIndexing ? { robots: { index: false, follow: false } } : {}),
  };
}
