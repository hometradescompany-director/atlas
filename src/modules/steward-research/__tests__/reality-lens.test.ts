import { describe, expect, it } from "vitest";
import { buildRealityLens } from "../reality-lens";

describe("Science Hub reality lens", () => {
  it("keeps epistemic classes separate and preserves superseded claims", () => {
    const lens = buildRealityLens({
      claims: [
        { id: "c1", epistemic_class: "observed", superseded_by: null },
        { id: "c2", epistemic_class: "reported", superseded_by: null },
        { id: "c3", epistemic_class: "inferred", superseded_by: "c4" },
        { id: "c4", epistemic_class: "modelled", superseded_by: null },
        { id: "c5", epistemic_class: "future_magic", superseded_by: null },
      ],
      evidence: [
        { target_kind: "claim", target_id: "c1" },
        { target_kind: "relationship", target_id: "c2" },
      ],
      sources: [{ inspected: true }, { inspected: false }, { inspected: null }],
      unknowns: [{ resolved: false }, { resolved: true }, { resolved: null }],
      models: [{}, {}],
      candidates: [
        { review_status: "pending" },
        { review_status: "accepted" },
      ],
    });

    expect(lens.activeClaims).toBe(4);
    expect(lens.supersededClaims).toBe(1);
    expect(lens.byEpistemicClass).toEqual({
      observed: 1,
      reported: 1,
      inferred: 0,
      modelled: 1,
      speculative: 0,
    });
    expect(lens.unclassifiedClaims).toBe(1);
    expect(lens.claimsWithEvidence).toBe(1);
    expect(lens.claimsWithoutEvidence).toBe(3);
    expect(lens.inspectedSources).toBe(1);
    expect(lens.uninspectedSources).toBe(2);
    expect(lens.unresolvedUnknowns).toBe(2);
    expect(lens.resolvedUnknowns).toBe(1);
    expect(lens.conditionalModels).toBe(2);
    expect(lens.pendingPromotions).toBe(1);
  });

  it("does not manufacture a global truth or consensus score", () => {
    const lens = buildRealityLens({
      claims: [],
      evidence: [],
      sources: [],
      unknowns: [],
      models: [],
      candidates: [],
    });

    expect("score" in lens).toBe(false);
    expect("truthScore" in lens).toBe(false);
    expect("consensus" in lens).toBe(false);
  });
});
