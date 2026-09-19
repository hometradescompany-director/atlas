import { describe, expect, it } from "vitest";

import {
  DEFAULT_INCLUDED_CAPABILITY_FRACTION,
  MAX_EARNABLE_CAPABILITY_FRACTION,
  MAX_NON_CASH_CAPABILITY_FRACTION,
  evaluateCommercialBoundary,
} from "../commercial-boundary";

describe("commercial charge boundary", () => {
  it("preserves the 5% included + 5% earnable capability envelope", () => {
    expect(DEFAULT_INCLUDED_CAPABILITY_FRACTION).toBe(0.05);
    expect(MAX_EARNABLE_CAPABILITY_FRACTION).toBe(0.05);
    expect(MAX_NON_CASH_CAPABILITY_FRACTION).toBe(0.1);
  });

  it("keeps read-only commons free without granting authority", () => {
    const result = evaluateCommercialBoundary({
      accessKind: "inspect",
      authorityClass: "observational",
      consumerScale: "public",
      allowanceState: "commons",
    });

    expect(result.boundary).toBe("commons");
    expect(result.chargeRequired).toBe(false);
    expect(result.eligibleModels).toContain("public_good");
    expect(result.authorityGrant).toBe("none");
  });

  it("keeps the default evaluation slice included", () => {
    const result = evaluateCommercialBoundary({
      accessKind: "evaluate",
      authorityClass: "advisory",
      consumerScale: "individual",
      allowanceState: "within_default",
    });

    expect(result.boundary).toBe("included");
    expect(result.chargeRequired).toBe(false);
  });

  it("allows earned capacity without turning money or merit into authority", () => {
    const result = evaluateCommercialBoundary({
      accessKind: "execute",
      authorityClass: "transactional",
      consumerScale: "individual",
      allowanceState: "within_earned",
    });

    expect(result.boundary).toBe("earnable");
    expect(result.chargeRequired).toBe(false);
    expect(result.authorityGrant).toBe("none");
  });

  it("starts usage charging after the combined non-cash allowance", () => {
    const result = evaluateCommercialBoundary({
      accessKind: "execute",
      authorityClass: "transactional",
      consumerScale: "individual",
      allowanceState: "beyond_allowance",
      thirdPartyResourceCost: true,
    });

    expect(result.boundary).toBe("paid");
    expect(result.eligibleModels).toContain("usage_based");
    expect(result.reasonCodes).toContain("CAPABILITY_ALLOWANCE_EXCEEDED");
  });

  it("requires paid commercial rights before production deployment", () => {
    const result = evaluateCommercialBoundary({
      accessKind: "deploy",
      authorityClass: "transactional",
      consumerScale: "organisation",
      allowanceState: "within_default",
      productionUse: true,
    });

    expect(result.boundary).toBe("paid");
    expect(result.eligibleModels).toContain("licence");
    expect(result.eligibleModels).toContain("enterprise_contract");
  });

  it("separates custom implementation from the product licence", () => {
    const result = evaluateCommercialBoundary({
      accessKind: "integrate",
      authorityClass: "transactional",
      consumerScale: "platform",
      allowanceState: "within_default",
      customImplementation: true,
      productionUse: true,
    });

    expect(result.eligibleModels).toContain("implementation_fee");
    expect(result.eligibleModels).toContain("licence");
    expect(result.eligibleModels).toContain("enterprise_contract");
  });

  it("puts OEM, redistribution and third-party hosting behind a licence", () => {
    const result = evaluateCommercialBoundary({
      accessKind: "redistribute",
      authorityClass: "transactional",
      consumerScale: "platform",
      allowanceState: "within_default",
      oem: true,
      hostedForThirdParties: true,
    });

    expect(result.boundary).toBe("paid");
    expect(result.eligibleModels).toContain("licence");
    expect(result.reasonCodes).toContain("REDISTRIBUTION_OR_OEM_RIGHTS");
  });

  it("keeps internal substrate bundled rather than pretending Atlas invoices itself", () => {
    const result = evaluateCommercialBoundary({
      accessKind: "execute",
      authorityClass: "administrative",
      consumerScale: "internal",
      allowanceState: "beyond_allowance",
      thirdPartyResourceCost: true,
    });

    expect(result.boundary).toBe("included");
    expect(result.eligibleModels).toEqual(["bundled"]);
    expect(result.chargeRequired).toBe(false);
  });
});
