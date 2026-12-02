import "@/styles/globals.css";

import { type Viewport } from "next";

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
      <body className="min-h-dvh bg-bg text-fg">
        <SkipLink />
        <main id={MAIN_CONTENT_ID} tabIndex={-1} className="outline-none">
          {children}
        </main>
      </body>
    </html>
  );
}
