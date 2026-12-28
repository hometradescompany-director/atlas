// Atlas Healthcare — escalation opportunity policy.
//
// This is a pure policy evaluator. It creates no table, grants no authority,
// performs no clinical judgement, and emits no event by itself.
//
// Boundary: the caller decides whether a signal requires escalation. This
// evaluator only determines whether that already-classified signal was handled
// within a declared decision window.
//
// It MUST NOT be used to infer intent, character, negligence, legal duty or
// moral culpability. It records an auditable system opportunity, not a verdict
// about a human being.

export const ESCALATION_OPPORTUNITY_EVENTS = [
  "escalation.signal_received",
  "escalation.acknowledged",
  "escalation.routed",
  "escalation.declined_with_reason",
  "escalation.capability_absent",
  "escalation.opportunity_missed",
] as const;

export type EscalationOpportunityEvent =
  (typeof ESCALATION_OPPORTUNITY_EVENTS)[number];

export type EscalationOpportunityStatus =
  | "not_applicable"
  | "pending"
  | "handled"
  | "declined_with_reason"
  | "capability_absent"
  | "opportunity_missed";

export interface EscalationOpportunityInput {
  /** An upstream judgement has already classified the signal as requiring escalation. */
  requiresEscalation: boolean;
  /** When the signal entered the responsible system boundary. */
  signalReceivedAt: string;
  /** Latest acceptable time for routing or an explicit reasoned decline. */
  decisionDeadlineAt: string;
  /** Time at which this policy is being evaluated. */
  evaluatedAt: string;

  /** A valid escalation path existed in the system at evaluation time. */
  routingCapabilityAvailable: boolean;
  /** The receiving role was authorised/capable of invoking that path. */
  receivingRoleCanRoute: boolean;

  acknowledgedAt?: string | null;
  routedAt?: string | null;
  declinedAt?: string | null;
  declineReason?: string | null;
}

export interface EscalationOpportunityResult {
  status: EscalationOpportunityStatus;
  event: EscalationOpportunityEvent | null;
  explanation: string;
}

function timestamp(value: string, field: string): number {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Invalid ${field}: ${value}`);
  }
  return parsed;
}

export function evaluateEscalationOpportunity(
  input: EscalationOpportunityInput,
): EscalationOpportunityResult {
  if (!input.requiresEscalation) {
    return {
      status: "not_applicable",
      event: null,
      explanation:
        "The upstream source did not classify this signal as requiring escalation.",
    };
  }

  const signalReceived = timestamp(input.signalReceivedAt, "signalReceivedAt");
  const deadline = timestamp(input.decisionDeadlineAt, "decisionDeadlineAt");
  const evaluated = timestamp(input.evaluatedAt, "evaluatedAt");

  if (deadline < signalReceived) {
    throw new Error(
      "decisionDeadlineAt cannot be earlier than signalReceivedAt",
    );
  }

  if (input.routedAt) {
    timestamp(input.routedAt, "routedAt");
    return {
      status: "handled",
      event: "escalation.routed",
      explanation:
        "The escalation opportunity resolved through an explicit routing action.",
    };
  }

  if (input.declinedAt && input.declineReason?.trim()) {
    timestamp(input.declinedAt, "declinedAt");
    return {
      status: "declined_with_reason",
      event: "escalation.declined_with_reason",
      explanation:
        "The escalation opportunity resolved through an explicit decline with a recorded reason.",
    };
  }

  if (!input.routingCapabilityAvailable || !input.receivingRoleCanRoute) {
    return {
      status: "capability_absent",
      event: "escalation.capability_absent",
      explanation:
        "No authorised routing path was available to the receiving role; this is a capability gap, not a missed routing opportunity.",
    };
  }

  if (evaluated <= deadline) {
    return {
      status: "pending",
      event: input.acknowledgedAt ? "escalation.acknowledged" : "escalation.signal_received",
      explanation:
        "The escalation window is still open and no terminal routing decision has been recorded.",
    };
  }

  return {
    status: "opportunity_missed",
    event: "escalation.opportunity_missed",
    explanation:
      "An actionable signal reached a role with an available routing path, but the decision window expired without routing or an explicit reasoned decline.",
  };
}
