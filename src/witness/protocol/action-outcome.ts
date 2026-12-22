/**
 * Witness: bounded classification of action evidence.
 *
 * An attempted external action is not evidence of a delivered outcome.
 * Pure function: no writes, dispatch, authority escalation or inference from intent.
 */
export type ActionEvidence =
  | { readonly kind: "not_attempted" }
  | { readonly kind: "attempted"; readonly attemptedAt: string }
  | { readonly kind: "failed"; readonly attemptedAt: string; readonly reason: string }
  | { readonly kind: "completed"; readonly completedAt: string; readonly receiptId: string };

export type OutcomeEvidence =
  | { readonly kind: "not_verified" }
  | { readonly kind: "verified"; readonly verifiedAt: string; readonly evidenceId: string };

export type EvidenceStanding = "not_attempted" | "attempted" | "failed" | "action_completed" | "outcome_verified";

function nonEmpty(value: string): boolean {
  return value.trim().length > 0;
}

/**
 * Invalid or contradictory records fail closed rather than being promoted.
 * A verified outcome must be linked to a completed action and independent evidence.
 */
export function classifyEvidence(action: ActionEvidence, outcome: OutcomeEvidence): EvidenceStanding {
  if (action.kind === "not_attempted") return "not_attempted";
  if (action.kind === "attempted") return "attempted";
  if (action.kind === "failed") return "failed";
  if (!nonEmpty(action.receiptId) || !nonEmpty(action.completedAt)) return "attempted";
  if (outcome.kind === "verified" && nonEmpty(outcome.evidenceId) && nonEmpty(outcome.verifiedAt)) {
    return "outcome_verified";
  }
  return "action_completed";
}
