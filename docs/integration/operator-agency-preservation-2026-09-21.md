# Operator Agency Preservation Plan

Date: 2026-09-21

## Objective

Make operator agency an explicit causal input to Atlas rather than a late-stage
support concern.

The system should detect when executable options are collapsing, distinguish
that from mere emotional intensity, preserve context, reduce avoidable friction,
and prioritize option-restoring actions before the operator/system relationship
reaches catastrophic failure.

## Core invariants

1. Agency is measured through executable options and demonstrated friction, not
   inferred from tone.
2. Unknown remains unknown.
3. Crisis referral is never treated as a substitute for repairing the causal
   machinery that generated the pressure.
4. Atlas owns canonical human/operator interpretation. Swarm consumes only a
   bounded envelope.
5. No new authority is granted by an agency standing.
6. Intervention effectiveness is falsifiable through before/after executable
   option deltas.

## Build train

### Slice 1 - canonical primitives
- OperatorAgencyStanding
- ExecutableOption
- OperatorAgencyObservation
- AgencyDelta
- bounded downstream envelope

### Slice 2 - friction ledger
Track:
- repeated dead ends
- failed handoffs
- repeated identity/context reconstruction
- unreachable owners
- mandatory cost increases
- irreversible-only choices
- time-to-next-executable-option

### Slice 3 - preservation policy
Derive non-authoritative recommendations:
- preserve context
- suppress duplicate requests
- defer nonessential work
- require confirmation before new cost/irreversibility
- surface a responsible owner
- restore options

### Slice 4 - causal integration
Attach agency observations to the existing:
Event -> Observation -> Hypothesis -> Evidence -> Attribution -> Confidence
spine without creating a parallel truth store.

### Slice 5 - Swarm adapter
Emit only:
- opaque operator ref
- standing
- executable option refs
- evidence refs
- observation time

### Slice 6 - dashboards
Add:
- agency gradient over time
- unresolved friction
- option-restoration queue
- interventions that increased/decreased executable choice

### Slice 7 - falsification suite
Prove:
- emotional language alone does not trigger preservation-required
- unknown never silently upgrades to crisis
- money scarcity alone does not imply incapacity
- repeated dead ends can increase friction standing
- an intervention that reduces options records negative agency delta
- handoff/referral without an executable next step does not count as restored agency

## Success criterion

A supported operator should leave a system interaction with a measurable
increase in executable options or, at minimum, no silent destruction of the
options they already had.
