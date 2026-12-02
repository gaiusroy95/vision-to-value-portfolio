import { afterEach, describe, expect, it, vi } from "vitest";

/** Visibility rules must hold in production: drafts never appear, unfinished work never in the gallery. */
async function loadProduction() {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  return import("@/lib/content/projects");
}

afterEach(() => vi.unstubAllEnvs());

describe("project visibility in production", () => {
  it("shows only verified, completed work in the gallery", async () => {
    const { getGalleryProjects } = await loadProduction();
    const gallery = getGalleryProjects();
    expect(gallery.length).toBeGreaterThan(0);
    for (const project of gallery) {
      expect(project.publication).toBe("verified");
      expect(project.status).toBe("completed");
    }
  });

  it("never routes drafts or planned concepts", async () => {
    const { getRoutableProjects } = await loadProduction();
    for (const project of getRoutableProjects()) {
      expect(project.publication).toBe("verified");
      expect(project.status).not.toBe("planned");
    }
  });

  it("publishes Cortex with its demo link and sourced results", async () => {
    const { getProject, isRoutable } = await loadProduction();
    const cortex = getProject("cortex");
    expect(cortex && isRoutable(cortex)).toBe(true);
    expect(cortex?.links.lab).toBe("/lab/cortex");
    for (const result of cortex?.results ?? []) expect(result.source.length).toBeGreaterThan(10);
  });

  it("filters the gallery by category", async () => {
    const { getGalleryProjects } = await loadProduction();
    expect(getGalleryProjects("ai").every((p) => p.categories.includes("ai"))).toBe(true);
    expect(getGalleryProjects("mobile").map((p) => p.slug)).toEqual(["finora"]);
    expect(getGalleryProjects("infrastructure").map((p) => p.slug)).toEqual(["pulse"]);
    // The colophon (this site) is still in progress, so no interactive work is shown yet.
    expect(getGalleryProjects("interactive")).toEqual([]);
  });
});
