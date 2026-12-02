import { describe, expect, it } from "vitest";

import { objectives } from "@/content/expertise";
import { getPublishedExperiments } from "@/content/lab";
import { processStages } from "@/content/process";
import { projects } from "@/content/projects";
import { buildChallenges } from "@/features/process/engine/challenges";
import { MARKS, stageLayout, VIEW } from "@/features/process/engine/layout";

const verified = new Set(
  projects
    .filter((p) => p.publication === "verified" && p.status === "completed")
    .map((p) => p.slug),
);

describe("process stages", () => {
  it("are the five stages in order, mapped onto the Fidelity Scale", () => {
    expect(processStages.map((s) => [s.index, s.name, s.fidelity])).toEqual([
      ["01", "Vision", "F0"],
      ["02", "Blueprint", "F1"],
      ["03", "Build", "F2"],
      ["04", "Launch", "F2"],
      ["05", "Value", "F3"],
    ]);
  });

  it("have deliverables, decisions, a gate and at least one real example each", () => {
    for (const stage of processStages) {
      expect(stage.activities.length, stage.id).toBeGreaterThanOrEqual(3);
      expect(stage.deliverables.length, stage.id).toBeGreaterThanOrEqual(3);
      expect(stage.decisions.length, stage.id).toBeGreaterThanOrEqual(2);
      expect(stage.gate.length).toBeGreaterThan(20);
      expect(stage.examples.length, stage.id).toBeGreaterThanOrEqual(1);
    }
  });

  it("only cite verified, completed projects, linked to an existing case-study section", () => {
    for (const example of processStages.flatMap((s) => s.examples)) {
      expect(verified.has(example.project), example.title).toBe(true);
      expect(example.href).toMatch(
        new RegExp(`^/work/${example.project}#(context|approach|build|value)$`),
      );
    }
  });

  it("make no ROI, guarantee or duration claims", () => {
    const text = JSON.stringify(processStages).toLowerCase();
    for (const banned of [
      "roi",
      "guarantee",
      "% increase",
      "revenue",
      "weeks",
      "days to",
      "saves you",
    ]) {
      expect(text.includes(banned), banned).toBe(false);
    }
  });
});

describe("Resolution visualisation layouts", () => {
  it("keeps the same 16 marks inside the view in every stage", () => {
    for (const stage of processStages) {
      const { marks } = stageLayout(stage.id);
      expect(marks, stage.id).toHaveLength(MARKS);
      for (const m of marks) {
        expect(m.x - m.size / 2).toBeGreaterThanOrEqual(0);
        expect(m.x + m.size / 2).toBeLessThanOrEqual(VIEW.width);
        expect(m.y - m.size / 2).toBeGreaterThanOrEqual(0);
        expect(m.y + m.size / 2).toBeLessThanOrEqual(VIEW.height);
      }
    }
  });

  it("increases fidelity: rings, then nodes, modules, solids, and one Value Node at the end", () => {
    const shapes = (id: Parameters<typeof stageLayout>[0]) =>
      new Set(stageLayout(id).marks.map((m) => m.shape));
    expect([...shapes("vision")]).toEqual(["ring"]);
    expect([...shapes("blueprint")]).toEqual(["node"]);
    expect([...shapes("build")]).toEqual(["module"]);
    expect(shapes("launch").has("solid")).toBe(true);
    for (const stage of processStages) {
      const values = stageLayout(stage.id).marks.filter((m) => m.shape === "value");
      expect(values, stage.id).toHaveLength(stage.id === "value" ? 1 : 0);
    }
    expect(stageLayout("vision").lines).toEqual([]);
    expect(stageLayout("launch").baseline).not.toBeNull();
  });

  it("is deterministic", () => {
    expect(stageLayout("vision")).toEqual(stageLayout("vision"));
  });
});

describe("business challenge explorer", () => {
  const challenges = buildChallenges();

  it("offers every business problem from the expertise content, with unique ids", () => {
    const problems = objectives.flatMap((o) => o.problems);
    expect(challenges.map((c) => c.problem)).toEqual(problems);
    expect(new Set(challenges.map((c) => c.id)).size).toBe(challenges.length);
  });

  it("shows only verified projects and published Lab exhibits as examples", () => {
    const exhibits = new Set(getPublishedExperiments().map((e) => `/lab/${e.slug}`));
    for (const challenge of challenges) {
      for (const example of challenge.examples) {
        if (example.kind === "case-study")
          expect(verified.has(example.href.replace("/work/", ""))).toBe(true);
        else expect(exhibits.has(example.href)).toBe(true);
      }
    }
  });

  it("links each challenge to its capability and to a contact intent", () => {
    const store = challenges.find((c) => c.objective.id === "grow-my-store")!;
    expect(store.examples[0]).toMatchObject({
      kind: "case-study",
      name: "Maison",
      href: "/work/maison",
    });
    expect(store.objective.contactHref).toBe("/contact?intent=grow-my-store");
    const ai = challenges.find((c) => c.objective.id === "make-it-intelligent")!;
    expect(ai.examples.map((e) => e.name)).toContain("Cortex");
  });
});
