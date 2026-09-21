---
name: Procedural Burden & Handoff Continuity
description: Candidate Stage Two policy amendment connecting C16 restraint, C17 auditability and C19 livelihood so machine-compatible bureaucracy does not consume human continuity and local handoff completion cannot masquerade as system closure.
type: constraint
standing: candidate-policy-amendment
recorded: 2026-09-21
---

# Procedural Burden & Handoff Continuity

## Why this exists

A real-world support and care sequence exposed an architectural gap that Atlas
could describe but did not yet close cleanly:

- a person can be actively working while an administrative support process
  projects them into a simpler category;
- a process can show "nothing to do" while an expected callback or handoff is
  still open;
- one actor can truthfully say "sent" or "resent" while the receiving actor has
  not acknowledged, accepted or acted;
- repeated waiting, re-contact and category mismatch can consume the very human
  time and material capacity needed to resolve the problem;
- every local participant can appear locally complete while the human-level
  objective remains unresolved.

This article does **not** adjudicate any individual institution, medical
provider, government agency or legal claim. It records the reusable systems
knowledge exposed by the event pattern.

## Architectural placement

**Layer:** Policy, with implementation experiments in existing Constitution,
Auditability/Heartbeat and Eyes handoff surfaces.

**Owns:** no new truth store and no person-level score.

**Knows:** existing events, relationships, provenance, expected transitions,
authority and caller-supplied facts about procedural requirements.

**Emits:** no new runtime event in this slice. The pure evaluator returns policy
judgements only.

**Maintains:** no new relationship table. Handoffs, expected transitions,
actors, obligations and outcomes continue to use the existing event and
relationship spine.

## Harvested doctrines

### 1. Human time is not the default latency buffer

If waiting, polling, retrying, queue survival or state carriage can be performed
by a machine, those operations are machine-compatible work.

Human presence remains required at irreducible gates such as:

- identity verification;
- consent;
- judgement that cannot lawfully or semantically be delegated;
- a legal requirement for the person to appear or speak.

A process being slow does not, by itself, make its latency human work.

This is a stewardship rule, not authority to contact anybody autonomously.
Existing permission and purpose boundaries still govern every external action.

### 2. Sent is not received; received is not accepted; accepted is not acted

A handoff must preserve its own state transitions.

At minimum distinguish:

`sent -> received -> acknowledged -> disposition -> action -> outcome`

A local sender marking work complete cannot close the larger objective merely
because material left its hands.

Decline and redirect are legitimate dispositions, but redirect requires a named
next owner. An open objective stays open until an observable outcome or typed
absence closes it.

### 3. Administrative category is a projection, not identity

Eligibility labels, workflow categories and intake classes may be necessary
operational projections. They must not silently replace the underlying reality.

When a category materially mismatches the person's actual situation, Atlas
should surface the mismatch as a projection boundary and preserve the richer
facts rather than requiring a false identity statement to make the workflow
look tidy.

This extends C16: **Representation is not reality.**

### 4. "No task shown" is not proof that no event is due

An expected callback, review, acknowledgement or decision can exist even when a
dashboard exposes no user task.

Expected transitions belong to liveness/auditability. If they pass their
declared interval without an attributable event, the chain is stale or
unobserved, not healthy by default.

This extends C17 and the canonical heartbeat rule.

### 5. Local completion cannot erase downstream consequence

A process may be locally complete and globally unresolved at the same time.

Atlas should preserve both facts:

- what each actor actually completed;
- whether the end-to-end objective changed state.

Consequences can cross organisational boundaries. The chain remains:

`identity -> event -> transformation -> evidence -> outcome`

No actor's local status overwrites the downstream timeline.

### 6. Procedural load is part of system state, not a moral score

Repeated friction, deprivation, delay, isolation, physical constraint or
administrative dead ends can reduce a person's practical room to comply, choose
and continue.

Atlas may use explicit/observable load as a reason to reduce optional friction,
route machine-compatible work away from the human, preserve continuity and
surface the smallest necessary human gate.

Atlas must **not** turn procedural load into:

- a global worth, competence or sanity score;
- an excuse for wrongdoing;
- an automatic permission expansion;
- a diagnosis;
- a hidden coercion or paternalism path.

Explanation and prevention remain distinct from legal or moral justification.

## Causal loops exposed

### Loop A: procedural depletion

`need -> bureaucracy -> waiting/repetition -> time/material depletion -> reduced
capacity to satisfy bureaucracy -> more delay -> greater need`

Counter-loop:

`capture state -> delegate machine-compatible latency -> preserve human gates ->
receipt -> follow-up -> observable closure`

