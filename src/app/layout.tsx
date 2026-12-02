import "@/styles/globals.css";

import { type Viewport } from "next";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MAIN_CONTENT_ID, SkipLink } from "@/components/layout/SkipLink";
import { siteConfig } from "@/config/site";
import { rootMetadata } from "@/lib/metadata";
import { cn } from "@/lib/utils/cn";
import { inter, jetbrainsMono, spaceGrotesk } from "@/styles/fonts";

export const metadata = rootMetadata;

export const viewport: Viewport = {
  themeColor: siteConfig.themeColor,
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={siteConfig.lang}
      className={cn(spaceGrotesk.variable, inter.variable, jetbrainsMono.variable)}
    >
      <body className="flex min-h-dvh flex-col bg-bg text-fg">
        <SkipLink />
        <SiteHeader />
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
