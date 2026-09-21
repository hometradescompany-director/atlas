// C16/C17/C19 bridge — procedural burden and handoff continuity.
//
// Pure policy evaluation over caller-supplied facts. No storage, events, I/O,
// autonomous contact or authority grant.
//
// Core invariants:
// - Human time is not the default buffer for machine-compatible waiting.
// - A sender saying "sent" is not proof of receipt, acceptance, action or outcome.
// - Administrative categories are projections, not the person or situation.
// - Material load may matter to system design without becoming a worth score,
//   excuse, diagnosis or permission override.

import type {
  HandoffContinuityAssessment,
  HandoffContinuityInput,
  ProceduralBurdenAssessment,
  ProceduralBurdenInput,
} from "../types";

export function assessProceduralBurden(input: ProceduralBurdenInput): ProceduralBurdenAssessment {
  const delegableOperations: ProceduralBurdenAssessment["delegableOperations"] = [];
  if (input.machineCanWait) delegableOperations.push("wait");
  if (input.machineCanPoll) delegableOperations.push("poll");
  if (input.machineCanRetry) delegableOperations.push("retry");
  if (input.machineCanCarryState) delegableOperations.push("carry_state");

  const humanGates: ProceduralBurdenAssessment["humanGates"] = [];
  if (input.requiresHumanIdentity) humanGates.push("identity_verification");
  if (input.requiresHumanConsent) humanGates.push("consent");
  if (input.requiresHumanJudgement) humanGates.push("irreducible_judgement");
  if (input.legallyRequiresHumanPresence) humanGates.push("legal_requirement");

  const projectionMismatch = input.administrativeCategoryMatchesReality === false;
  const orphanedExpectedEvent = input.expectedCallbackOverdue === true;
  const nextOwnerUnknown = input.nextOwnerKnown === false;
  const waitMinutes = Math.max(0, input.humanWaitMinutes ?? 0);
  const repeatContacts = Math.max(0, input.repeatedHumanContacts ?? 0);

  const flags: string[] = [];
  if (delegableOperations.length > 0) {
    flags.push("machine_compatible_work_present");
  }
  if (waitMinutes > 0) {
    flags.push("human_time_consumed_by_process_latency");
  }
  if (repeatContacts > 1) {
    flags.push("repeated_human_recontact");
  }
  if (projectionMismatch) {
    flags.push("administrative_projection_mismatch");
  }
  if (orphanedExpectedEvent) {
    flags.push("expected_event_overdue");
  }
  if (nextOwnerUnknown) {
    flags.push("next_owner_unknown");
  }

  const requiresFollowUp = orphanedExpectedEvent || nextOwnerUnknown || projectionMismatch;

  return {
    process: input.process,
    machineDelegable: delegableOperations.length > 0,
    delegableOperations,
    humanPresenceRequired: humanGates.length > 0,
    humanGates,
    projectionMismatch,
    orphanedExpectedEvent,
    requiresFollowUp,
    burdenFlags: flags,
    humanTimeAtRiskMinutes: waitMinutes,
    reason:
      delegableOperations.length === 0
        ? "No machine-compatible waiting, polling, retry or state-carrying work was established."
        : "Machine-compatible procedural work should be separated from human-only gates. Human identity, consent, judgement and legal presence remain human; waiting, polling, retry and state carriage do not become human work merely because a process is slow.",
  };
}

export function assessHandoffContinuity(input: HandoffContinuityInput): HandoffContinuityAssessment {
  const disposition = input.disposition ?? "unknown";
  const sent = input.sent === true;
  const received = input.received === true;
  const acknowledged = input.acknowledged === true;
  const nextOwnerKnown = input.nextOwnerKnown !== false;

  const responsibilityTransferred =
    sent && received && acknowledged && disposition === "accepted";

  const handoffClosed =
    sent &&
    received &&
    acknowledged &&
    (
      (disposition === "accepted" && input.actionCompleted === true) ||
      disposition === "declined" ||
      (disposition === "redirected" && nextOwnerKnown)
    );

  const objectiveClosed = handoffClosed && input.outcomeObserved === true;
  const localCompletionOnly = input.senderMarkedComplete === true && !objectiveClosed;

  let status: HandoffContinuityAssessment["status"];
  if (!sent) status = "not_started";
  else if (input.expectedByPassed && !handoffClosed) status = "stalled";
  else if (!received) status = "in_transit";
  else if (!acknowledged || disposition === "unknown") status = "unacknowledged";
  else if (disposition === "accepted" && input.actionCompleted !== true) status = "accepted_pending_action";
  else if (disposition === "redirected" && !nextOwnerKnown) status = "redirected_pending_owner";
  else if (handoffClosed && !objectiveClosed) status = "handoff_resolved_objective_open";
  else status = "closed";

  const flags: string[] = [];
  if (sent && !received) flags.push("sent_not_received");
  if (received && !acknowledged) flags.push("received_not_acknowledged");
  if (acknowledged && disposition === "unknown") flags.push("acknowledged_without_disposition");
  if (disposition === "accepted" && input.actionCompleted !== true) flags.push("accepted_not_acted");
  if (input.actionCompleted && !input.outcomeObserved) flags.push("action_without_observed_outcome");
  if (disposition === "redirected" && !nextOwnerKnown) flags.push("redirect_without_named_owner");
  if (localCompletionOnly) flags.push("sender_marked_complete_before_objective_closed");
  if (input.expectedByPassed && !objectiveClosed) flags.push("expected_transition_overdue");

  return {
    handoff: input.handoff,
    status,
    responsibilityTransferred,
    handoffClosed,
    objectiveClosed,
    localCompletionOnly,
    requiresFollowUp: !objectiveClosed,
    flags,
    reason: objectiveClosed
      ? "The handoff and its objective have observable closure."
      : "Local completion is not objective closure. Preserve the open chain until receipt, acknowledgement, disposition, action where required, and an observable outcome are accounted for.",
  };
}
