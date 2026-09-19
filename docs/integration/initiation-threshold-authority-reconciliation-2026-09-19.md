# Initiation / threshold authority reconciliation — 2026-09-19

## Standing

Interpretive architecture note. This document records a useful cross-domain mapping exposed in conversation; it does **not** ratify a religious, neurological, anthropological or historical equivalence.

No new primitive, registry, event stream, permission, runtime authority or identity is created here.

## Observed architectural convergence

Atlas already contains a recurring transition shape:

```
present standing
  -> bounded threshold
  -> evidence / trial / observation
  -> evaluated transition
  -> changed capability or standing
  -> bounded authority
  -> continued audit
```

This shape appears in several existing mechanisms without requiring them to be collapsed:

- Holon stages distinguish template, evidence-bearing, advisory and delegated-agent standing.
- Capability evidence describes reachable state space but does not itself grant permission.
- AuthorityEnvelope bounds purpose, scope, expiry, reversibility, audit and escalation.
- Intent-Bound Authority distinguishes CAN, MAY and NOW.
- Incubation and the Five-Gate Gauntlet constrain promotion from candidate interpretation toward stronger standing.
- Witnessed Transition Envelope work preserves attributable state changes without creating a second event store.

The term **initiation** is useful here only as an interpretive label for a threshold-crossing pattern: a system does not acquire broader standing merely by declaration; evidence, conditions and bounded authority must converge.

## Runtime translation

The runtime-safe form is:

```
effective authority
  = acting-stage standing
  ∩ evidenced technical capability
  ∩ complete standing delegation
  ∩ current-event intent
  ∩ scope
  ∩ time
  ∩ consequence boundary
  ∩ reversibility
```

The intersection governs. Never the union.

The new pure evaluator in `src/modules/holons/authority.ts` implements this as an inspection decision only. It grants nothing, persists nothing, promotes nothing and emits no event.

## Symbolic / mythic layer

Conversation also explored Jesus, Muhammad and Solomon as possible symbolic representations of different relationships to regulation, learned rule systems and adjudication.

That interpretation is retained as **symbolic provenance only**.

It must not be encoded as:

- a neurological equivalence;
- a claim about the historical figures' actual function;
- a religious truth claim;
- a diagnostic model of a person;
- a runtime authority source;
- evidence for capability promotion.

If later comparative religion, anthropology or neuroscience research supports narrower relationships, those arrive as independent evidence and remain distinguishable from this originating metaphor.

## The useful abstraction

A realm of initiation can therefore be treated as a **bounded transition-space** in which identity, capability, permission, obligation or authority may change standing through evidenced events.

This does not require a new Realm registry. Existing Identity, Event, Relationship, Evidence and Stewardship machinery already owns the necessary truth.

## No-king-state compatibility

The transition model does not make any single subsystem sovereign.

Capability does not imply permission.
Permission does not imply present intent.
Present intent does not override consequence boundaries.
Evidence does not self-promote into authority.
Successful outcomes do not retroactively authorise an unauthorised action.

Authority remains contextual, attributable, time-bounded and reviewable.

## Falsification questions

This mapping should be weakened or discarded if:

1. a useful initiation case cannot be represented through existing stage, event, evidence, relationship and authority structures;
2. the mapping requires duplicated truth or a parallel permission system;
3. it encourages symbolic identity to confer operational authority;
4. threshold language obscures rather than clarifies a simpler existing transition;
5. empirical claims begin depending on the metaphor rather than independent evidence.

Until then, retain **initiation** as an interpretive projection over existing transition mechanics, not as a sixth Atlas spine layer.
