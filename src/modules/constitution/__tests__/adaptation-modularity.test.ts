import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const doctrine = readFileSync(
  resolve(process.cwd(), "mem/doctrine/bounded-adaptation-and-modularity.md"),
  "utf8",
).replace(/\s+/g, " ");
const index = readFileSync(resolve(process.cwd(), "mem/index.md"), "utf8");

describe("bounded adaptation and modularity doctrine", () => {
  it("is indexed as the reusable policy owner", () => {
    expect(index).toContain(
      "[Bounded Adaptation and Modularity](mem://doctrine/bounded-adaptation-and-modularity)",
    );
  });

  it("bounds personalisation without mutating canonical state", () => {
    expect(doctrine).toContain("needs, preferences, and identity");
    expect(doctrine).toContain(
      "canonical identity, authoritative invariants, truth or history, provenance, or safety boundaries",
    );
    expect(doctrine).toContain("Engagement or observation alone is not consent");
  });

  it("allows modular composition only within contracts and authority boundaries", () => {
    expect(doctrine).toContain(
      "independently addable, removable, replaceable, or recombinable",
    );
    expect(doctrine).toContain(
      "does not grant authority beyond those contracts",
    );
    expect(doctrine).toContain("without requiring unrelated subsystems to be rewritten");
  });

  it("records the convergence decision and limits its consequence", () => {
    expect(doctrine).toContain("Developmental provenance");
    expect(doctrine).toContain("Nothing. It closes a governance gap");
    expect(doctrine).toContain("no new system is authorised");
  });
});
