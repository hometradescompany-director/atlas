# Causal Motion Geometry — architecture receipt

Date: 2026-09-20
Branch: `feat/causal-motion-geometry-20260920`

## Intent

Promote the existing causal-loop / chain / spiral vocabulary into one level-agnostic Atlas projection that can be used at every auditable level without creating another registry, event stream or truth store.

## System Architect gate

### What does it own?

Nothing canonical. The implementation is a pure projection over the existing auditability event timeline.

### What does it know?

- ordered audit events;
- each body's existing auditable level;
- caller-supplied recurrence signatures when event name is too broad;
- an optional explicit numeric metric for swell;
- explicit evidenced junctions when multiple strands are braided.

### What events does it emit?

None. Projection must remain side-effect free.

### What relationships does it maintain?

None persistently. Twell junctions are supplied as references to already-existing events plus an evidence reference. The projection does not create or store relationships.

## Geometry

```text
loop -> chain -> swirl -> swell -> twell
```

A loop is recurrence. Remembering every traversal converts recurrence into a chain through state-space. Retaining return depth yields a swirl. Applying an explicit metric yields a swell. Explicit evidenced intersections between independent strands yield a twell.

The key invariant is that **geometry is not causal proof**. Temporal order, repetition, spiral shape and changing magnitude all remain `sequence_only` until evidence independently supports influence.

## Every-level application

The same derivation is exercised against all eight existing auditability levels:

- event
- entity
- registry
- module
- console
- domain
- steward
- atlas

No level receives a special-case causal engine. Scale remains a presentation concern.

## Files

- `src/modules/auditability/lib/causal-motion.ts`
- `src/modules/auditability/__tests__/causal-motion.test.ts`
- `src/modules/auditability/index.ts`
- `mem/doctrine/recursive-auditability.md`

## Provenance

The 2026-09-20 design instruction is preserved as the trigger for this extension: loops should not merely close; remembered traversal should transform them into chains, swirls, swells and ultimately braided twells while retaining causal provenance.

This receipt records implementation intent and repository evidence. It does not claim that provider-side agents, external swarms or unrelated systems implement the same mechanism unless independently observed.
