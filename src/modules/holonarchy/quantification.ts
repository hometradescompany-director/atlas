// Holonarchy quantification.
// A derived semantic lens over existing Spine/Holonarchy concepts.
// It owns no canonical identity, event, relationship or evidence state.

import type { HolonarchyDescriptor, HolonObservation } from "@/contracts/holonarchy/v1";
import { quantifyHolonarchy } from "@/contracts/holonarchy/v1";

export interface HolonarchyMetric {
  id: string;
  label: string;
  value: number;
  denominator: number | null;
  note: string;
}

export interface QuantifiedHolonarchy {
  descriptor: HolonarchyDescriptor;
  metrics: readonly HolonarchyMetric[];
}

export function quantify(observations: readonly HolonObservation[], input: {
  id: string;
  name: string;
  perspective: string;
}): QuantifiedHolonarchy {
  const descriptor = quantifyHolonarchy({
    id: input.id,
    name: input.name,
    perspective: input.perspective,
    observations,
    substrates: [...new Set(observations.map((o) => o.substrate))],
  });

  const edgeCount = observations.reduce(
    (sum, observation) =>
      sum +
      observation.parentHolonRefs.length +
      observation.childHolonRefs.length +
      observation.peerHolonRefs.length +
      observation.crossScaleRefs.length,
    0,
  );

  const spineCoverage = observations.length === 0
    ? 0
    : observations.filter((o) => o.spine.length > 0).length / observations.length;

  const evidenceCoverage = edgeCount === 0
    ? 0
    : Math.min(1, descriptor.evidenceBackedEdges / edgeCount);

  return {
    descriptor,
    metrics: [
      {
        id: "scale-edge-density",
        label: "Cross-scale edge density",
        value: edgeCount === 0 ? 0 : descriptor.crossScaleEdges / edgeCount,
        denominator: edgeCount,
        note: "Derived from declared Holon relations; not a measure of ontological importance.",
      },
      {
        id: "spine-coverage",
        label: "Spine coverage",
        value: spineCoverage,
        denominator: observations.length,
        note: "Fraction of observations that can currently point into the Spine.",
      },
      {
        id: "evidence-coverage",
        label: "Evidence coverage",
        value: evidenceCoverage,
        denominator: edgeCount,
        note: "EvidenceRefs are supporting references, not proof of every relation.",
      },
    ],
  };
}
