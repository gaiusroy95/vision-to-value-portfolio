import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { getProject } from "@/lib/content/projects";
import { breadcrumbJsonLd, JsonLd, projectJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";

describe("structured data", () => {
  it("escapes '<' so no value can close the script element", () => {
    const html = renderToStaticMarkup(
      JsonLd({ data: { "@type": "Thing", name: "</script><script>alert(1)</script>" } }),
    );
    expect(html).not.toContain("</script><script>");
    expect(html).toContain("\\u003c/script>");
    // Still valid JSON once the browser reads the script text.
    const body = html.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
    expect(JSON.parse(body).name).toBe("</script><script>alert(1)</script>");
  });

  it("describes the site without claiming a person", () => {
    const site = websiteJsonLd();
    expect(site["@type"]).toBe("WebSite");
    expect(JSON.stringify(site)).not.toMatch(/"Person"|"author"|"founder"|"alumniOf"/);
  });

  it("describes verified work from project data only", () => {
    const project = getProject("cortex")!;
    const ld = projectJsonLd(project);
    expect(ld).toMatchObject({
      "@type": "CreativeWork",
      name: "Cortex",
      description: project.tagline,
      genre: "Personal demonstration",
      creativeWorkStatus: "completed",
    });
    expect(String(ld.url)).toMatch(/\/work\/cortex$/);
    expect(String(ld.image)).toMatch(/\/work\/cortex\/cover\.webp$/);
    expect(JSON.stringify(ld)).not.toMatch(/"Person"|"client"|"award"|"aggregateRating"/);
  });

  it("numbers breadcrumb positions from 1 with absolute URLs", () => {
    const crumbs = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Lab", path: "/lab" },
    ]) as { itemListElement: { position: number; item: string }[] };
    expect(crumbs.itemListElement.map((i) => i.position)).toEqual([1, 2]);
    expect(crumbs.itemListElement[1]!.item).toMatch(/^https?:\/\/.+\/lab$/);
    expect(crumbs.itemListElement[0]!.item).not.toMatch(/\/$/);
  });
});
