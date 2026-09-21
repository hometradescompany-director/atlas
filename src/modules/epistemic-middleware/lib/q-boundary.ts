// C18 extension — Q Boundary: continuity under model failure.
//
// A "Q event" is NOT a privileged event and never grants authority.
// It is an observation whose existence or effects cannot currently be
// reconciled with the system's active explanatory model without inventing facts.
//
// This module is pure policy. No storage, no I/O, no events, no autonomous action.

export const Q_BOUNDARY_CONTRACT = "QBoundary/v0" as const;

export type ModelFailureStanding =
  | "within_model"
  | "model_strain"
  | "model_failure"
  | "resolved";

export type ContinuityPosture =
  | "proceed_normally"
  | "observe_reversibly"
  | "hold_and_investigate"
  | "resume_after_resolution";

export interface QBoundaryInput {
  observationId: string;
  statement: string;
  /** True only when the observation itself is captured or otherwise evidenced. */
  observationCaptured: boolean;
  /** Number of explicit model assumptions contradicted or left unaccounted for. */
  modelAssumptionsViolated: number;
  /** Number of independent recurrences. Recurrence raises attention, not truth. */
  recurrenceCount: number;
  /** Whether a conventional explanation has already reconciled the observation. */
  conventionalResolutionFound: boolean;
  /**
   * Whether continuing the dependent operation could cause irreversible
   * external effect while the model is unresolved.
   */
  irreversibleConsequenceRisk: boolean;
  /**
   * Whether the proposed next action is already authorised under ordinary
   * permission/governance rules. Q never supplies missing authority.
   */
  ordinaryAuthorityPresent: boolean;
}

export interface QBoundaryAssessment {
  observationId: string;
  standing: ModelFailureStanding;
  posture: ContinuityPosture;
  preserveObservation: boolean;
  preserveAlternatives: true;
  mayPromoteToFact: false;
  mayPromoteToCausality: false;
  grantsAuthority: false;
  broadensScope: false;
  bypassesPermission: false;
  requiresReversibleAction: boolean;
  reason: string;
}

export function assessQBoundary(input: QBoundaryInput): QBoundaryAssessment {
  if (input.conventionalResolutionFound) {
    return {
      observationId: input.observationId,
      standing: "resolved",
      posture: "resume_after_resolution",
      preserveObservation: input.observationCaptured,
      preserveAlternatives: true,
      mayPromoteToFact: false,
      mayPromoteToCausality: false,
      grantsAuthority: false,
      broadensScope: false,
      bypassesPermission: false,
      requiresReversibleAction: false,
      reason:
        "The observation has a conventional resolution. Preserve the event and resolution lineage; normal authority and ordinary execution rules govern from here.",
    };
  }

  const modelFailure =
    input.observationCaptured && input.modelAssumptionsViolated > 0;

  if (!modelFailure) {
    return {
      observationId: input.observationId,
      standing: "within_model",
      posture: "proceed_normally",
      preserveObservation: input.observationCaptured,
      preserveAlternatives: true,
      mayPromoteToFact: false,
      mayPromoteToCausality: false,
      grantsAuthority: false,
      broadensScope: false,
      bypassesPermission: false,
      requiresReversibleAction: false,
      reason:
        "No evidenced model failure is established. Treat the observation under the ordinary C18 pipeline.",
    };
  }

  const standing: ModelFailureStanding =
    input.modelAssumptionsViolated >= 2 || input.recurrenceCount >= 2
      ? "model_failure"
      : "model_strain";

  const mustHold =
    input.irreversibleConsequenceRisk || !input.ordinaryAuthorityPresent;

  return {
    observationId: input.observationId,
    standing,
    posture: mustHold ? "hold_and_investigate" : "observe_reversibly",
    preserveObservation: true,
    preserveAlternatives: true,
    mayPromoteToFact: false,
    mayPromoteToCausality: false,
    grantsAuthority: false,
    broadensScope: false,
    bypassesPermission: false,
    requiresReversibleAction: true,
    reason: mustHold
      ? "The current model cannot honestly reconcile the observation, so dependent irreversible or unauthorised action is held. Preserve the event, alternatives and violated assumptions until evidence resolves the gap."
      : "The current model is strained or failed, but ordinary authority already exists and the next step is reversible. Continue only as observation/investigation; Q does not enlarge scope or evidentiary standing.",
  };
}
