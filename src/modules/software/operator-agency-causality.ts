// Operator-agency causal projection.
//
// This adapter binds an already-recorded operator-agency observation to the
// existing Atlas causality vocabulary. It never promotes correlation to cause,
// never invents evidence, and never creates a second history mechanism.

import type { Hypothesis, EvidenceBundle } from "./causality";
import { k, u } from "./types";
import type { OperatorAgencyObservation } from "./operator-agency";
import type { OperatorFrictionSummary } from "./operator-friction";

export interface OperatorAgencyCausalCandidate {
  id: string;
  statement: string;
  counterfactual: string;
  discriminatingTest?: string;
  supportingEvidenceIds?: readonly string[];
  contradictingEvidenceIds?: readonly string[];
}

export interface OperatorAgencyCausalProjection {
  observationRef: string;
  sourceEventRefs: string[];
  frictionObservationRefs: string[];
  hypotheses: Hypothesis[];
  evidenceBundle: EvidenceBundle;
  causalAttributionMade: false;
}

const unique = (values: readonly string[]) =>
  [...new Set(values.map((value) => value.trim()).filter(Boolean))];

export function projectOperatorAgencyCausality(input: {
  observation: OperatorAgencyObservation;
  friction: OperatorFrictionSummary;
  sourceEventRefs: readonly string[];
  candidates: readonly OperatorAgencyCausalCandidate[];
  nextVerificationStep: string;
}): OperatorAgencyCausalProjection {
  if (input.friction.operatorRef && input.friction.operatorRef !== input.observation.operatorRef) {
    throw new Error("operator-agency causal projection cannot mix operator refs");
  }

  const sourceEventRefs = unique(input.sourceEventRefs);
  const evidenceRefs = unique([
    ...input.observation.evidenceRefs,
    ...input.friction.evidenceRefs,
  ]);

  const hypotheses: Hypothesis[] = input.candidates.map((candidate) => ({
    id: candidate.id,
    aboutObservationIds: [input.observation.id],
    statement: candidate.statement,
    status: "open",
    strength: "recorded",
    transmissionPaths: [],
    supportingEvidenceIds: unique(candidate.supportingEvidenceIds ?? []),
    contradictingEvidenceIds: unique(candidate.contradictingEvidenceIds ?? []),
    counterfactual: candidate.counterfactual,
    discriminatingTest: candidate.discriminatingTest
      ? k(candidate.discriminatingTest, input.observation.provenance)
      : u("not-yet-declared", "No discriminating test has been declared for this candidate."),
  }));

  const missingEvidence: string[] = [];
  if (sourceEventRefs.length === 0) {
    missingEvidence.push("No source event references were supplied.");
  }
  if (evidenceRefs.length === 0) {
    missingEvidence.push("No supporting or contradicting evidence references were supplied.");
  }
  if (hypotheses.length < 2) {
    missingEvidence.push(
      "Fewer than two candidate explanations were supplied; alternative explanations are not yet adequately represented.",
    );
  }

  const evidenceBundle: EvidenceBundle = {
    id: `agency-bundle:${input.observation.id}`,
    claim:
      "An operator-agency standing was recorded with linked friction/evidence context; no causal attribution has been established.",
    earliestProvenance: k(input.observation.observedAt, input.observation.provenance),
    timeline: [
      ...sourceEventRefs.map((eventRef) => ({
        at: input.observation.observedAt,
        what: `Source event reference: ${eventRef}`,
        posture: "contemporaneous" as const,
      })),
      {
        at: input.observation.observedAt,
        what: `Operator-agency observation recorded: ${input.observation.id}`,
        posture: "contemporaneous" as const,
      },
    ],
    evidenceIds: evidenceRefs,
    strongestAlternativeHypothesisId: u(
      "status-unknown",
      "Candidate explanations are preserved but deliberately not ranked by this adapter.",
    ),
    strongestSupportingEvidenceId:
      evidenceRefs.length > 0
        ? k(evidenceRefs[0]!, input.observation.provenance)
        : u("cannot-locate", "No evidence reference was supplied."),
    strongestContradictoryEvidenceId: u(
      "status-unknown",
      "Contradictory evidence must be identified explicitly; absence is not inferred.",
    ),
    missingEvidence,
    currentConfidence: "recorded",
    nextVerificationStep: input.nextVerificationStep,
  };

  return {
    observationRef: input.observation.id,
    sourceEventRefs,
    frictionObservationRefs: [...input.friction.observationRefs],
    hypotheses,
    evidenceBundle,
    causalAttributionMade: false,
  };
}
