import { env } from "@/config/env";

/**
 * Brand-level configuration. Only verified facts (CONTENT_STRATEGY.md §6.1)
 * and approved brand copy belong here. Personal facts live in
 * src/content/profile.ts as draft/verified fields.
 */
export const siteConfig = {
  name: "From Vision to Value",
  shortName: "Vision to Value",
  identity: "Software, AI & Digital Product Engineer",
  tagline: "From vision to value.",
  description:
    "Software, AI & digital product engineering: turning business problems and ideas into reliable, intelligent digital products.",
  url: env.siteUrl,
  locale: "en_US",
  lang: "en",
  themeColor: "#101114",
} as const;

export type SiteConfig = typeof siteConfig;
