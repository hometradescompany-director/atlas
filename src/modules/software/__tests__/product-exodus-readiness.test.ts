import { describe, expect, it } from "vitest";
import {
  HTC_EXODUS_STANDING_2026_09_20,
  PRODUCT_EXODUS_CONTRACT,
  evaluateProductExodus,
  htcExodusOwnershipMap,
  type ExodusEvidence,
  type ProductExodusEvidence,
} from "../product-exodus-readiness";

const yes = (ref: string): ExodusEvidence => ({
  observed: true,
  refs: [ref],
  gaps: [],
});

const complete = (): ProductExodusEvidence => ({
  productId: "product-1",
  requirements: {
    ownership_boundary: yes("boundary"),
    standalone_destination: yes("repo"),
    database_independence: yes("db"),
    auth_independence: yes("auth"),
    deployment_independence: yes("deploy"),
    data_cutover: yes("cutover"),
    federation_handoff: yes("federation"),
    rollback_rehearsal: yes("rollback"),
  },
});

describe("product exodus readiness", () => {
  it("requires every cutover requirement before declaring readiness", () => {
    const result = evaluateProductExodus(complete());
    expect(result.contract).toBe(PRODUCT_EXODUS_CONTRACT);
    expect(result.readyForCutover).toBe(true);
    expect(result.blockers).toEqual([]);
    expect(result.unknowns).toEqual([]);
  });

  it("does not treat repository existence as independent operation", () => {
    expect(HTC_EXODUS_STANDING_2026_09_20.readyForCutover).toBe(false);
    expect(HTC_EXODUS_STANDING_2026_09_20.unknowns.map((r) => r.id)).toContain(
      "standalone_destination",
    );
    expect(HTC_EXODUS_STANDING_2026_09_20.unknowns.map((r) => r.id)).toContain(
      "database_independence",
    );
    expect(HTC_EXODUS_STANDING_2026_09_20.unknowns.map((r) => r.id)).toContain(
      "auth_independence",
    );
    expect(HTC_EXODUS_STANDING_2026_09_20.unknowns.map((r) => r.id)).toContain(
      "deployment_independence",
    );
  });

  it("keeps Atlas substrate sources on the Atlas side of the cut", () => {
    const map = htcExodusOwnershipMap();
    expect(map.productOwnedSources).toContain("src/modules/jobs");
    expect(map.productOwnedSources).toContain("src/modules/pricing");
    expect(map.atlasRetainedSources).toContain("src/modules/relationships");
    expect(map.atlasRetainedSources).toContain("src/modules/steward");
    expect(map.atlasRetainedSources).not.toContain("src/modules/jobs");
  });

  it("fails closed when an observed requirement actually fails", () => {
    const evidence = complete();
    const result = evaluateProductExodus({
      ...evidence,
      requirements: {
        ...evidence.requirements,
        data_cutover: {
          observed: false,
          refs: ["cutover:failed"],
          gaps: ["Post-cutover consistency check failed."],
        },
      },
    });
    expect(result.readyForCutover).toBe(false);
    expect(result.blockers.map((r) => r.id)).toEqual(["data_cutover"]);
  });

  it("does not satisfy true without evidence refs", () => {
    const evidence = complete();
    const result = evaluateProductExodus({
      ...evidence,
      requirements: {
        ...evidence.requirements,
        rollback_rehearsal: {
          observed: true,
          refs: [],
          gaps: [],
        },
      },
    });
    expect(result.readyForCutover).toBe(false);
    expect(result.unknowns.map((r) => r.id)).toEqual(["rollback_rehearsal"]);
  });
});
