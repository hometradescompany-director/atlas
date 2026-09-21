# Q Boundary — continuity under model failure

## Status

Candidate amendment under C18 Epistemic Middleware and the C17 Preserve the Path
clarification. Pure evaluator only. No schema, no new registry, no event type,
no runtime authority.

"Q" is a mnemonic for the Star Trek figure who can disrupt the apparent rules
of a world. It is deliberately **not** an identity with privileges.

## Problem

A continuity system fails if its only legal states are:

1. the current model explains the event; or
2. the event is discarded because the model cannot explain it.

That binary forces either denial or fabrication.

Atlas already contains the missing pieces:

- C17: an unexplained anomaly is neither proof nor noise;
- C18: an experience may be a valid observation while its interpretation
  remains hypothesis;
- Constitution: unknown actions fail closed;
- Permissions: AI agents are actors, not exceptions;
- developmental provenance: no hidden exception path is created merely because
  a founder, steward or system experiences pressure.

The Q Boundary joins those rules without creating a new source of truth.

## Core rule

> When an evidenced observation cannot be reconciled with the active model,
> preserve the observation, mark the model failure, preserve alternatives, and
> narrow action to the reversible and already-authorised. Never turn model
> failure into authority.

This is **model failure without authority failure**.

## Four-question gate

### What does it own?

Nothing authoritative. It classifies whether a caller-supplied observation is
inside the active explanatory model, straining it, or currently outside it.

### What does it know?

The observation, explicit violated assumptions, recurrence, whether a
conventional resolution has been found, consequence reversibility and whether
ordinary authority already exists.

### What events does it emit?

None in v0.

### What relationships does it maintain?

None persistently. A future durable anomaly register would reference:

`observation -> violated model assumption -> hypotheses -> evidence -> resolution`

That register remains deferred under Preserve the Path.

## The non-sovereign exception principle

Q is not:

- a founder override;
- an AI override;
- an Alice override;
- a Swarm override;
- a permission bypass;
- a capability escalator;
- an emergency root account;
- a "magic happened, therefore anything goes" clause.

No identity at any level may invoke unresolved model failure to gain capability,
scope, permission or evidentiary standing.

If ordinary authority is missing, Q **holds**.

If the next action is irreversible, Q **holds**.

If ordinary authority exists and the next step is reversible, Q permits only
continued observation/investigation under the same existing scope.

## Why the boundary exists

Engineering systems routinely meet events their models did not predict:

- sensor readings outside expected ranges;
- clocks or distributed systems producing surprising orderings;
- stale or contradictory authoritative-looking views;
- unknown external actors;
- novel failure combinations;
- out-of-distribution inputs;
- scientific observations that do not fit an accepted model.

The correct response is not to call every anomaly impossible, and not to promote
every anomaly into a new law.

The system must be able to say:

> "This happened according to the evidence we have. Our current explanation is
> inadequate. We are preserving the event without pretending to understand it."

That sentence is the continuity escape hatch.

## Relation to quantum metaphors

Quantum mechanics is useful here only as a **metaphor for model humility**.

The double-slit experiment and quantum superposition do not establish that
arbitrary macroscopic rule-breaking events will occur, nor do they justify
"anything is possible." They do establish, historically, that a successful
model can require concepts that conflict with ordinary intuition.

The doctrine therefore extracts this engineering lesson only:

> A model's inability to represent an observation is not proof that the
> observation is false. It is also not proof that the model-breaking
> interpretation is true.

Preserve the mismatch. Investigate it.

## Q Boundary states

- `within_model` — no evidenced model failure established.
- `model_strain` — one explicit assumption is unaccounted for.
- `model_failure` — multiple assumptions are violated or the anomaly recurs.
- `resolved` — a later explanation reconciles the event.

Recurrence raises investigative attention only. It does not promote causality.

## Allowed postures

- `proceed_normally`
- `observe_reversibly`
- `hold_and_investigate`
- `resume_after_resolution`

There is deliberately no `override`, `god_mode`, `break_glass_authority`
or equivalent state.

## Continuity consequence

An impossible-looking event must be allowed to remain in history as an
impossible-looking event.

Later resolution appends the explanation. It does not edit the anomaly out of
the past.

That is the point of the boundary:

**reality may surprise the model; surprise may never authorise the actor.**
