# Repository Event Projection v1 — integration receipt

**Date:** 2026-09-20  
**Scope:** GitHub repository deliveries → existing Steward event spine → derived topology projection  
**Standing:** additive integration seam; no new registry, table, authority service or parallel event log

## Pre-write ownership gate

| Question | Answer |
| --- | --- |
| **What does it own?** | Only normalization of an observed GitHub delivery and a read-only projection over existing `system_events`. Steward remains canonical event custodian. Software Hub remains the repository/account-level topology owner. |
| **What does it know?** | Provider event family, action, delivery id, provider numeric ids, refs/hashes and provider timestamps when supplied. Human names, logins, email addresses, URLs and raw webhook payloads are deliberately not copied across the boundary. |
| **What events does it emit?** | One generic event shape: `repository.event.observed`. The provider family and action remain payload facts, so current and future GitHub event families do not require one new source file or one new event-name registration each. |
| **What relationships does it maintain?** | None as canonical storage. The projector derives `observed_in`, `about`, `reported_sender` and `through_installation` edges from event evidence. It never upgrades adjacency into causality. |

## Why one adapter instead of one JS file per event

GitHub can add event families over time. Hard-coding one implementation file per provider event would duplicate parsing, privacy rules, deduplication and topology logic while guaranteeing drift.

`src/modules/software/repository-events.ts` instead accepts any `X-GitHub-Event` value:

1. require a stable delivery id and repository provider id;
2. derive a safe, minimal envelope;
3. write the canonical Atlas event name `repository.event.observed`;
4. preserve the original provider event family and action as data;
5. retain opaque subject/actor/installation references when available;
6. omit raw provider payload and direct human identifiers;
7. derive a read-only topology view from the append-only event rows.

Unknown future provider families use the same path. Unknown does not mean absent, and accepting an unknown event family does not imply semantic understanding of its undisclosed fields.

## Temporal semantics

When a supported provider object exposes a parseable event timestamp, it becomes `occurredAt` and the envelope records `occurred_at_basis=provider-object`.

Otherwise the deterministic Atlas observation time supplied by the caller is used and the basis is `delivery-received`.

This preserves the distinction between event time and observation/ingestion time without fabricating a missing provider timestamp.

## Topology semantics

The derived projection creates:

- repository nodes;
- event nodes;
- optional opaque subject nodes;
- optional opaque sender nodes;
- optional installation nodes.

Edges are observational/relational only. No event-to-event causal edge is generated.

The scene or other UI may consume this projection, but the scene is never a source of truth.

## Explicitly withheld

- No webhook HTTP route or secret/signature policy is added in this slice.
- No GitHub network call is added.
- No database migration is added.
- No repository registry is duplicated.
- No current homepage/Three.js files are touched, so the concurrent rendering branch can proceed independently.
- No claim is made that every GitHub event family has bespoke semantics. Every family is accepted generically; richer semantics can be added only when evidenced and useful.
