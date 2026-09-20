// Atlas V2 release readiness - pure projection over supplied evidence.
//
// This module owns no deployment state and promotes nothing. It turns the
// already-declared V2 release criteria into an inspectable gate so V2 means
// reproducible evidence rather than elapsed time, branch name, or optimism.

export const ATLAS_V2_RELEASE_CONTRACT = "AtlasV2ReleaseReadiness/v1" as const;

export type V2GateId =
  | "witnessed_transitions"
  | "bounded_evidence"
  | "generic_federation"
  | "orphan_integrity"
  | "product_independence"
  | "custody_recovery"
  | "reproducible_certification";

export type V2GateStanding = "satisfied" | "blocked" | "unknown";

export interface V2GateEvidence {
  readonly observed: boolean | null;
  readonly refs: readonly string[];
  readonly gaps: readonly string[];
}

export interface AtlasV2EvidencePacket {
  readonly witnessedTransitions: V2GateEvidence;
  readonly boundedEvidence: V2GateEvidence;
  readonly genericFederation: V2GateEvidence;
  readonly orphanIntegrity: V2GateEvidence;
  readonly productIndependence: V2GateEvidence;
  readonly custodyRecovery: V2GateEvidence;
  readonly reproducibleCertification: V2GateEvidence;
}

export interface V2GateResult {
  readonly id: V2GateId;
  readonly standing: V2GateStanding;
  readonly evidenceRefs: readonly string[];
  readonly gaps: readonly string[];
  readonly criterion: string;
}

export interface AtlasV2Readiness {
  readonly contract: typeof ATLAS_V2_RELEASE_CONTRACT;
  readonly releasable: boolean;
  readonly gates: readonly V2GateResult[];
  readonly blockers: readonly V2GateResult[];
  readonly unknowns: readonly V2GateResult[];
}

const CRITERIA: Record<V2GateId, string> = {
  witnessed_transitions:
    "Consequential transitions are attributable, witnessed, temporally explicit and recoverable without creating a second event stream.",
  bounded_evidence:
    "Evidence crosses boundaries as typed references with standing, provenance and recovery routes rather than copied truth.",
  generic_federation:
    "The same versioned federation semantics hold across multiple independently owned products without granting authority.",
  orphan_integrity:
    "Materialised mutations and handoffs can be checked for orphaned, stale or unattributable state without manufacturing continuity.",
  product_independence:
    "Extracted products preserve independent truth ownership, release lifecycle and testable boundaries instead of sharing Atlas-owned domain truth.",
  custody_recovery:
    "Source custody, restore and resurrection paths are demonstrated rather than inferred from matching surfaces or provider availability.",
  reproducible_certification:
    "A clean checkout can run the declared verification/build gates and produce attributable pass/fail evidence.",
};

const GATE_ORDER: readonly V2GateId[] = [
  "witnessed_transitions",
  "bounded_evidence",
  "generic_federation",
  "orphan_integrity",
  "product_independence",
  "custody_recovery",
  "reproducible_certification",
];

function standing(evidence: V2GateEvidence): V2GateStanding {
  if (evidence.observed === true && evidence.gaps.length === 0 && evidence.refs.length > 0) {
    return "satisfied";
  }
  if (evidence.observed === false) return "blocked";
  return "unknown";
}

function select(packet: AtlasV2EvidencePacket, id: V2GateId): V2GateEvidence {
  switch (id) {
    case "witnessed_transitions":
      return packet.witnessedTransitions;
    case "bounded_evidence":
      return packet.boundedEvidence;
    case "generic_federation":
      return packet.genericFederation;
    case "orphan_integrity":
      return packet.orphanIntegrity;
    case "product_independence":
      return packet.productIndependence;
    case "custody_recovery":
      return packet.custodyRecovery;
    case "reproducible_certification":
      return packet.reproducibleCertification;
  }
}

/**
 * Fail-closed release gate.
 *
 * Null means the evidence is unresolved, never probably yes. A gate with
 * remaining gaps is unknown even when some positive evidence exists.
 */
