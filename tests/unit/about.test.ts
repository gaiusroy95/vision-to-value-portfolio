import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { type Profile } from "@/content/profile";
import { draft, verified } from "@/lib/content/fields";

/**
 * About model (Phase 14): confirmed facts only, sections hidden when content
 * is missing, résumé and portrait only when real files exist.
 */

async function load(env: "production" | "development") {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", env);
  const about = await import("@/lib/content/about");
  const { profile } = await import("@/content/profile");
  return { ...about, profile };
}

afterEach(() => vi.unstubAllEnvs());

const withProfile = (base: Profile, patch: Partial<Record<keyof Profile, unknown>>) =>
  ({ ...base, ...patch }) as Profile;

describe("buildAboutModel with today's profile", () => {
  it("shows only the identity and philosophy in production; every personal section is hidden", async () => {
    const { buildAboutModel } = await load("production");
    const model = buildAboutModel(undefined, () => ({ bytes: 1000 }));
    expect(model.identity).toBe("Software, AI & Digital Product Engineer");
    expect(model.philosophy).toBe("Great ideas deserve great execution.");
    expect(model).toMatchObject({
      name: undefined,
      shortBio: undefined,
      introduction: undefined,
      portrait: undefined,
      facts: [],
      experience: [],
      education: [],
      collaboration: undefined,
      careerDirection: undefined,
      availability: null,
      engagement: undefined,
      resume: undefined,
    });
  });
});

describe("buildAboutModel with configured content", () => {
  it("never shows drafts in production, but shows them marked in development", async () => {
    for (const env of ["production", "development"] as const) {
      const { buildAboutModel, profile } = await load(env);
      const model = buildAboutModel(
        withProfile(profile, {
          fullName: draft("Draft Name"),
          location: draft("Somewhere"),
          experience: [draft({ organization: "Org", role: "Role", start: "2020-01" })],
        }),
      );
      if (env === "production") {
        expect(model.name).toBeUndefined();
        expect(model.facts).toEqual([]);
        expect(model.experience).toEqual([]);
      } else {
        expect(model.name).toEqual({ value: "Draft Name", isDraft: true });
        expect(model.facts[0]).toMatchObject({ term: "Based in", isDraft: true });
        expect(model.experience[0]).toMatchObject({ isDraft: true });
      }
    }
  });

  it("orders the timeline current role first, then by end date, and validates links", async () => {
    const { buildAboutModel, profile } = await load("production");
    const model = buildAboutModel(
      withProfile(profile, {
        experience: [
          verified({ organization: "A", role: "Engineer", start: "2018-02", end: "2020-06" }),
          verified({
            organization: "B",
            role: "Lead",
            start: "2022-03",
            href: "https://www.w3.org",
          }),
          verified({
            organization: "C",
            role: "Developer",
            start: "2020-07",
            end: "2022-02",
            href: "javascript:alert(1)",
          }),
        ],
        yearsOfExperience: verified(6),
        education: [verified({ institution: "Uni", qualification: "BSc", year: 2017 })],
      }),
    );
    expect(model.experience.map((e) => e.organization)).toEqual(["B", "C", "A"]);
    expect(model.experience[0]).toMatchObject({
      period: "Mar 2022 – Present",
      link: "https://www.w3.org",
    });
    expect(model.experience[1]!.link).toBeUndefined(); // unsafe link dropped
    expect(model.facts).toEqual([
      { term: "Experience", detail: "6 years building software", isDraft: false },
    ]);
    expect(model.education).toHaveLength(1);
  });

  it("shows the résumé and portrait only when verified AND the file exists", async () => {
    const { buildAboutModel, profile } = await load("production");
    const configured = withProfile(profile, {
      cvFile: verified("/resume.pdf"),
      portrait: verified({ src: "/portrait.jpg", alt: "Portrait", width: 1200, height: 1500 }),
    });
    const missing = buildAboutModel(configured, () => null);
    expect(missing.resume).toBeUndefined();
    expect(missing.portrait).toBeUndefined();

    const present = buildAboutModel(configured, () => ({ bytes: 210_000 }));
    expect(present.resume).toEqual({
      value: { href: "/resume.pdf", size: "205 KB" },
      isDraft: false,
    });
    expect(present.portrait?.value.src).toBe("/portrait.jpg");

    const unverified = buildAboutModel(
      withProfile(profile, { cvFile: draft("/resume.pdf") }),
      () => ({ bytes: 1 }),
    );
    expect(unverified.resume).toBeUndefined();
  });

  it("splits the introduction into paragraphs", async () => {
    const { buildAboutModel, profile } = await load("production");
    const model = buildAboutModel(
      withProfile(profile, { longBio: verified("First paragraph.\n\nSecond one.") }),
    );
    expect(model.introduction?.value).toEqual(["First paragraph.", "Second one."]);
  });
});

describe("strengthsFromEvidence", () => {
  it("lists only capabilities demonstrated by published projects, with links", async () => {
    const { strengthsFromEvidence } = await load("production");
    const { projects } = await import("@/content/projects");
    const published = new Set(
      projects
        .filter((p) => p.publication === "verified" && p.status === "completed")
        .map((p) => `/work/${p.slug}`),
    );
    const { strengths, technologies, projectCount } = strengthsFromEvidence();
    expect(projectCount).toBe(published.size);
    expect(strengths.length).toBeGreaterThan(0);
    for (const s of strengths) {
      expect(s.evidence.length).toBeGreaterThan(0);
      for (const e of s.evidence) expect(published.has(e.href), e.href).toBe(true);
    }
    // Technologies come only from project records; the most used ones appear in every project.
    const everywhere = technologies.filter((t) => t.count === projectCount).map((t) => t.name);
    expect(everywhere).toEqual(expect.arrayContaining(["Next.js", "TypeScript"]));
  });
});

describe("publicFile", () => {
  const dir = path.join(process.cwd(), "public", "__test__");
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("accepts real files with allowed extensions inside /public only", async () => {
    vi.resetModules();
    const { publicFile } = await import("@/lib/server/public-files");
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "cv.pdf"), "%PDF-1.4 test");
    writeFileSync(path.join(dir, "empty.pdf"), "");
    expect(publicFile("/__test__/cv.pdf", [".pdf"])).toMatchObject({ href: "/__test__/cv.pdf" });
    expect(publicFile("/__test__/missing.pdf", [".pdf"])).toBeNull();
    expect(publicFile("/__test__/empty.pdf", [".pdf"])).toBeNull();
    expect(publicFile("/__test__/cv.pdf", [".jpg"])).toBeNull();
    expect(publicFile("/../package.json", [".json"])).toBeNull();
    expect(publicFile("https://evil.example/cv.pdf", [".pdf"])).toBeNull();
    expect(publicFile("/__test__", [".pdf"])).toBeNull();
  });
});
