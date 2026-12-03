#!/usr/bin/env node
/**
 * Re-captures project cover screenshots from the RUNNING site (see
 * docs/USER_GUIDE.md → "Replace screenshots").
 *
 *   npm run build:e2e && npm run start        # in one terminal (demo mode even if .env has keys)
 *   npm run capture:covers                    # in another (default http://localhost:3000)
 *   npm run capture:covers -- http://localhost:3210 cortex orbit   # base URL + selected slugs
 *
 * Writes public/work/<slug>/cover.png and prints the width and height to
 * copy into `media.cover` in src/content/projects.ts. Each cover shows the
 * real demo in an honest state (demo mode, sample data); captions in
 * projects.ts must keep saying so.
 *
 * Uses the locally installed Google Chrome, like the e2e tests.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "@playwright/test";

const [baseArg, ...slugArgs] = process.argv.slice(2);
const base = (baseArg && /^https?:\/\//.test(baseArg) ? baseArg : "http://localhost:3000").replace(
  /\/$/,
  "",
);
const requested = baseArg && !/^https?:\/\//.test(baseArg) ? [baseArg, ...slugArgs] : slugArgs;

/**
 * Document-coordinate clip of an element, cropped from its top to a ratio
 * (16:10 by default). The site header (#top) and skip link are hidden so they never overlap.
 */
async function clipOf(page, locator, ratio = 10 / 16) {
  await page.addStyleTag({
    content: "#top, a[href='#main-content'] { visibility: hidden !important; }",
  });
  const r = await locator.evaluate((el) => {
    const b = el.getBoundingClientRect();
    return {
      x: b.left + window.scrollX,
      y: b.top + window.scrollY,
      width: b.width,
      height: b.height,
    };
  });
  const width = Math.round(r.width);
  return {
    x: Math.round(r.x),
    y: Math.round(r.y),
    width,
    height: Math.min(Math.round(r.height), Math.round(width * ratio)),
  };
}

const captures = {
  async cortex(page) {
    await page.goto(`${base}/lab/cortex`);
    await page.locator("[data-ready]").waitFor();
    await page.getByRole("button", { name: "Who can approve a refund of 400 euros?" }).click();
    await page.getByRole("article", { name: /Answer to: Who can approve a refund/ }).waitFor();
    await page.waitForTimeout(2500);
    return page.locator("[data-ready]");
  },
  async flowpilot(page) {
    await page.goto(`${base}/lab/flowpilot`);
    await page.locator("[data-ready]").waitFor();
    await page.getByRole("button", { name: "Run workflow" }).click();
    await page
      .getByRole("status")
      .filter({ hasText: /Run succeeded/ })
      .waitFor();
    return page.locator("[data-ready]");
  },
  async maison(page) {
    await page.goto(`${base}/lab/maison`);
    await page.waitForTimeout(1500);
    return page.locator('[data-product="maison"]').first();
  },
  async orbit(page) {
    await page.goto(`${base}/lab/orbit`);
    await page.waitForTimeout(1500);
    return page.locator('[data-product="orbit"]').first();
  },
  async pulse(page) {
    await page.goto(`${base}/lab/pulse`);
    await page.waitForTimeout(6000); // let the simulation and the real ping settle
    return page.locator("main div.flex.flex-col.gap-6").first();
  },
  async colophon(page) {
    await page.goto(`${base}/`);
    await page.waitForTimeout(2500);
    return null; // whole viewport
  },
};

const browser = await chromium.launch({ channel: "chrome" });
const desktop = await browser.newContext({
  viewport: { width: 1600, height: 1000 },
  reducedMotion: "reduce",
});
const page = await desktop.newPage();

const slugs = requested.length ? requested : [...Object.keys(captures), "finora"];
for (const slug of slugs) {
  const dir = join("public", "work", slug);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "cover.png");

  if (slug === "finora") {
    // Phone-first app: captured at phone size, shown with fit: "contain".
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const p = await phone.newPage();
    await p.goto(`${base}/lab/finora`);
    await p.waitForTimeout(1500);
    const clip = await clipOf(p, p.locator('[data-product="finora"]').first(), 760 / 390);
    await p.screenshot({ path: file, clip, fullPage: true });
    console.log(`finora     → ${file}  ${clip.width * 2}×${clip.height * 2}  (fit: "contain")`);
    await phone.close();
    continue;
  }

  const capture = captures[slug];
  if (!capture) {
    console.warn(`skip ${slug}: no capture recipe (add one in scripts/capture-covers.mjs)`);
    continue;
  }
  const target = await capture(page);
  if (target) {
    const clip = await clipOf(page, target);
    await page.screenshot({ path: file, clip, fullPage: true });
    console.log(`${slug.padEnd(10)} → ${file}  ${clip.width}×${clip.height}`);
  } else {
    await page.screenshot({ path: file });
    console.log(`${slug.padEnd(10)} → ${file}  1600×1000`);
  }
}

await browser.close();
console.log("\nUpdate src, width and height of each media.cover in src/content/projects.ts.");
