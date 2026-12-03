import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

/**
 * Social sharing cards (Phase 18). Rendered at build time by the
 * `opengraph-image` routes with the brand typefaces (static instances of the
 * same OFL fonts the site ships, in src/assets/og-fonts).
 *
 * Colors are read from src/styles/tokens.css so the cards never drift from
 * the design system: Satori can't resolve CSS variables, so the raw palette
 * tokens are parsed here instead of being copied into code.
 */

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const root = process.cwd();
const tokensCss = readFileSync(join(root, "src/styles/tokens.css"), "utf8");

function token(name: string): string {
  const match = tokensCss.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})`));
  if (!match?.[1]) throw new Error(`OG card: palette token --${name} not found in tokens.css`);
  return match[1];
}

const palette = {
  bg: token("color-obsidian-950"),
  fg: token("color-ivory-100"),
  muted: token("color-ivory-300"),
  subtle: token("color-ivory-500"),
  border: token("color-graphite-700"),
  value: token("color-lime-400"),
};

const font = (file: string) => readFileSync(join(root, "src/assets/og-fonts", file));
const fonts = [
  { name: "Space Grotesk", data: font("SpaceGrotesk-Light.ttf"), weight: 300 as const },
  { name: "Space Grotesk", data: font("SpaceGrotesk-Medium.ttf"), weight: 500 as const },
  { name: "JetBrains Mono", data: font("JetBrainsMono-Medium.ttf"), weight: 500 as const },
];

export interface OgCardInput {
  /** Mono metadata line, e.g. "Case study · AI · SaaS". */
  eyebrow: string;
  /** Light, muted first line (the idea). Optional. */
  idea?: string;
  /** Medium, full-ivory line (the outcome / title). */
  title: string;
  /** One supporting sentence. */
  body?: string;
}

/** The card: eyebrow, transformation headline, one line of support, brand + Value Node. */
export function renderOgCard({ eyebrow, idea, title, body }: OgCardInput) {
  const long = title.length > 28;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: palette.bg,
        color: palette.fg,
        padding: "64px 72px",
        fontFamily: "Space Grotesk",
      }}
    >
      <div
        style={{
          display: "flex",
          fontFamily: "JetBrains Mono",
          fontSize: 22,
          letterSpacing: 2,
          textTransform: "uppercase",
          color: palette.subtle,
        }}
      >
        {eyebrow}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.02 }}>
          {idea && (
            <span style={{ fontSize: 84, fontWeight: 300, color: palette.muted }}>{idea}</span>
          )}
          <span style={{ fontSize: long ? 72 : 96, fontWeight: 500, letterSpacing: -2 }}>
            {title}
          </span>
        </div>
        {body && (
          <span style={{ fontSize: 30, fontWeight: 300, color: palette.muted, maxWidth: 940 }}>
            {body}
          </span>
        )}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: `1px solid ${palette.border}`,
          paddingTop: 28,
        }}
      >
        <div style={{ display: "flex", fontSize: 30 }}>
          <span style={{ fontWeight: 300, color: palette.muted }}>From Vision&nbsp;</span>
          <span style={{ fontWeight: 500 }}>to Value</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* The identity appears once: skipped here when it is the eyebrow. */}
          {eyebrow !== siteConfig.identity && (
            <span
              style={{
                fontFamily: "JetBrains Mono",
                fontSize: 20,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: palette.subtle,
              }}
            >
              {siteConfig.identity}
            </span>
          )}
          {/* The Value Node: the one lime mark. */}
          <div style={{ width: 22, height: 22, background: palette.value }} />
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts },
  );
}