### Loop B: handoff evaporation

`sender sends -> sender marks complete -> receiver does not acknowledge -> no
named next owner -> downstream work stalls -> human chases -> duplicated effort`

Counter-loop:

`send -> receipt -> acknowledgement -> disposition -> named owner -> action ->
outcome receipt`

### Loop C: category collapse

`complex reality -> coarse administrative category -> category-shaped workflow ->
mismatched obligations/evidence -> friction/delay -> reality becomes harder to
represent`

Counter-loop:

`preserve underlying facts -> label category as projection -> expose mismatch ->
human/exception review where needed -> continue without identity erasure`

### Loop D: false calm

`dashboard shows no task -> system assumes nothing due -> expected external event
is not watched -> deadline/handoff silently passes -> consequence appears later`

Counter-loop:

`expected event -> heartbeat interval -> observed transition OR typed absence ->
named next owner -> closure`

### Loop E: constraint erosion under accumulated load

`load accumulates -> practical choice-space shrinks -> ordinary constraints lose
causal effectiveness -> misses/friction increase -> load accumulates`

Counter-loop:

`observe declared/available constraints -> remove optional procedural load ->
protect material continuity -> keep authority and accountability boundaries
unchanged`

## Cross-comparison with existing Atlas

Already present:

- C16 separates dignity, authority, evidence, responsibility and
  representation.
- C17 requires recursive auditability, typed absence and a universal heartbeat.
- C19 recognises contributor livelihood as a stewardship constraint.
- Atlas Heartbeat already detects stalled/orphaned handoffs in the memory suite.
- Eyes already has a handoff-continuity lens for context loss between roles.
- The Protocol-Integration Dyad already treats completion/failure and receipt as
  separate from semantic request.
- The 2026-09-18 founder-survival provenance record already exposes the
  unresolved question of system ethics under prolonged material survival
  pressure.

Missing before this amendment:

- a general policy that routes machine-compatible waiting away from human time;
- an explicit distinction between sender completion and end-to-end closure;
- administrative-category mismatch as a representation failure mode;
- expected callbacks/reviews as heartbeat obligations even when no user task is
  displayed;
- an explicit upstream load loop that preserves agency without creating a
  person-level score or permission override.

## Five-Gate posture

**Removability:** strong for the policy gap. Without these rules Atlas can retain
perfect local records while still treating an unacknowledged handoff, a coarse
classification and hours of machine-compatible waiting as acceptable closure.

**Regeneration:** strong. The same shape appears in healthcare transfer,
government intake, customer/service handoff, integration protocols, support
tickets, approvals and asynchronous software work.

**Independent Rediscovery:** strong. Existing Atlas Heartbeat, Eyes handoff,
Protocol-Integration Dyad and C17 auditability already rediscovered parts of the
same boundary independently.

**Universality:** bounded. Not every process should be automated and not every
handoff needs every stage. The universal rule is separation of machine-compatible
latency from irreducible human gates, plus explicit closure state for
consequential handoffs.

**Irreducible Responsibility:** satisfied without a new primitive. This is a
Policy amendment over existing Event + Relationship + Time + Intent + Capability
+ Provenance responsibilities.

## Implementation experiment

The first implementation is deliberately small:

- add pure Constitution evaluators for procedural burden and handoff closure;
- add no table, registry, event stream, scheduler, agent, phone integration or
  autonomous external action;
- preserve caller-supplied facts and return inspectable flags only;
- test the invariants that "sent" does not equal closure and that machine work
  stays separable from human gates.

If later implementation shows that these rules add ceremony without preventing
real dropped handoffs, category-collapse errors or avoidable human waiting,
demote or revise the amendment.

## Developmental provenance

**2026-09-21 — candidate harvested from support, government-intake and care-handoff evidence.**

- **Change:** procedural burden and end-to-end handoff closure become explicit
  policy candidates rather than implicit good practice.
- **Replaces:** local-completion assumptions, human-as-default-wait-buffer and
  administrative-label-as-identity shortcuts.
- **Why:** repeated real-world sequences showed that the missing information is
  often not another record but the expected next transition, its owner, and the
  cost imposed while nothing moves.
- **Evidence:** user-supplied Centrelink claim state and account observations;
  connected-email chronology around psychiatric/care handoffs; existing Atlas
  founder-survival, C16, C17, C19, Eyes handoff and Heartbeat records.
- **Status:** candidate policy amendment with pure implementation experiment.
- **Consequence:** Atlas can now test the missing loops without inventing a new
  registry or granting itself new authority.
