---
name: Simon Says Error
description: Founder-coined architectural reduction for the failure mode where capable technology still depends on repeated human imperative sequencing to preserve causality and make progress.
type: policy
standing: founder-authored-architectural-reduction
recorded: 2026-09-20
---

# Simon Says Error

## Provenance standing

**Origin:** founder-authored architectural reduction, recorded 2026-09-20.

The phrase names a recurring technology failure mode:

> A system may possess substantial capability yet still require a human to repeatedly say what happens next, making the human the scheduler, memory bus, workflow engine, exception handler, and causal glue.

The name comes from the children's game *Simon Says*: action occurs only after the controlling voice issues the qualifying command. The analogy is architectural, not a claim about the game itself.

## Reduction

**The Simon Says Error** is designing technology so that meaningful progress remains gated by repeated explicit human command sequencing even when:

- purpose is already known;
- identity and responsibility are established;
- permissions are bounded;
- relevant events are observable;
- relationships and dependencies are known;
- the next safe state transition is derivable;
- evidence can be preserved and audited.

The error is **not** the existence of commands.

Commands remain valid for explicit direction, override, judgement, exceptional approval, and authority-bearing decisions.

The error is making imperative command-response the **substrate of continuity**.

## Architectural placement

**Layer:** Policy.

**Owns:** no identity, no product state, no authority, no scheduler, no new registry.

**Knows:** purpose, identity, event history, relationships, evidence, stewardship boundaries, and existing permission/authority contracts.

**Emits:** no new runtime event by itself.

**Maintains:** an architectural constraint on how workflows are designed and evaluated.

This concept therefore extends existing Human Agency and Intent-Bound Authority doctrine rather than creating a parallel autonomy system.

## Failure shape

A Simon-Says architecture usually looks like:

1. human issues command A;
2. machine performs A;
3. human must remember A happened;
4. human interprets the result;
5. human explicitly issues B;
6. machine performs B;
7. human notices B changed the situation;
8. human explicitly issues C;
9. the cycle repeats.

In this shape, machine capability may be high while system continuity remains low.

The human is forced to supply the missing causal substrate manually.

## Desired replacement

The replacement substrate is:

**purpose + identity + context + permissions + events + relationships + evidence + bounded initiative -> persistent, auditable state transitions**

A healthy system should be able to:

- preserve what happened without being reminded;
- notice relevant state changes;
- carry forward declared purpose;
- resolve known dependencies;
- react within existing authority;
- surface exceptions, contradictions, and consequential choices;
- ask for human judgement when judgement is genuinely required;
- preserve receipts showing why a transition occurred.

The goal is not fewer humans. It is fewer humans being used as glue code.

## Authority constraint

Avoiding the Simon Says Error does **not** grant autonomy by default.

It composes with Intent-Bound Authority:

> CAN != MAY != NOW.

Capability does not create permission.
Permission does not create present-tense execution authority.
A predicted preference does not create consent.
A remembered goal does not authorize an irreversible action outside its envelope.

Bounded initiative is acceptable only where existing policy already establishes enough purpose, permission, time, scope, reversibility, and evidence to act.

Where the envelope is incomplete, the correct state is not "guess and continue." It is typed uncertainty, refusal, proposal, or escalation.

## Relationship to Web Human Agency Closure

The Simon Says Error and Web Human Agency Closure address opposite failure pressures:

- **Simon Says Error:** do not make the human manually conduct every safe, already-bounded transition.
- **Human Agency Boundary:** do not turn observation, prediction, convenience, or continuity into authority the human never granted.

Together they require systems that are simultaneously:

- less command-dependent;
- more continuity-aware;
- more permission-explicit;
- easier to leave;
- easier to audit;
- harder to coerce through hidden inference.

This is the intended balance: **initiative without sovereignty**.

## Design test

For a workflow, ask:

> If the human stopped issuing low-level commands after establishing purpose and boundaries, would the system preserve continuity and make every already-authorized safe transition it can explain?

If **no**, inspect for a Simon Says Error.

Then ask:

> If the system continued, could it cross a permission, consent, authority, irreversibility, or stewardship boundary without fresh evidence?

If **yes**, the proposed cure is overreach and must fail closed.

Both tests must pass.

## Non-claims

This record does not:

- declare autonomous agents universally desirable;
- authorize background execution;
- weaken human approval requirements;
- create a new authority source;
- create a scheduler or orchestration registry;
- imply that every workflow should proceed automatically;
- replace existing event, permission, evidence, stewardship, or federation contracts.

It names a design error and gives Atlas a reusable test for detecting it.
