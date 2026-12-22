---
name: Preserve the Path
description: Absence is not one fact — Atlas distinguishes kinds of missing information and preserves the smallest chain (identity → event → transformation → evidence → outcome) needed to explain the present state
type: feature
---

# Preserve the Path (merged clarification, C17)

**Standing: merged into C17 Recursive Auditability as a clarification, not a new
article.** It introduces no subsystem, no hub, no agent, no recovery engine.

## Compressed claim

> A system that preserves only its successful state has lost part of the
> information required to understand that state.

Atlas already carries events, provenance, constraints, evidence, uncertainty
and history. This clarifies *why* those mechanisms matter and removes one real
ambiguity in the existing invariant.

## The ambiguity it removes

C17 obligation 2 required a body that cannot answer a field to return an
explicit **unobserved** standing with a reason. Reason was free text, so eight
materially different situations collapsed into one machine-readable state:

- information that never existed;
- information that existed but cannot currently be located;
- information deliberately deleted;
- information superseded by a later state;
- information corrupted or incompletely transmitted;
- information rejected by validation or governance;
- information whose provenance has been lost;
- information whose status is genuinely unknown.

**Amended obligation 2:** every `unobserved` declares an `absence` kind
alongside its reason. Default is `unknown` — never a more confident kind than
was actually established. This is a strengthening of an existing invariant, not
an addition to the spine.

## Core rule

Preserve enough of the path to explain the present state. Do not preserve
everything forever. Preserve the smallest useful chain:

```text
identity → event → transformation → evidence → outcome
```

At a boundary, prefer mechanisms that make it determinable: what entered, what
transformation was expected, what emerged, whether verification occurred, and
what remains unknown. The gateway refusal stages, `dedup_key` idempotency and
`registry_provenance` already carry this; nothing new is required for release.

## Constraint principle

Reliability does not eliminate constraints; it moves them. As transmission,
storage and computation become more reliable, the significant failure modes
migrate upward into interpretation, synchronisation, indexing, permissions,
provenance, governance and coordination. A highly reliable lower layer is not
evidence of a reliable system.

## Deep-root dependency principle (candidate; 2026-12-12)

> Roots deep. Branches many. Depend on the oldest *suitable, supported and
> demonstrably stable* boundary, not the oldest available implementation.

**Standing:** engineering-policy candidate under C17's constraint principle;
not a new Reality primitive, constitutional ratification, or release
authorisation. The existing [Kernel](../../src/modules/registry/KERNEL.md)
already makes the system contract independent of any particular runtime.
This candidate explains how to choose the dependencies beneath that contract.

**Origin:** Jarrod Cobb, steward, during inspection of the NewBook physical
node, identified the Windows Event Log XML namespace
`http://schemas.microsoft.com/win/2004/08/events/event` and its
`System` element as a concrete example of an established upstream interface
on which newer tools can build. Microsoft's
[Event protocol schema](https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-even6/8c61aef7-bd4b-4edb-8dfd-3c9a7537886b)
documents that exact namespace. The date embedded in the identifier is
lineage context, not proof of when every implementation shipped, unchanged
behaviour, security, or universal compatibility.

### Selection and review

- **Anchor beneath the product.** Prefer documented standards, native system
  interfaces and narrow, versioned contracts where they satisfy the actual
  requirement. Keep implementation choices, packages and provider SDKs behind
  replaceable adapters. Do not confuse a widely shared root with permission
  to use it or a mandate to use a single vendor.
- **Preserve the dependency path.** Record the upstream specification/ref,
  supported versions and platforms, consumed capability, direct/transitive
  dependency role, maintenance/security posture, downstream consumers,
  compatibility evidence and an exit or substitution path. Use existing
  relationship, provenance and evidence mechanisms; unresolved fields remain
  explicitly unobserved.
- **Let the branches multiply, not the mandatory roots.** Reuse a tested
  boundary for multiple independently versioned products or tools. Prefer
  optional integrations over mandatory subscriptions or network calls when
  local execution can meet the same documented contract. Admit additional
  dependencies when they provide demonstrable value, not merely because they
  are new; age alone never warrants retaining unsupported or unsafe software.
- **Verify substitution.** Compare a representative operation through each
  supported adapter; verify identity, event semantics, idempotency, provenance,
  failure/refusal and replay across restart or disconnection where relevant.
  A native event is evidence of an observation, not automatically a valid
  heartbeat, capability, or authorised action.
