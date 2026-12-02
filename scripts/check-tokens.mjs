#!/usr/bin/env node
/**
 * Token guard (DESIGN_SYSTEM §1.1).
 *
 * tokens.css clears Tailwind's default theme, so default-scale utilities such
 * as `max-w-md`, `text-xl`, `rounded-lg` or `bg-gray-800` silently compile to
 * nothing. This script fails the build when source code uses one.
 *
 * Usage: node scripts/check-tokens.mjs  (part of `npm run check`)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const SRC = join(ROOT, "src");

const palette =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";

const RULES = [
  {
    name: "default container size",
    re: /\b(?:max-w|min-w|w)-(?:3xs|2xs|xs|sm|md|lg|xl|[2-7]xl|prose)\b/g,
  },
  { name: "default text size", re: /\btext-(?:xs|sm|base|lg|xl|[2-9]xl)\b/g },
  { name: "default radius", re: /\brounded(?:-[trblse]{1,2})?-(?:xs|sm|md|lg|xl|[2-4]xl|full)\b/g },
  {
    name: "shadow / blur (not in system)",
    re: /\b(?:shadow|drop-shadow|backdrop-blur|blur)(?:-[a-z0-9]+)?\b(?=["'\s`])/g,
  },
  {
    name: "default palette color",
    re: new RegExp(`\\b[a-z-]+-(?:${palette})-(?:50|[1-9]00|950)\\b`, "g"),
  },
  { name: "black / white", re: /\b(?:bg|text|border|fill|stroke|from|to|via)-(?:black|white)\b/g },
  {
    name: "default easing",
    re: /\bease-(?:linear|in|out|in-out)\b(?!-)/g,
    allow: /ease-(?:out|in-out)\b/,
  },
];

// Palette rule would flag our own `lime-400` / `blue-400` tokens; those are allowed.
const OWN_PALETTE = /-(?:lime|blue)-(?:300|400|600|700)\b|-(?:coral|amber)-400\b/;

function* files(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(tsx?|mdx?)$/.test(entry)) yield path;
  }
}

let problems = 0;
for (const file of files(SRC)) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      for (const match of line.matchAll(rule.re)) {
        const token = match[0];
        if (rule.name === "default palette color" && OWN_PALETTE.test(token)) continue;
        if (rule.allow?.test(token)) continue;
        problems++;
        console.error(`${relative(ROOT, file)}:${i + 1}  ${token}  (${rule.name})`);
      }
    }
  });
}

if (problems) {
  console.error(
    `\n✗ ${problems} utility class(es) outside the design system. Use tokens from src/styles/tokens.css.`,
  );
  process.exit(1);
}
// eslint-disable-next-line no-console -- CLI output
console.log("✓ token guard: no default-theme utilities found");
