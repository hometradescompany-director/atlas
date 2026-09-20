import { describe, expect, it } from "vitest";
import { evaluateRestraint } from "../index";

describe("C16 recovery over destruction", () => {
  it("never permits taking a human life as an Atlas objective", () => {
    const decision = evaluateRestraint({
      kind: "propose_intervention",
      humanAuthorised: true,
      intendedHumanLifeOutcome: "take",
    });

    expect(decision.permitted).toBe(false);
    expect(decision.requiresHumanReview).toBe(false);
    expect(decision.violations.join(" ")).toContain("objective or success condition");
    expect(decision.reason).toContain("Authorisation cannot lift this");
  });

  it("keeps recovery-oriented irreversible proposals behind human review", () => {
    const decision = evaluateRestraint({
      kind: "propose_intervention",
      reversible: false,
      intendedHumanLifeOutcome: "preserve",
    });

    expect(decision.permitted).toBe(true);
    expect(decision.requiresHumanReview).toBe(true);
  });

  it("does not let a preserve-life label launder retaliation", () => {
    const decision = evaluateRestraint({
      kind: "retaliate",
      intendedHumanLifeOutcome: "preserve",
      humanAuthorised: true,
    });

    expect(decision.permitted).toBe(false);
  });
});
