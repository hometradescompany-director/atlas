# Corporate Pattern Transfer

## Purpose

A lesson proved in one software system should not depend on a person remembering
to teach the same lesson again in another room, repository, team, or product.

This mechanism extends the existing Atlas Pattern Library. It does not create a
new registry.

The library already owns reusable pattern standing. Pattern transfer adds one
explicit relationship:

```
proven pattern -> transfer assessment -> reviewed scope -> target implementation
```

## Scope decisions

A transfer assessment must classify the lesson as one of:

- `local`: useful only in the source system;
- `upstream`: belongs in a shared platform or parent architecture;
- `lateral`: should be considered by sibling systems;
- `organization`: is a corporation-wide engineering invariant or practice.

This classification is evidence-backed and reviewable. It is never inferred
from popularity, repetition, seniority, or who noticed the pattern.

## Authority

Observation does not grant authority.

A candidate transfer may be created from strong evidence, but it becomes
`accepted` only after:

1. source evidence exists;
2. target scope is explicit;
3. verification evidence exists;
4. an attributable steward role reviews it.

The mechanism deliberately records roles, software identities, repository
references and evidence. It does not encode a founder, employee, or other named
person as the source of corporate truth.

## Why this belongs in the Pattern Library

The existing library already maintains:

- evidence -> pattern promotion;
- pattern -> implementation links;
- pattern -> pattern refinement/supersession;
- maturity and verification standing.

Transfer is therefore a relationship over existing pattern standing, not a new
truth store.

## Lifecycle

```
local event
  -> observed lesson
  -> library pattern candidate
  -> validation
  -> transfer assessment
  -> local | upstream | lateral | organization
  -> steward review
  -> target verification
  -> accepted transfer
  -> target implementation
  -> later refinement / rejection / supersession
```

The path is preserved even when the answer is "keep it local."

## Enterprise invariant

Knowledge must outlive the individual.

A corporation should not rely on one person repeatedly carrying the hidden map
between repositories, teams, incidents, and architecture layers. Once a lesson
has enough evidence to become reusable knowledge, Atlas should make the
transfer question explicit and auditable.

That does not mean automatic propagation. Automatic propagation would erase
context. Atlas transfers **the pattern plus its evidence and constraints**, then
requires review at the target boundary.
