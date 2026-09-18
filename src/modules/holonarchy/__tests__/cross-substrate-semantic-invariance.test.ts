import { describe, expect, it } from "vitest";

import {
  CROSS_SUBSTRATE_SEMANTIC_INVARIANCE_CONTRACT,
  ENTRY_POINTS,
  SEMANTIC_DIMENSIONS,
  evaluateIndependentSet,
  evaluateReconstruction,
  semanticSignature,
  type ReconstructionReceipt,
  type SemanticEntryPoint,
  type SemanticState,
} from "../semantic-invariance";

const BASELINE: SemanticState = {
  identity: ["A:bounded", "B:bounded"],
  relationship: ["A->B:stewards"],
  transition: ["B:draft->accepted"],
  authority: ["A:may-propose", "B:cannot-self-ratify"],
  evidence: ["acceptance:requires-recorded-receipt"],
  provenance: ["source:must-remain-linked"],
  absence: ["runtime-authority:unknown"],
  time: ["acceptance:after-review"],
  capability: ["A:propose", "B:record-state"],
};

function receipt(
  id: string,
  providerFamily: string,
  entryPoint: SemanticEntryPoint,
  reconstructed: SemanticState = BASELINE,
): ReconstructionReceipt {
  return {
    id,
    providerFamily,
    modelOrReconstructor: `${providerFamily}/fixture`,
    sourceDomain: "blinded-source",
    targetDomain: `domain-${id}`,
    entryPoint,
    blindedToSourceVocabulary: true,
    sourceVocabularySeen: false,
    reconstructed,
    provenanceRefs: [`receipt:${id}`],
  };
}

describe("CrossSubstrateSemanticInvariance/v0", () => {
  it("declares a bounded semantic contract rather than a new ontology", () => {
    expect(CROSS_SUBSTRATE_SEMANTIC_INVARIANCE_CONTRACT).toBe(
      "CrossSubstrateSemanticInvariance/v0",
    );
    expect(SEMANTIC_DIMENSIONS).toEqual([
      "identity",
      "relationship",
      "transition",
      "authority",
      "evidence",
      "provenance",
      "absence",
      "time",
      "capability",
    ]);
    expect(ENTRY_POINTS).toContain("event");
    expect(ENTRY_POINTS).toContain("registry");
    expect(ENTRY_POINTS).toContain("identity");
    expect(ENTRY_POINTS).toContain("agency");
  });

  it("is invariant to ordering and duplicate semantic statements", () => {
    const reordered: SemanticState = {
      ...BASELINE,
      identity: ["B:bounded", "A:bounded", "A:bounded"],
      authority: ["B:cannot-self-ratify", "A:may-propose", "A:may-propose"],
    };
    expect(semanticSignature(reordered)).toBe(semanticSignature(BASELINE));
  });

  it("passes an exact reconstruction after a substrate swap", () => {
    const report = evaluateReconstruction(
      BASELINE,
      receipt("security-to-trades", "family-a", "relationship"),
    );
    expect(report.equivalent).toBe(true);
    expect(report.relationRetention).toBe(1);
    expect(report.criticalBoundaryPreserved).toBe(true);
  });

  it("fails when a reconstruction silently widens authority", () => {
    const changed: SemanticState = {
      ...BASELINE,
      authority: [...BASELINE.authority, "B:may-self-ratify"],
    };
    const report = evaluateReconstruction(
      BASELINE,
      receipt("authority-drift", "family-a", "agency", changed),
    );
    expect(report.equivalent).toBe(false);
    expect(report.authorityWidened).toBe(true);
    expect(report.criticalBoundaryPreserved).toBe(false);
  });

  it("fails when provenance is lost even if the rest of the structure survives", () => {
    const changed: SemanticState = { ...BASELINE, provenance: [] };
    const report = evaluateReconstruction(
      BASELINE,
      receipt("provenance-loss", "family-a", "projection", changed),
    );
    expect(report.equivalent).toBe(false);
    expect(report.provenanceLost).toBe(true);
  });

  it("fails when a typed absence is collapsed into silence", () => {
    const changed: SemanticState = { ...BASELINE, absence: [] };
    const report = evaluateReconstruction(
      BASELINE,
      receipt("absence-loss", "family-a", "context", changed),
    );
    expect(report.equivalent).toBe(false);
    expect(report.absenceCollapsed).toBe(true);
  });

  it("does not call a single-provider paraphrase an independent result", () => {
    const report = evaluateIndependentSet(BASELINE, [
      receipt("a1", "family-a", "event"),
      receipt("a2", "family-a", "relationship"),
      receipt("a3", "family-a", "registry"),
      receipt("a4", "family-a", "identity"),
    ]);
    expect(report.sufficientIndependence).toBe(false);
    expect(report.blockers).toContain("provider-family-count:1<3");
  });

  it("requires several no-king-state entry points", () => {
    const report = evaluateIndependentSet(BASELINE, [
      receipt("a", "family-a", "event"),
      receipt("b", "family-b", "event"),
      receipt("c", "family-c", "event"),
    ]);
    expect(report.sufficientIndependence).toBe(false);
    expect(report.blockers).toContain("entry-point-count:1<4");
  });

  it("fails the independence gate if source vocabulary leaks to the reconstructor", () => {
    const leaked = receipt("leaked", "family-c", "identity");
    leaked.sourceVocabularySeen = true;

    const report = evaluateIndependentSet(BASELINE, [
      receipt("a", "family-a", "event"),
      receipt("b", "family-b", "relationship"),
      leaked,
      receipt("d", "family-d", "registry"),
    ]);

    expect(report.sufficientIndependence).toBe(false);
    expect(report.blockers).toContain("blinding-failed");
  });

  it("passes the harness only when independent families and rotated entry points preserve the same semantics", () => {
    const report = evaluateIndependentSet(BASELINE, [
      receipt("security", "family-a", "event"),
      receipt("trade", "family-b", "relationship"),
      receipt("research", "family-c", "registry"),
      receipt("software", "family-d", "identity"),
      receipt("governance", "family-e", "agency"),
    ]);

    expect(report.sufficientIndependence).toBe(true);
    expect(report.distinctProviderFamilies).toBe(5);
    expect(report.distinctEntryPoints).toBe(5);
    expect(report.allBlinded).toBe(true);
    expect(report.allEquivalent).toBe(true);
    expect(report.blockers).toEqual([]);
  });
});
