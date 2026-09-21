import { describe, expect, it } from "vitest";
import {
  recommendOperatorPreservation,
  type OperatorActionPressure,
} from "../operator-preservation-policy";
import type { OperatorFrictionSummary } from "../operator-friction";

const friction = (
  overrides: Partial<OperatorFrictionSummary> = {},
): OperatorFrictionSummary => ({
  operatorRef: "operator:opaque:1",
  observationRefs: [],
  evidenceRefs: [],
  openObservationRefs: [],
  conflictingDuplicateIds: [],
  repeatedDeadEnds: 0,
  failedHandoffs: 0,
  contextReconstructions: 0,
  unreachableOwners: 0,
  mandatoryCostIncreases: 0,
  irreversibleOnlyChoices: 0,
  latestTimeToNextOptionMs: null,
  ...overrides,
});

const decide = (
  pressure: OperatorActionPressure,
  overrides: Partial<OperatorFrictionSummary> = {},
) =>
  recommendOperatorPreservation({
    standing: "constrained",
    pressure,
    friction: friction(overrides),
  });

describe("operator preservation policy", () => {
  it("does not turn a constrained standing into authority", () => {
    expect(decide("optional").authoritative).toBe(false);
  });

  it("suppresses repeated reconstruction when it is evidenced", () => {
    const result = decide("essential", { contextReconstructions: 2 });
    expect(result.actions).toEqual(
      expect.arrayContaining(["preserve-context", "avoid-repetition", "continue"]),
    );
  });

  it("surfaces an owner after failed handoffs instead of recommending another blind handoff", () => {
    const result = decide("essential", { failedHandoffs: 2 });
    expect(result.actions).toContain("surface-responsible-owner");
  });

  it("requires explicit confirmation before cost or irreversible pressure", () => {
    expect(decide("cost-increasing").actions).toContain(
      "require-explicit-confirmation",
    );
    expect(decide("irreversible").actions).toContain(
      "require-explicit-confirmation",
    );
  });

  it("defers optional work while constrained without blocking essential work", () => {
    expect(decide("optional").actions).toContain("defer-nonessential");
    expect(decide("essential").actions).toContain("continue");
  });

  it("keeps unknown standing non-diagnostic while still respecting explicit irreversible pressure", () => {
    const result = recommendOperatorPreservation({
      standing: "unknown",
      pressure: "irreversible",
      friction: friction(),
    });

    expect(result.actions).toContain("require-explicit-confirmation");
    expect(result.actions).not.toContain("defer-nonessential");
  });
});
