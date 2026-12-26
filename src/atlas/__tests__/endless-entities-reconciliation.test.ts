import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const reconciliation = readFileSync(
  resolve(
    process.cwd(),
    "docs/integration/endless-entities-environment-reconciliation-2026-10-06.md",
  ),
  "utf8",
).replace(/\s+/g, " ");

describe("Endless Entities environment reconciliation", () => {
  it("maps the complete requested lifecycle in order", () => {
    const steps = [
      "Entity identity",
      "Bounded world / environment",
      "Context / perception",
      "Relationships",
      "Incubation",
      "Agency",
      "Transformation",
      "Evidence / outcome",
      "Continuation / exit",
    ];
    const positions = steps.map((step) => reconciliation.indexOf(step));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("keeps authority, modularity, and exit as explicit boundaries", () => {
    expect(reconciliation).toContain("not a sovereign destination");
    expect(reconciliation).toContain("cannot grant authority");
    expect(reconciliation).toContain("no finite D&D-derived starter canon");
    expect(reconciliation).toContain("evidence-backed transition conditions");
    expect(reconciliation).toContain("A1-A1 uncertainty intact");
  });
});
