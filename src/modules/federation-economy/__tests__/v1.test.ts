import { describe, expect, it } from "vitest";
import {
  ATLAS_BASELINE_ALLOCATION,
  FEDERATION_ALLOCATION_POLICY,
  USER_BASELINE_ALLOCATION,
  buildAllocation,
  evaluateContributionEvidence,
} from "../v1";

describe("Federation capability economy v0.1", () => {
  it("starts with symmetric 5% user and Atlas baselines", () => {
    expect(USER_BASELINE_ALLOCATION).toBe(0.05);
    expect(ATLAS_BASELINE_ALLOCATION).toBe(0.05);
    expect(FEDERATION_ALLOCATION_POLICY.runtimeEnabled).toBe(false);
  });

  it("does not convert contribution into capability without all gates", () => {
    const result = evaluateContributionEvidence({
      contributionRef: "contrib-1",
      qualityScore: 1,
      provenanceComplete: true,
      rightsCleared: true,
      stewardApproved: false,
    });

    expect(result.eligible).toBe(false);
    expect(result.earnedFraction).toBe(0);
  });

  it("keeps baseline allocation even without contribution evidence", () => {
    expect(buildAllocation("user").totalFraction).toBe(0.05);
    expect(buildAllocation("atlas").totalFraction).toBe(0.05);
  });

  it("never creates a monetary value", () => {
    expect(FEDERATION_ALLOCATION_POLICY.monetaryValue).toBe("unresolved");
    expect(FEDERATION_ALLOCATION_POLICY.providerBinding).toBe("unresolved");
  });
});
