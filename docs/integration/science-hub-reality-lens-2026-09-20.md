# Science Hub Reality Lens — First Slice

**Date:** 2026-09-20  
**Standing:** implementation-layer presentation over existing Steward Research  
**Cost boundary:** no new paid service, no new external runtime, no Lovable build dependency

## Intent

Make the current scientific record easier to inspect **without flattening unlike things into one answer**.

The Science Hub is not a new truth registry. It is a presentation identity for the existing \`steward-research\` implementation surface. The underlying route remains \`/more/steward-research\` and the canonical research data remains in the existing research tables, event stream and relationship structures.

## System Architect gate

### What does it own?

No new domain truth.

The lens owns only a deterministic read-only projection: counts of active versus superseded claims, epistemic classes, direct evidence links, inspected sources, unresolved unknowns, conditional models and pending promotion candidates.

### What does it know?

Only the existing Steward Research mission workspace:

- claims and their epistemic classes;
- evidence links;
- sources and inspection standing;
- recorded unknowns;
- conditional model runs;
- human-reviewed promotion candidates.

### What events does it emit?

None.

All state changes continue through the existing \`research.*\` event family. Rendering the Science Hub is not a state transition.

### What relationships does it maintain?

None.

It reads existing evidence and research relationships. It creates no parallel graph and stores no copied relationship data.

## Invariants

1. No global truth score.
2. No consensus score.
3. No conversion of reported, inferred, modelled or speculative claims into observations.
4. Superseded claims remain visible as preserved revisions.
5. Claims without direct evidence links remain visible as such.
6. Unknowns remain first-class visible records.
7. Unexpected epistemic classes are surfaced as schema drift rather than silently coerced.
8. Promotion remains human-reviewed and separate from research observation.

## First UI slice

The existing Steward Research console is presented as **Science Hub**, while the implementation identity and route remain stable.

Each selected mission now gains a **Reality Lens** above the existing map, graph, timeline and evidence views. The lens shows:

- Observed
- Reported
- Inferred
- Modelled
- Speculative
- claim evidence coverage as counts, not a score
- inspected versus uninspected sources
- unresolved versus resolved unknowns
- preserved revisions
- conditional model count
- pending promotion count

## Not claimed

This slice does not claim:

- scientific consensus;
- external peer review;
- autonomous discovery;
- universal scientific ontology;
- model correctness;
- causal proof;
- publication;
- doctrine promotion;
- a Council decision.

It makes the existing record more legible. That is all, and that is the point.
