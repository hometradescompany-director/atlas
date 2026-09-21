import { describe, expect, it } from "vitest";
import {
  ATLAS_V2_RELEASE_CONTRACT,
  CURRENT_V2_RC_READINESS,
  evaluateAtlasV2Readiness,
  type AtlasV2EvidencePacket,
  type V2GateEvidence,
} from "../v2-release-readiness";

const yes = (ref: string): V2GateEvidence => ({
  observed: true,
  refs: [ref],
  gaps: [],
});

const packet = (over: Partial<AtlasV2EvidencePacket> = {}): AtlasV2EvidencePacket => ({
  witnessedTransitions: yes("witnessed"),
  boundedEvidence: yes("evidence"),
  genericFederation: yes("federation"),
  orphanIntegrity: yes("orphan"),
  productIndependence: yes("products"),
  custodyRecovery: yes("recovery"),
  reproducibleCertification: yes("certification"),
  ...over,
});

describe("Atlas V2 release readiness", () => {
  it("requires every release criterion to carry positive evidence", () => {
    const result = evaluateAtlasV2Readiness(packet());
    expect(result.contract).toBe(ATLAS_V2_RELEASE_CONTRACT);
    expect(result.releasable).toBe(true);
    expect(result.blockers).toEqual([]);
    expect(result.unknowns).toEqual([]);
  });

  it("keeps unresolved evidence unknown instead of promoting probably yes", () => {
    const result = evaluateAtlasV2Readiness(
      packet({
        custodyRecovery: {
          observed: null,
          refs: ["custody-observation"],
          gaps: ["Restore has not been rehearsed."],
        },
      }),
    );

    expect(result.releasable).toBe(false);
    expect(result.blockers).toEqual([]);
    expect(result.unknowns.map((gate) => gate.id)).toEqual(["custody_recovery"]);
  });

  it("treats an observed failure as blocked rather than unknown", () => {
    const result = evaluateAtlasV2Readiness(
      packet({
        reproducibleCertification: {
          observed: false,
          refs: ["certification-run"],
          gaps: ["A test actually executed and failed."],
        },
      }),
    );

    expect(result.releasable).toBe(false);
    expect(result.blockers.map((gate) => gate.id)).toEqual([
      "reproducible_certification",
    ]);
  });

  it("does not satisfy a gate from an unevidenced true flag", () => {
    const result = evaluateAtlasV2Readiness(
      packet({
        genericFederation: {
          observed: true,
          refs: [],
          gaps: [],
        },
      }),
    );
    expect(result.releasable).toBe(false);
    expect(result.unknowns.map((gate) => gate.id)).toEqual(["generic_federation"]);
  });

  it("keeps the current RC below release until independence, recovery and certification are evidenced", () => {
    expect(CURRENT_V2_RC_READINESS.releasable).toBe(false);
    expect(CURRENT_V2_RC_READINESS.blockers).toEqual([]);
    expect(CURRENT_V2_RC_READINESS.unknowns.map((gate) => gate.id)).toEqual([
      "witnessed_transitions",
      "orphan_integrity",
      "product_independence",
      "custody_recovery",
      "reproducible_certification",
    ]);
  });
});
