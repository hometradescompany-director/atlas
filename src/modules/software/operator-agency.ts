// Operator agency preservation.
//
// Atlas owns the canonical interpretation boundary. This module tracks only
// executable-option state and intervention evidence. It does not infer mental
// illness, dangerousness, competence, or moral standing.

import type { ProvenanceRef } from "./types";

export type OperatorAgencyStanding =
  | "operational"
  | "constrained"
  | "preservation-required"
  | "unknown";

export interface ExecutableOption {
  id: string;
  label: string;
  reachable: boolean;
  reversible: boolean;
  estimatedCostClass: "none" | "low" | "material" | "unknown";
  ownerRef?: string;
  provenance: ProvenanceRef;
}

export interface OperatorAgencyObservation {
  id: string;
  operatorRef: string;
  observedAt: string;
  standing: OperatorAgencyStanding;
  optionRefs: string[];
  frictionRefs: string[];
  evidenceRefs: string[];
  provenance: ProvenanceRef;
}

export interface AgencyDelta {
  before: number;
  after: number;
  delta: number;
}

export function computeAgencyDelta(
  before: readonly ExecutableOption[],
  after: readonly ExecutableOption[]
): AgencyDelta {
  const count = (items: readonly ExecutableOption[]) =>
    new Set(items.filter((item) => item.reachable).map((item) => item.id)).size;

  const beforeCount = count(before);
  const afterCount = count(after);

  return {
    before: beforeCount,
    after: afterCount,
    delta: afterCount - beforeCount,
  };
}

export function deriveAgencyStanding(input: {
  reachableOptions: number;
  repeatedDeadEnds: number;
  irreversibleOnly: boolean;
  evidenceSufficient: boolean;
}): OperatorAgencyStanding {
  if (!input.evidenceSufficient) return "unknown";
  if (input.reachableOptions === 0 || input.irreversibleOnly) {
    return "preservation-required";
  }
  if (input.reachableOptions <= 1 || input.repeatedDeadEnds >= 3) {
    return "constrained";
  }
  return "operational";
}

export interface OperatorAgencyEnvelope {
  operatorRef: string;
  standing: OperatorAgencyStanding;
  executableOptionRefs: string[];
  evidenceRefs: string[];
  observedAt: string;
}

export function toOperatorAgencyEnvelope(
  observation: OperatorAgencyObservation
): OperatorAgencyEnvelope {
  return {
    operatorRef: observation.operatorRef,
    standing: observation.standing,
    executableOptionRefs: [...observation.optionRefs],
    evidenceRefs: [...observation.evidenceRefs],
    observedAt: observation.observedAt,
  };
}
