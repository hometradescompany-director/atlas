import { describe, expect, it } from "vitest";
import {
  HTC_BOUNDARY,
  HTC_BOUNDARY_VERSION,
  htcExtractionCandidates,
  validateHtcBoundary,
} from "@/contracts/htc-boundary/v1";

describe("htc-boundary/v1", () => {
  it("separates product truth from Atlas substrate ownership", () => {
    expect(HTC_BOUNDARY.contract).toBe(HTC_BOUNDARY_VERSION);
    expect(HTC_BOUNDARY.canonicalDomainTruthOwner).toBe("product");
    expect(HTC_BOUNDARY.ownership.physicalContainmentTransfersTruthOwnership).toBe(false);
    expect(validateHtcBoundary()).toEqual([]);
  });

  it("does not turn a boundary declaration into extraction authority", () => {
    expect(HTC_BOUNDARY.extractionAuthorised).toBe(false);
    expect(HTC_BOUNDARY.standaloneRuntimeProven).toBe(false);
    expect(HTC_BOUNDARY.transportDeclared).toBe(false);
  });

  it("keeps product and substrate extraction candidates pointed at their owners", () => {
    const candidates = htcExtractionCandidates();
    expect(candidates.find((c) => c.source === "src/modules/jobs")?.destinationOwner).toBe(
      "product",
    );
    expect(
      candidates.find((c) => c.source === "src/shared/config/pricing.ts")?.destinationOwner,
    ).toBe("product");
    expect(
      candidates.find((c) => c.source === "src/modules/relationships")?.destinationOwner,
    ).toBe("atlas");
    expect(candidates.find((c) => c.source === "src/modules/steward")?.destinationOwner).toBe(
      "atlas",
    );
  });

  it("fails if repository containment is allowed to transfer truth ownership", () => {
    const violations = validateHtcBoundary({
      ...HTC_BOUNDARY,
      ownership: {
        ...HTC_BOUNDARY.ownership,
        physicalContainmentTransfersTruthOwnership: true as unknown as false,
      },
    });
    expect(violations.some((v) => v.rule === "containment")).toBe(true);
  });
});
