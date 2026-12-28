import { describe, expect, it } from "bun:test";
import { perspectiveStanding } from "./perspective-standing";

describe("Alice / A1-A1 perspective reconciliation", () => {
  it("retains A1-A1 doctrine evidence without inventing runtime", () => {
    const standing = perspectiveStanding("a1-a1");
    expect(standing.hasDeclaredPerspective).toBe(true);
    expect(standing.hasObservedRuntime).toBe(false);
    expect(standing.promotedToHolon).toBe(false);
    expect(standing.evidenceSources).toContain("mem/doctrine/a1-a1-perspective-lock.md");
  });
  it("does not confuse Alice's product name with observed institutional identity", () => {
    const standing = perspectiveStanding("alice");
    expect(standing.hasObservedRuntime).toBe(false);
    expect(standing.promotedToHolon).toBe(false);
    expect(standing.classification).toBe("unresolved");
  });
});
