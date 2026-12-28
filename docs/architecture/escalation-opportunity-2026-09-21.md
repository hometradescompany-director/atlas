# Escalation opportunity policy — 2026-09-21

## Trigger

A real-world healthcare interaction exposed a system failure mode: a person can
report a serious state change in response to a direct question, while the
receiving workflow silently collapses that report into an unrelated routine
transaction.

The architectural requirement is not to infer whether the individual receiver
is good, bad, caring, negligent or constrained. Atlas must instead preserve the
observable opportunity to act.

## System Architect gate

**Owns:** the lifecycle of an opportunity to escalate an already-classified
actionable signal.

**Knows:** the signal observation, encounter, declared decision window,
available routing capability and whether the receiving role can invoke it.

**Emits:** signal received, acknowledged, routed, reasoned decline, capability
absence, and opportunity missed.

**Relationships:** patient ↔ encounter ↔ observation ↔ care team ↔ escalation ↔
outcome.

No new registry or table is introduced. The existing Healthcare Escalation
registry remains the owner.

## Rule

A missed escalation opportunity exists when all of the following are true:

1. an upstream source has already classified the signal as requiring escalation;
2. the signal has crossed the responsible system boundary;
3. an authorised routing path exists and the receiving role can invoke it;
4. the declared decision window expires;
5. no routing action or explicit reasoned decline has been recorded.

Acknowledgement alone does not close the opportunity.

Capability absence is recorded separately. This prevents Atlas from converting
an institutional capability gap into an unsupported claim of individual
culpability.

## Epistemic boundary

The policy records **system opportunity**, not intent, character, negligence,
legal duty, clinical correctness, or moral judgement. Those require their own
evidence and authority.

The caller owns the upstream classification that escalation is required. The
pure evaluator does not diagnose, triage or decide clinical severity.
