// Spine + Holonarchy v0.1 contract.
// Projection-only. No storage, authority or new event stream.

export const HOLONARCHY_CONTRACT = "HolonarchyContract/v1" as const;

export type SpineStage =
  | "event"
  | "context"
  | "identity"
  | "entity"
  | "agent"
  | "relationship"
  | "interaction";

export type Substrate =
  | "physical"
  | "biological"
  | "cognitive"
  | "social"
  | "economic"
  | "digital"
  | "narrative"
  | "cosmic"
  | "mixed"
  | "unresolved";

export type HolonScale =
  | "cosmos"
  | "world"
  | "domain"
  | "organism"
  | "system"
  | "component"
  | "event"
  | "unresolved";

export interface SpineReference {
  stage: SpineStage;
  ref: string;
  provenanceRefs: readonly string[];
}

export interface HolonObservation {
  id: string;
  name: string;
  context: string;
  scale: HolonScale;
  substrate: Substrate;
  boundary: {
    inside: readonly string[];
    outside: readonly string[];
    unresolved: readonly string[];
  };
  spine: readonly SpineReference[];
  parentHolonRefs: readonly string[];
  childHolonRefs: readonly string[];
  peerHolonRefs: readonly string[];
  crossScaleRefs: readonly string[];
  capabilityRefs: readonly string[];
  authorityRefs: readonly string[];
  evidenceRefs: readonly string[];
}

export interface HolonarchyDescriptor {
  id: string;
  name: string;
  perspective: string;
  observations: readonly HolonObservation[];
  substrates: readonly Substrate[];
  crossScaleEdges: number;
  evidenceBackedEdges: number;
}

export function quantifyHolonarchy(input: Omit<HolonarchyDescriptor, "crossScaleEdges" | "evidenceBackedEdges">): HolonarchyDescriptor {
  const crossScaleEdges = input.observations.reduce(
    (sum, observation) => sum + observation.crossScaleRefs.length,
    0,
  );

  const evidenceBackedEdges = input.observations.reduce(
    (sum, observation) => sum + observation.evidenceRefs.length,
    0,
  );

  return { ...input, crossScaleEdges, evidenceBackedEdges };
}
