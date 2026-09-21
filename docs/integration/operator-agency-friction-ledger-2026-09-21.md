# Operator agency slice 2: friction projection

Date: 2026-09-21

## Architecture gate

**Owns:** no canonical human record and no new registry. This slice owns only a
pure derived projection over already-recorded event and evidence references.

**Knows:** opaque operator references, source event references, evidence
references, timestamps, explicit friction kinds, explicit resolution state and
an optional measured duration for time-to-next-executable-option.

**Emits:** no runtime event. It returns a deterministic summary that callers may
attach to the existing Atlas event/evidence spine under separate authority.

**Relationships:** friction observation -> source event -> evidence; summary ->
opaque operator ref. No PII is introduced and no copied external state becomes
canonical Atlas truth.

## Why this is a projection, not a registry

The event stream already owns history. Creating a separate mutable "friction
ledger" would duplicate truth and eventually disagree with the events that
produced it. The implementation therefore reconstructs the ledger view from
typed observations.

## Invariants

- exact replay is idempotent;
- conflicting duplicate observation IDs are surfaced, not silently reconciled;
- unresolved friction and resolved friction stay distinct;
- observations from different operator refs cannot be collapsed together;
- tone, emotion and diagnosis are outside this module;
- time-to-next-option is recorded only when a measured duration is supplied.

This is the second slice of the operator-agency preservation train defined in
`operator-agency-preservation-2026-09-21.md`.
