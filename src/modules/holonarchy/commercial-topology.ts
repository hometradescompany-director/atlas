import { capabilityById } from "./capabilities";
import {
  evaluateCommercialBoundary,
  type CommercialBoundaryDecision,
  type CommercialBoundaryInput,
} from "./commercial-boundary";
import { SERVICES } from "./services";
import type {
  AbsenceKind,
  AuthorityClass,
  CommercialModel,
  EmbodimentType,
  EpistemicStanding,
  EvidenceRef,
  Field,
} from "./types";

export const COMMERCIAL_BOUNDARY_POLICY_REF =
  "docs/commercial/CHARGE-BOUNDARIES-v1.md" as const;

export interface TopologyBoundCommercialInput extends CommercialBoundaryInput {
  serviceExpressionRef: string;
}

export interface CommercialTopologyBinding {
  serviceExpressionRef: string;
  capabilityRef: string;
  providerHolonRef: string;
  truthOwnerRef: string;
  consumerClass: string;
  embodimentType: EmbodimentType;
  declaredCommercialModel: CommercialModel;
  authorityClass: AuthorityClass;
  releaseStanding: "live" | "internal" | "declared" | "planned" | "historical" | "unknown";
  health: "observed" | "declared" | "degraded" | "unavailable" | "unknown";
}

export interface CommercialProvenanceBinding {
  policyRef: typeof COMMERCIAL_BOUNDARY_POLICY_REF;
  capabilityEvidence: EvidenceRef[];
  serviceEvidence: EvidenceRef[];
  serviceProvenanceContract: Field<string>;
}

export interface CommercialTopologyDecision {
  ok: true;
  decision: CommercialBoundaryDecision;
  topology: CommercialTopologyBinding;
  provenance: CommercialProvenanceBinding;
}

export interface CommercialTopologyAbsence {
  ok: false;
  absence: AbsenceKind;
  missing: "service_expression" | "capability";
  reference: string;
  policyRef: typeof COMMERCIAL_BOUNDARY_POLICY_REF;
  standing: EpistemicStanding;
}

export type CommercialTopologyResult =
  | CommercialTopologyDecision
  | CommercialTopologyAbsence;

/**
 * Operational commercial decisions are projections over canonical topology.
 *
 * The caller supplies intended use and allowance state, but cannot supply
 * capability authority, provider, truth owner, embodiment, release standing,
 * health, or provenance. Those are read from the existing graph.
 */
export function evaluateServiceCommercialBoundary(
  input: TopologyBoundCommercialInput,
): CommercialTopologyResult {
  const service = SERVICES.find((candidate) => candidate.id === input.serviceExpressionRef);
  if (!service) {
    return {
      ok: false,
      absence: "cannot-locate",
      missing: "service_expression",
      reference: input.serviceExpressionRef,
      policyRef: COMMERCIAL_BOUNDARY_POLICY_REF,
      standing: "unknown",
    };
  }

  const capability = capabilityById(service.capabilityRef);
  if (!capability) {
    return {
      ok: false,
      absence: "cannot-locate",
      missing: "capability",
      reference: service.capabilityRef,
      policyRef: COMMERCIAL_BOUNDARY_POLICY_REF,
      standing: "unknown",
    };
  }

  const { serviceExpressionRef: _serviceExpressionRef, ...boundaryInput } = input;

  return {
    ok: true,
    decision: evaluateCommercialBoundary(boundaryInput),
    topology: {
      serviceExpressionRef: service.id,
      capabilityRef: capability.id,
      providerHolonRef: service.providerHolon,
      truthOwnerRef: service.truthOwner,
      consumerClass: service.consumerClass,
      embodimentType: service.embodimentType,
      declaredCommercialModel: service.commercialModel,
      authorityClass: capability.authorityClass,
      releaseStanding: service.releaseStanding,
      health: service.health,
    },
    provenance: {
      policyRef: COMMERCIAL_BOUNDARY_POLICY_REF,
      capabilityEvidence: capability.evidence,
      serviceEvidence: service.evidence,
      serviceProvenanceContract: service.provenanceContract,
    },
  };
}
