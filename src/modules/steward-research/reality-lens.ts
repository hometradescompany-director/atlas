// Science Hub reality lens — derived, read-only projection over Steward Research.
//
// This module does not own research truth, emit events, or persist a score.
// It makes the standing of the existing research record visible without
// flattening observation, report, inference, modelling, speculation or absence.

import type { EpistemicClass } from "./types";

export const SCIENCE_EPISTEMIC_LEGEND: ReadonlyArray<{
  key: EpistemicClass;
  label: string;
  description: string;
}> = [
  { key: "observed", label: "Observed", description: "Directly observed in the bounded research record." },
  { key: "reported", label: "Reported", description: "Attributed to a source or witness; attribution remains visible." },
  { key: "inferred", label: "Inferred", description: "Derived from recorded evidence; not promoted to observation." },
  { key: "modelled", label: "Modelled", description: "Conditional model output; assumptions remain load-bearing." },
  { key: "speculative", label: "Speculative", description: "Candidate explanation or possibility awaiting stronger support." },
];

export interface RealityLensInput {
  claims: Array<{
    id: string;
    epistemic_class: string;
    superseded_by: string | null;
  }>;
  evidence: Array<{
    target_kind: string;
    target_id: string;
  }>;
  sources: Array<{
    inspected: boolean | null;
  }>;
  unknowns: Array<{
    resolved: boolean | null;
  }>;
  models: Array<unknown>;
  candidates: Array<{
    review_status: string;
  }>;
}

export interface RealityLensSnapshot {
  activeClaims: number;
  supersededClaims: number;
  byEpistemicClass: Record<EpistemicClass, number>;
  unclassifiedClaims: number;
  claimsWithEvidence: number;
  claimsWithoutEvidence: number;
  inspectedSources: number;
  uninspectedSources: number;
  unresolvedUnknowns: number;
  resolvedUnknowns: number;
  conditionalModels: number;
  pendingPromotions: number;
}

function emptyEpistemicCounts(): Record<EpistemicClass, number> {
  return {
    observed: 0,
    reported: 0,
    inferred: 0,
    modelled: 0,
    speculative: 0,
  };
}

function isEpistemicClass(value: string): value is EpistemicClass {
  return value === "observed"
    || value === "reported"
    || value === "inferred"
    || value === "modelled"
    || value === "speculative";
}

export function buildRealityLens(input: RealityLensInput): RealityLensSnapshot {
  const active = input.claims.filter((claim) => !claim.superseded_by);
  const supersededClaims = input.claims.length - active.length;
  const byEpistemicClass = emptyEpistemicCounts();
  let unclassifiedClaims = 0;

  for (const claim of active) {
    if (isEpistemicClass(claim.epistemic_class)) {
      byEpistemicClass[claim.epistemic_class] += 1;
    } else {
      // Schema drift must remain visible rather than being coerced into a class.
      unclassifiedClaims += 1;
    }
  }

  const evidencedClaimIds = new Set(
    input.evidence
      .filter((link) => link.target_kind === "claim")
      .map((link) => link.target_id),
  );
  const claimsWithEvidence = active.filter((claim) => evidencedClaimIds.has(claim.id)).length;

  const inspectedSources = input.sources.filter((source) => source.inspected === true).length;
  const resolvedUnknowns = input.unknowns.filter((unknown) => unknown.resolved === true).length;
  const unresolvedUnknowns = input.unknowns.length - resolvedUnknowns;

  return {
    activeClaims: active.length,
    supersededClaims,
    byEpistemicClass,
    unclassifiedClaims,
    claimsWithEvidence,
    claimsWithoutEvidence: active.length - claimsWithEvidence,
    inspectedSources,
    uninspectedSources: input.sources.length - inspectedSources,
    unresolvedUnknowns,
    resolvedUnknowns,
    conditionalModels: input.models.length,
    pendingPromotions: input.candidates.filter((candidate) => candidate.review_status === "pending").length,
  };
}