- **Measure the commercial hypothesis.** A reusable foundation may let more
  downstream services retain value with less duplicated engineering and less
  mandatory cloud compute. Compare actual compute, network calls, operating
  cost, maintenance effort and reliability against a declared baseline.
  Record tradeoffs and failed trials too; potential is not proven savings,
  margin, or revenue.

### First embodiment candidate (physical node)

Windows Event Log and Linux journal/systemd observations can be separate
platform adapters into the existing event and Heartbeat observation path.
An Android implementation would require its own supported observation source;
no Windows schema availability is assumed there. Local nodes should retain
their bounded operation during upstream outages only to the extent proven by
local conformance and durable replay tests. They must honour scoped authority
and fail closed for actions whose permission cannot be established.

Atlas remains the owner of the governing contract and evidence standing;
Swarm and each downstream product own their local embodiments and receipts.
This is a dependency-selection and verification rule, not a new collector,
storage engine, registry, runtime permission, cloud migration or deployment.
No implementation or production independence is asserted by this record.
Downstream adoption should follow the existing reviewed pattern-transfer
process in `mem/changes/DOCTRINE-CONVERGENCE-2026-09-22.md`.

## Epistemic rule

An unexplained anomaly is neither proof nor noise by default. Record the
observation. Keep observation separate from hypothesis (C18 stages 1–5). Do not
promote an explanation because it is compelling; do not discard an observation
because no explanation exists. Repeated independent anomalies may later justify
investigation.

## Causal lesson extraction (candidate clarification, 2026-09-23)

A lived event may contain reusable information even when the action inside that
event was mistaken, harmful, unlawful, unsuccessful or later rejected. The
event remains historical evidence; later learning does not retroactively make
the action right.

When Atlas extracts a reusable lesson from experience, prefer the smallest
supported causal chain:

```text
conditions -> pressures / incentives -> available choices
-> missing or failed safeguards -> decision / action -> consequence
-> candidate revised constraint
```

Unknown links remain unknown. A compelling retrospective explanation does not
become fact merely because it makes the story coherent.

Rules:

1. **Experience is evidence, not authority.** First-person history may justify
   investigation and candidate lessons, but it does not self-ratify doctrine.
2. **Preserve causes, not only acts.** "What happened" is incomplete when the
   conditions that produced it, the safeguards that failed, or the consequence
   that followed are erased.
3. **Counterfactual guardrails remain hypotheses until tested.** "The rule I
   wish had existed" is a candidate constraint, not proof that the rule would
   have prevented the outcome.
4. **Legacy should inherit the warning, not the method.** When operational
   detail would primarily increase the ability to repeat a harmful path rather
   than explain its failure mode, preserve the causal invariant, evidence and
   falsification fixture instead of the reproduction recipe.
5. **Doctrine must outlive the narrator.** A reusable rule should remain
   intelligible and testable without founder identity, charisma or personal
   mythology. Do not inherit the action; inherit the causal map.
6. **Learning does not launder the past.** Useful doctrine extracted from an
   event does not convert prior harm, illegality or error into virtue.
7. **Compression must preserve provenance.** Public or reusable doctrine may
   carry only the minimum operational detail needed for the lesson while the
   authorised historical record preserves attribution, uncertainty and source
   standing where appropriate.

Canonical compression:

> **The story is evidence. The doctrine is the payload.**
>
> **Legacy should inherit the warning, not the method.**

This is a projection over the existing path, not a second memory system. C17
preserves the event chain; C18 governs whether an extracted lesson earns
epistemic promotion; C16 bounds authority, accountability and harmful
operationalisation.

## Relationship to existing doctrine

- **C17 Recursive Auditability** — amended here (obligation 2).
- **C16 representation envelopes** — the four observability states still must
  never be collapsed; `absence` refines the fourth, it does not replace it.
- **C18 Epistemic Middleware** — supplies the observation/hypothesis
  separation; no change needed.
- **Universal Registry Framework** — "history is never discarded" is the same
  principle stated from the storage side.

No conflict found. Overlapping language compressed into the amendment above
rather than duplicated.

## Deferred (recorded, not followed)

1. **Absence provenance at rest.** Persisting absence kinds as first-class rows
   (who declared the deletion, under which policy) would require schema
   expansion. Deferred; the taxonomy is currently projection-time only.
2. **Anomaly register.** A durable place for observations with no hypothesis.
   Candidate branch off C18, not a hub. Deferred.
3. **Boundary transformation receipts.** Recording expected-vs-emerged shape at
   each gateway crossing. Deferred until a second consumer exists.

Discovery may continue; execution stops at the release boundary.
