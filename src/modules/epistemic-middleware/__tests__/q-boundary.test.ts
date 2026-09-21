import { describe, expect, it } from "vitest";
import { assessQBoundary } from "../lib/q-boundary";

describe("Q Boundary", () => {
  it("does not invent a model failure when the observation itself is not captured", () => {
    const a = assessQBoundary({
      observationId: "obs.1",
      statement: "Something strange happened.",
      observationCaptured: false,
      modelAssumptionsViolated: 3,
      recurrenceCount: 4,
      conventionalResolutionFound: false,
      irreversibleConsequenceRisk: false,
      ordinaryAuthorityPresent: true,
    });

    expect(a.standing).toBe("within_model");
    expect(a.grantsAuthority).toBe(false);
  });

  it("holds irreversible action under unresolved model failure", () => {
    const a = assessQBoundary({
      observationId: "obs.2",
      statement: "Observed output contradicts two model assumptions.",
      observationCaptured: true,
      modelAssumptionsViolated: 2,
      recurrenceCount: 1,
      conventionalResolutionFound: false,
      irreversibleConsequenceRisk: true,
      ordinaryAuthorityPresent: true,
    });

    expect(a.standing).toBe("model_failure");
    expect(a.posture).toBe("hold_and_investigate");
    expect(a.requiresReversibleAction).toBe(true);
    expect(a.mayPromoteToFact).toBe(false);
    expect(a.mayPromoteToCausality).toBe(false);
  });

  it("never uses Q to manufacture missing authority", () => {
    const a = assessQBoundary({
      observationId: "obs.3",
      statement: "Model cannot explain the event.",
      observationCaptured: true,
      modelAssumptionsViolated: 1,
      recurrenceCount: 2,
      conventionalResolutionFound: false,
      irreversibleConsequenceRisk: false,
      ordinaryAuthorityPresent: false,
    });

    expect(a.posture).toBe("hold_and_investigate");
    expect(a.grantsAuthority).toBe(false);
    expect(a.broadensScope).toBe(false);
    expect(a.bypassesPermission).toBe(false);
  });

  it("allows only reversible observation when ordinary authority already exists", () => {
    const a = assessQBoundary({
      observationId: "obs.4",
      statement: "Unexpected but evidenced recurrence.",
      observationCaptured: true,
      modelAssumptionsViolated: 1,
      recurrenceCount: 1,
      conventionalResolutionFound: false,
      irreversibleConsequenceRisk: false,
      ordinaryAuthorityPresent: true,
    });

    expect(a.standing).toBe("model_strain");
    expect(a.posture).toBe("observe_reversibly");
    expect(a.requiresReversibleAction).toBe(true);
  });

  it("preserves the anomaly even after conventional resolution is found", () => {
    const a = assessQBoundary({
      observationId: "obs.5",
      statement: "Previously unexplained observation.",
      observationCaptured: true,
      modelAssumptionsViolated: 2,
      recurrenceCount: 3,
      conventionalResolutionFound: true,
      irreversibleConsequenceRisk: true,
      ordinaryAuthorityPresent: false,
    });

    expect(a.standing).toBe("resolved");
    expect(a.posture).toBe("resume_after_resolution");
    expect(a.preserveObservation).toBe(true);
  });
});
