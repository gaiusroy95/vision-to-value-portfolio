import "@/styles/globals.css";

import { type Viewport } from "next";
import { IBM_Plex_Mono, Newsreader, Schibsted_Grotesk } from "next/font/google";

import { MAIN_CONTENT_ID, SkipLink } from "@/components/layout/SkipLink";
import { siteConfig } from "@/config/site";
import { rootMetadata } from "@/lib/metadata";
import { cn } from "@/lib/utils/cn";

// Fonts are downloaded at build time and self-hosted by next/font (DESIGN_SYSTEM §3.1).
const newsreader = Newsreader({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const schibsted = Schibsted_Grotesk({
  subsets: ["latin", "latin-ext"],
  variable: "--font-schibsted",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
  preload: false,
});

export const metadata = rootMetadata;

export const viewport: Viewport = {
  themeColor: siteConfig.themeColor,
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={siteConfig.lang}
      className={cn(newsreader.variable, schibsted.variable, plexMono.variable)}
    >
      <body className="min-h-dvh bg-bg text-fg">
        <SkipLink />
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className="outline-none">
          {children}
        </main>
      </body>
    </html>
  );
}
