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

const JS_FLAG_SCRIPT = "document.documentElement.dataset.js='';";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={siteConfig.lang}
      className={cn(spaceGrotesk.variable, inter.variable, jetbrainsMono.variable)}
      // `data-js` is set by the inline script below before hydration.
      suppressHydrationWarning
    >
      <head>
        {/* Marks JS availability before first paint, so progressive-enhancement
            styles (e.g. hero art) never flash. Keep in sync with the CSP hash. */}
        <script dangerouslySetInnerHTML={{ __html: JS_FLAG_SCRIPT }} />
      </head>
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
