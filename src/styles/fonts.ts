import localFont from "next/font/local";

/**
 * Brand typefaces (DESIGN_SYSTEM §3.1, ADR 0002), self-hosted from the
 * version-pinned @fontsource-variable packages (OFL-1.1). Builds never depend
 * on a third-party font CDN being reachable.
 *
 * Variable fonts: one file per family covers every weight. Latin subset only
 * (English site); add the `latin-ext` files if a second locale requires it.
 */
export const spaceGrotesk = localFont({
  src: "../../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  weight: "300 700",
  variable: "--font-space-grotesk",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const jetbrainsMono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800",
  variable: "--font-jetbrains-mono",
  display: "swap",
  preload: false,
  // Not preloaded (keeps the critical path to two fonts), so the fallback is
  // visible on first paint. JetBrains Mono advances 0.6em per glyph, like the
  // system monospace faces below; next/font's default Arial-adjusted fallback
  // is proportional and made mono labels (e.g. the /work filters) wrap, then
  // jump when the font arrived (CLS 0.22 measured, Phase 18). A monospace
  // fallback keeps line widths identical before and after the swap.
  adjustFontFallback: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "Courier New", "monospace"],
});
