# Dimensional Cohesion Tests v0.1

**Date:** 2026-09-17  
**Standing:** bounded implementation seed and test surface  
**Owner:** Atlas cohesion layer  
**No sixth Atlas spine layer is introduced.**

## Why this exists

The existing cohesion baseline measures structural/provenance integrity. This extension asks a more explicit question: **cohesion with what?**

Six independent lenses are introduced:

1. goal cohesion;
2. model cohesion;
3. reality cohesion;
4. temporal cohesion;
5. social cohesion;
6. provenance cohesion.

They are intentionally not collapsed into a single score. A system may be moving strongly toward a goal while simultaneously showing weak social cohesion, contradictory model evidence, or incomplete provenance. That disagreement is itself useful information.

## Ownership and boundary

- **Owns:** deterministic evaluation of supplied cohesion observations against declared dimensions and indicator contracts.
- **Knows:** only supplied observation events, evidence references, lineage pointers, and the declared indicator catalogue.
- **Emits:** derived assessments and continuity cues. It does not mutate canonical history.
- **Maintains:** no new registry and no duplicate event store. Every observation points to an event identity preserved elsewhere in Atlas.

The module extends the existing `src/modules/cohesion` surface rather than creating a parallel subsystem.

## Core rule: disproved does not mean deleted

A later correction can establish that an earlier claim or retelling was out of cohesion with current evidence. That does **not** erase the retelling event.

Two facts may coexist:

- the proposition expressed by an earlier event is now contradicted;
- the event itself occurred and may have causally influenced later attention, decisions, investigation, or implementation.

Accordingly, counterevidence produces a `cohesion_mismatch` continuity cue. The cue recommends reinspecting lineage or resuming a stalled timeline. It does not manufacture a causal bridge and it does not promote salience into proof.

Example:

`earlier claim -> later action/investigation -> canonical evidence contradicts claim`

The corrected history preserves all three nodes. Whether the earlier claim actually caused the later action remains a separately evidenced relationship.

## Salience boundary

Salience can be operationally useful as an attention-routing signal. It can suggest that a neglected branch deserves inspection or that a dormant timeline may be worth resuming.

Salience alone is not external validation. A coincidence, felt alignment, surprising recurrence, or compelling narrative cannot by itself make a reality-cohesion assessment `supported`.

## Social cohesion

Social cohesion is not contact count, popularity, proximity, conformity, or absence of disagreement.

The first diagnostic indicators are:

- mutuality;
- consent;
- role legibility;
- repair path;
- voluntary participation;
- reciprocal exchange.

The following remain contextual only in v0.1:

- interaction volume;
- voluntary isolation;
- dissent present.

This means chosen solitude is not automatically classified as social failure, and large message/follower/meeting counts are not automatically classified as social success.

## Other dimensions

### Goal

Tests declared target, action alignment, observable progress, and course correction.

### Model

Tests internal consistency, assumption visibility, contradiction handling, and predictive contact.

### Reality

Tests external observation, independent checks, falsifiability, and prediction/outcome comparison. Salience remains contextual.

### Temporal

Tests state-transition traces, supersession, chronology consistency, and typed absence.

### Provenance

Tests source trace, authorship trace, evidence linkage, transformation trace, typed absence, and explicit preservation of later retellings as events.

## Explicit non-claims

- No global cohesion score is defined.
- No dimension is treated as more important than the others by default.
- A `supported` posture means supporting evidence was supplied to the evaluator, not that a claim is universally true.
- A `contradicted` posture does not delete, invalidate, or morally judge the event that carried the contradicted claim.
- Continuity cues are navigation prompts, not proof of causation.
- Social cohesion metrics are not psychological diagnosis and are not intended to rank people.
- Voluntary isolation and dissent are not failures by definition.

## First test families

The v0.1 suite checks that:

- all six dimensions remain distinct;
- salience cannot establish reality cohesion;
- voluntary isolation cannot establish social failure;
- interaction volume cannot establish social success;
- disproved retellings remain preserved events;
- counterevidence creates a continuity cue rather than deletion;
- one strong dimension cannot hide a weak dimension;
- mixed evidence remains mixed;
- determinate observations require evidence references;
- every observation retains an event identity.

## Next expansion seam

Future work may add richer relationship-aware tests, including longitudinal social reciprocity, repair attempts/outcomes, stated-versus-observed goal divergence, model calibration, dormant-timeline detection, causal influence hypotheses, and HIR/HSL adapters. Those should extend this surface only after the evidence contract is clear, and should not generate thousands of speculative files merely because the abstraction permits it.