export function evaluateAtlasV2Readiness(packet: AtlasV2EvidencePacket): AtlasV2Readiness {
  const gates = GATE_ORDER.map((id): V2GateResult => {
    const evidence = select(packet, id);
    return {
      id,
      standing: standing(evidence),
      evidenceRefs: [...evidence.refs],
      gaps: [...evidence.gaps],
      criterion: CRITERIA[id],
    };
  });

  const blockers = gates.filter((gate) => gate.standing === "blocked");
  const unknowns = gates.filter((gate) => gate.standing === "unknown");

  return {
    contract: ATLAS_V2_RELEASE_CONTRACT,
    releasable: gates.every((gate) => gate.standing === "satisfied"),
    gates,
    blockers,
    unknowns,
  };
}

/**
 * Current repository-grounded evidence packet for the V2 RC branch.
 *
 * This is intentionally conservative. It records only evidence present in the
 * repository and leaves provider/runner/recovery claims unresolved when no
 * successful rehearsal has been observed.
 */
export const CURRENT_V2_RC_EVIDENCE: AtlasV2EvidencePacket = {
  witnessedTransitions: {
    observed: null,
    refs: [
      "src/contracts/witnessed-transition/v1/index.ts",
      "src/contracts/witnessed-transition/__tests__/contract.test.ts",
      "docs/integration/p2-witnessed-transition-envelope-2026-09-15.md",
    ],
    gaps: [
      "The implementation and falsification suite exist on the V2 branch, but no successful focused execution has yet been observed.",
    ],
  },
  boundedEvidence: {
    observed: true,
    refs: [
      "src/contracts/product-federation/v0/index.ts",
      "src/contracts/forge-media-handoff/v1/index.ts",
      "src/witness/core/bundle.ts",
      "src/contracts/witnessed-transition/v1/index.ts",
    ],
    gaps: [],
  },
  genericFederation: {
    observed: true,
    refs: [
      "src/contracts/product-federation/v0/index.ts",
      "src/modules/software/federation.ts",
      "src/modules/software/federation-repository-declarations.ts",
    ],
    gaps: [],
  },
  orphanIntegrity: {
    observed: null,
    refs: [
      "src/contracts/witnessed-transition/v1/index.ts#projectOrphanedTransitions",
      "src/modules/holonarchy/rehearsal/orphans.ts",
      ".agents/skills/atlas-heartbeat/SKILL.md",
    ],
    gaps: [
      "The new cross-envelope orphan projection has not yet completed a successful focused verification run.",
    ],
  },
  productIndependence: {
    observed: null,
    refs: [
      "src/contracts/htc-boundary/v1/index.ts",
      "src/modules/software/extraction-readiness.ts",
      "src/modules/software/federation-repository-declarations.ts",
      "src/modules/software/self-hosting-assessment.ts",
    ],
    gaps: [
      "HTC domain truth ownership is now explicit, but its runtime remains fused pending extraction.",
      "Not every bounded product owns an independently proven data/auth/deployment lifecycle.",
    ],
  },
  custodyRecovery: {
    observed: null,
    refs: [
      "src/modules/software/custody-observations.ts",
      "src/modules/software/self-hosting-assessment.ts",
    ],
    gaps: [
      "Repository/Lovable custody equivalence is not proven merely by matching identifiers.",
      "Restore verification and disaster-recovery rehearsal remain unresolved.",
    ],
  },
  reproducibleCertification: {
    observed: null,
    refs: [
      ".github/workflows/full-suite-certification.yml",
      "package.json#scripts.test",
      "package.json#scripts.build",
    ],
    gaps: [
      "A successful V2 clean-checkout certification run has not yet been observed.",
      "Recent workflow failures cannot be classified as code failures while runner/step evidence is absent.",
    ],
  },
};

export const CURRENT_V2_RC_READINESS = evaluateAtlasV2Readiness(CURRENT_V2_RC_EVIDENCE);
