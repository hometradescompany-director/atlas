# Operator agency slice 3: preservation policy

Date: 2026-09-21

## Ownership

This slice owns only a **non-authoritative recommendation function**. It does
not own operator identity, diagnosis, safety classification, workflow intent,
or the underlying event/evidence history.

## Inputs

- existing operator-agency standing;
- derived operator-friction summary;
- the pressure class of the proposed next action.

## Outputs

Bounded recommendations only:

- preserve context;
- avoid repetition;
- surface a responsible owner;
- restore executable options;
- defer nonessential work;
- require explicit confirmation before extra cost or irreversibility;
- continue essential work.

Every result is marked `authoritative: false`.

## Invariants

- constrained agency does not grant Atlas authority over the operator;
- emotional language is not an input;
- unknown stays unknown;
- essential work is not silently cancelled;
- repeated handoff failure should surface an owner rather than add another blind handoff;
- cost and irreversibility receive an explicit-confirmation boundary;
- recommendations are explainable through machine-readable reason codes.

This is slice 3 of the existing operator-agency preservation train and stacks on
the slice-2 friction projection.
