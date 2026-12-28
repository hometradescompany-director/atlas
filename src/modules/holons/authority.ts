import {
  canAct,
  validateAuthorityEnvelope,
  type AuthorityEnvelope,
  type HolonStage,
} from "./stages";

export type IntentEvidence = {
  /** Stable reference to the event/instruction that carries present-tense intent. */
  eventRef: string;
  /** Action/scope keys explicitly authorised by the current event. */
  authorisedActions: string[];
};

export type CapabilityEvidence = {
  /** Stable capability identifier already owned by the capability/holon graph. */
  capabilityRef: string;
  /** Evidence that the actor/tool can actually reach the requested state. */
  available: boolean;
  /** Provenance pointer for the capability observation. */
  evidenceRef: string;
};

export type ConsequenceEnvelope = {
  /** Requested action remains inside the currently declared consequence boundary. */
  withinBoundary: boolean;
  /** Consequences remain reversible by the declared AuthorityEnvelope mechanism. */
  reversible: boolean;
};

export type EffectiveAuthorityInput = {
  stage: HolonStage;
  capability: CapabilityEvidence;
  delegation: Partial<AuthorityEnvelope> | null | undefined;
  intent: IntentEvidence | null | undefined;
  requestedAction: string;
  observedAt: string;
  consequence: ConsequenceEnvelope;
};

export type EffectiveAuthorityDecision = {
  allowed: boolean;
  missing: string[];
  reasons: string[];
  /** The least-mutating fallback Atlas may still use without widening authority. */
  fallback: "inspect_propose" | null;
};

/**
 * Pure evaluator for Intent-Bound Authority (IBA-0).
 *
 * Effective action authority is the intersection of:
 *   CAN (technical capability)
 *   MAY (complete standing delegation)
 *   NOW (current event intent)
 *   scope + time + consequence boundaries
 *
 * This function grants nothing and persists nothing. It only evaluates evidence
 * already owned elsewhere. A positive result is not a promotion receipt.
 */
export function evaluateEffectiveAuthority(
  input: EffectiveAuthorityInput,
): EffectiveAuthorityDecision {
  const missing: string[] = [];
  const reasons: string[] = [];

  if (!canAct(input.stage)) {
    missing.push("acting_stage");
    reasons.push(`Holon stage "${input.stage}" cannot act.`);
  }

  if (!input.capability.available) {
    missing.push("technical_capability");
    reasons.push(`Capability "${input.capability.capabilityRef}" is not currently evidenced as available.`);
  }

  if (!input.capability.evidenceRef) {
    missing.push("capability_evidence");
    reasons.push("Technical capability lacks a provenance/evidence reference.");
  }

  const delegationCheck = validateAuthorityEnvelope(input.delegation);
  if (!delegationCheck.valid) {
    for (const field of delegationCheck.missing) {
      missing.push(`delegation.${field}`);
    }
    reasons.push(
      `Standing delegation is incomplete: ${delegationCheck.missing.join(", ")}.`,
    );
  }

  const envelope = input.delegation;
  if (delegationCheck.valid && envelope) {
    if (!envelope.scope?.includes(input.requestedAction)) {
      missing.push("delegation.scope_match");
      reasons.push(
        `Requested action "${input.requestedAction}" is outside the delegated scope.`,
      );
    }

    const observedAt = Date.parse(input.observedAt);
    const expiresAt = Date.parse(envelope.expiresAt ?? "");
    if (!Number.isFinite(observedAt) || !Number.isFinite(expiresAt)) {
      missing.push("delegation.time_validity");
      reasons.push("Delegation time bounds are not valid ISO timestamps.");
    } else if (observedAt >= expiresAt) {
      missing.push("delegation.unexpired");
      reasons.push("Standing delegation has expired.");
    }
  }

  if (!input.intent?.eventRef) {
    missing.push("intent.event_ref");
    reasons.push("No current event/instruction is identified as the source of present intent.");
  }

  if (!input.intent?.authorisedActions?.includes(input.requestedAction)) {
    missing.push("intent.action_match");
    reasons.push(
      `Current event does not authorise "${input.requestedAction}".`,
    );
  }

  if (!input.consequence.withinBoundary) {
    missing.push("consequence.boundary");
    reasons.push("Requested action exceeds the declared consequence boundary.");
  }

  if (!input.consequence.reversible) {
    missing.push("consequence.reversibility");
    reasons.push("Requested action is not reversible under the declared delegation.");
  }

  const uniqueMissing = [...new Set(missing)];
  const allowed = uniqueMissing.length === 0;

  return {
    allowed,
    missing: uniqueMissing,
    reasons,
    fallback: allowed ? null : "inspect_propose",
  };
}
