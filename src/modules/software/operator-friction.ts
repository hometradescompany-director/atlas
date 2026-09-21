// Operator friction projection.
//
// This module does not diagnose a person and does not create a second truth
// store. It derives a bounded friction view from already-recorded event/evidence
// references so Atlas can reason about loss of executable options without
// treating emotional language as causal proof.

import type { ProvenanceRef } from "./types";

export type OperatorFrictionKind =
  | "repeated-dead-end"
  | "failed-handoff"
  | "context-reconstruction"
  | "unreachable-owner"
  | "mandatory-cost-increase"
  | "irreversible-only-choice"
  | "time-to-next-option";

export type OperatorFrictionResolution = "open" | "resolved" | "unknown";

export interface OperatorFrictionObservation {
  id: string;
  operatorRef: string;
  kind: OperatorFrictionKind;
  observedAt: string;
  eventRef: string;
  evidenceRefs: string[];
  resolution: OperatorFrictionResolution;
  /** Only valid for time-to-next-option observations. */
  durationMs?: number;
  provenance: ProvenanceRef;
}

export interface OperatorFrictionSummary {
  operatorRef: string;
  observationRefs: string[];
  evidenceRefs: string[];
  openObservationRefs: string[];
  conflictingDuplicateIds: string[];
  repeatedDeadEnds: number;
  failedHandoffs: number;
  contextReconstructions: number;
  unreachableOwners: number;
  mandatoryCostIncreases: number;
  irreversibleOnlyChoices: number;
  latestTimeToNextOptionMs: number | null;
}

function observationFingerprint(value: OperatorFrictionObservation): string {
  return JSON.stringify({
    operatorRef: value.operatorRef,
    kind: value.kind,
    observedAt: value.observedAt,
    eventRef: value.eventRef,
    evidenceRefs: [...value.evidenceRefs].sort(),
    resolution: value.resolution,
    durationMs: value.durationMs ?? null,
    provenance: value.provenance,
  });
}

export function summarizeOperatorFriction(
  observations: readonly OperatorFrictionObservation[],
): OperatorFrictionSummary {
  if (observations.length === 0) {
    return {
      operatorRef: "",
      observationRefs: [],
      evidenceRefs: [],
      openObservationRefs: [],
      conflictingDuplicateIds: [],
      repeatedDeadEnds: 0,
      failedHandoffs: 0,
      contextReconstructions: 0,
      unreachableOwners: 0,
      mandatoryCostIncreases: 0,
      irreversibleOnlyChoices: 0,
      latestTimeToNextOptionMs: null,
    };
  }

  const operatorRef = observations[0]!.operatorRef;
  const byId = new Map<string, OperatorFrictionObservation>();
  const conflictingDuplicateIds = new Set<string>();

  for (const observation of observations) {
    if (observation.operatorRef !== operatorRef) {
      throw new Error("operator friction projection cannot mix operator refs");
    }

    const existing = byId.get(observation.id);
    if (!existing) {
      byId.set(observation.id, observation);
      continue;
    }

    if (observationFingerprint(existing) !== observationFingerprint(observation)) {
      conflictingDuplicateIds.add(observation.id);
    }
  }

  const unique = [...byId.values()];
  const countOpen = (kind: OperatorFrictionKind) =>
    unique.filter((item) => item.kind === kind && item.resolution === "open").length;

  const timed = unique
    .filter(
      (item) =>
        item.kind === "time-to-next-option" &&
        typeof item.durationMs === "number" &&
        Number.isFinite(item.durationMs),
    )
    .sort((a, b) => Date.parse(a.observedAt) - Date.parse(b.observedAt));

  return {
    operatorRef,
    observationRefs: unique.map((item) => item.id),
    evidenceRefs: [...new Set(unique.flatMap((item) => item.evidenceRefs))],
    openObservationRefs: unique
      .filter((item) => item.resolution === "open")
      .map((item) => item.id),
    conflictingDuplicateIds: [...conflictingDuplicateIds],
    repeatedDeadEnds: countOpen("repeated-dead-end"),
    failedHandoffs: countOpen("failed-handoff"),
    contextReconstructions: countOpen("context-reconstruction"),
    unreachableOwners: countOpen("unreachable-owner"),
    mandatoryCostIncreases: countOpen("mandatory-cost-increase"),
    irreversibleOnlyChoices: countOpen("irreversible-only-choice"),
    latestTimeToNextOptionMs: timed.at(-1)?.durationMs ?? null,
  };
}
