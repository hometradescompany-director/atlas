---
name: Fractal Sovereignty (C12)
description: Identities are lower-resolution fractal reflections of Atlas; only sovereign identities carry firmware + memory. One steward per industry as the initial constraint.
type: feature
---

# Fractal Sovereignty — candidate C12 (incubating, not ratified)

Layer: **Policy** (governs how Reality primitives are allocated authority).
It introduces no new primitive. It answers *which identities get a full
Atlas-shaped internal architecture*, and which inherit one.

## Compressed doctrine

> Every identity is a fractal reflection of Atlas, but only **sovereign**
> identities require a complete internal firmware-and-memory architecture.
> **Dependent** identities inherit doctrine and operating constraints from
> their sovereign context while retaining their own address, relationships,
> events and state. Each industry begins with **one steward** responsible
> for the integrity, provenance and incubation of its registry, dividing
> only when complexity makes the separation necessary.

## The recurring internal shape

A sufficiently developed identity reproduces the same necessities:

```text
Identity → Doctrine → Firmware → Memory → Events → Continuity → Current State
```

- **Doctrine** — what the identity holds to be structurally true in context.
- **Firmware** — doctrine converted to operating behaviour: tightly governed
  constraints, permitted state transitions, capability boundaries, required
  checks, lifecycle rules, escalation conditions, recovery behaviour.
  Answers: *how must this identity operate?*
- **Memory** — continuity: events experienced, prior states, decisions and
  their reasoning, relationships formed, learned patterns, unresolved
  contradictions, provenance and confidence.
  Answers: *what has happened, and what has it learned?*

Without firmware, doctrine stays descriptive.
Without memory, the identity wakes without history every time.

## Firmware continuity (candidate clarification, 2026-09-24)

Firmware is not an ordinary mutable file. It is the currently governing
projection of doctrine into behaviour. A sovereign identity may therefore
**change which firmware governs now** without erasing the fact that earlier
firmware governed before.

Canonical rule:

> **Firmware may evolve. Firmware history may not disappear.**
>
> **A governing rule may cease to govern without ceasing to have governed.**

Permitted transitions are non-destructive:

```text
active -> superseded
active -> disabled
active -> rolled_back
active -> replaced
candidate -> active
```

A firmware transition must preserve, where applicable:

- the identity and version of the prior governing firmware;
- the replacement, supersession, disablement or rollback event;
- who or what authorised the transition;
- effective time and observation/system time where distinct;
- the reason/evidence for the change;
- relationships to the doctrine, capability boundary or incident that motivated it;
- the recovery path to the prior version.

Ordinary runtime authority must not include a destructive `delete firmware`
operation. The identity governed by firmware cannot silently erase inconvenient
governing history, and an executing agent cannot manufacture authority by
removing the rule that constrains it.

Physical infrastructure may still be capable of destroying bytes. That is not a
normal firmware transition. It is an infrastructure-level loss/destruction
event and must be treated through Preserve the Path: attributable where
possible, with the resulting absence typed honestly if recovery is lost.

This clarification creates no firmware table, no immutable-storage mandate and
no new event family. It constrains the semantics of any future firmware
embodiment. C17 preserves the historical path; C14 governs continuity and
transformation; C12 owns which identities carry firmware and how that firmware
may govern.

### Developmental provenance

- **Change:** firmware lifecycle now explicitly distinguishes changing current
  governance from deleting historical governance.
- **Replaces:** the earlier implicit assumption that firmware mutability could be
  inferred from generic state-transition and provenance rules.
- **Why:** a concrete deletion thought experiment exposed the causal gap:
  deleting a rule that previously governed an identity makes later behaviour
  harder or impossible to explain.
- **Evidence:** user-authored architectural correction on 2026-09-24; existing
  C12 firmware definition; C17 Preserve the Path and append-only provenance
  constraints.
- **Status:** candidate clarification under held C12.
- **Consequence:** future firmware implementations must model change as
  attributable supersession/disablement/rollback/replacement rather than silent
  deletion.

## Sovereignty test

An identity requires firmware + active memory only if it holds one or more of:

- sovereignty
- decision-making authority
- responsibility
- lifecycle independence
- capability delegation
- stewardship obligations
- adaptive behaviour

Otherwise it is a **dependent identity**: addressable, related, evented,
stateful — but governed by the sovereign above it.

```text
Atlas
└── Industry Sovereign
    └── Organism Sovereign
        └── System Identity
            └── Component Identity
                └── Element Identity
```

Every level reflects the same framework. Not every level receives the same
authority or computational weight. This is **nested sovereignty**, not
universal autonomy — the mechanism that gives Atlas resolution without
requiring trillions of miniature agents.

## One steward per industry

Initial constraint, not an end state. An immature registry needs a single
coherent point of responsibility. Each industry steward governs:

accepted standards and vocabularies · authoritative datasets · domain
provenance · regulatory context · candidate doctrine · registry boundaries ·
contradictions between sources · incubation outcomes · escalation to human
review.

The steward does not own every identity in the industry. It maintains the
**epistemic and structural integrity** of the industry registry.

Subdivision (e.g. Healthcare → Anatomy / Pharmacology / Clinical Standards /
Medical Device / Public Health) must **emerge from demonstrated load,
conflict and complexity** — never be invented pre-emptively.

## Relationship to existing candidates

- **C11 (Identity Coherence Budget)** — C12 supplies the *destination* of
  C11's `delegate` verdict: delegation creates or promotes a subordinate
  sovereign. C11 says *when*; C12 says *to what shape*.
- **C11 failure semantics (discontinuity)** — an identity operating beyond
  bandwidth without firmware degrades through discontinuity; firmware is the
  mechanism that makes failure clean rather than incoherent.
- **C3 (trust-as-measured)** — steward integrity claims are unmeasurable
  until C3 ratifies. C12 stays held on this dependency.
- **C4 (Threshold Observer)** — the proposed detector for when a steward's
  load warrants subdivision.
- **Epistemic Stewardship** — C12 gives that candidate a concrete unit of
  responsibility (one steward, one industry registry).

## Gauntlet posture (provisional)

- **Removability** — passes weakly. Without it, every identity implicitly
  claims equal authority and the registry cannot scale.
- **Regeneration** — likely regenerable from Capability + Relationship +
  Trust; the fractal claim may be a *description* of those primitives
  composing, not an addition to them. Unresolved.
- **Independent Rediscovery** — untested.
- **Universality** — the anatomy / construction / chemistry parallels are
  suggestive but not yet a test.
- **Irreducible Responsibility** — strongest gate: nothing currently owns
  "which identities may govern themselves".

## What this does NOT authorise

- No `firmware` or `sovereign_identity` table.
- No steward agents in `src/`.
- No changes to the eight ratified primitives.
- No promotion of Firmware or Memory to Reality — both are candidates for
  Policy (firmware) and Projection-over-Events (memory), and the AI Memory
  contradiction (open #3) must resolve first.

Status: **held**. Recorded for Stage Two, gated behind C3 and open
contradiction #3.
