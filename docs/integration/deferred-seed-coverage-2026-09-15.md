# Deferred seed coverage snapshot — 2026-09-15

Generated against the canonical seed register after adding explicit Council
transition semantics and Google Cloud incubation.

## Summary

- Register entries: **13**
- Derived guarded literals: **12**
- Coverage findings: **0**
- `GUARD_LITERAL_NOT_IN_REGISTER`: **0**
- `REGISTER_SEED_NOT_GUARDED`: **0**
- `DIVERGENCE_WITHOUT_RECEIPT`: **0**

## Guarded identities

The derived guard includes the aliases owned by presently `deferred` or
`unresolved_but_guarded` records, including:

- Threshold Guardian
- Ethical Review Panel
- Traffic Hub live control
- Diamond runtime expansion
- Wearable HUD AR embodiment
- Atlas Knowledge Contract
- Deferred Atlas scope
- Mythic Senate
- Skill Garden
- Google Cloud bounded seed incubation

`diamond` and `diamond-bounded-interface` remain intentionally unguarded because
the bounded Diamond interface is established. Council/v0 and the rendered
wearable HUD remain established and unguarded at their recorded ceilings.

## Visible divergence with a receipt

`seed.google-cloud-incubation` records observed Cloud implementation while the
incubation authority itself remains deferred and `no_runtime`. This is a visible
divergence, but it is not a coverage failure because
`TRANS-GCP-INCUBATION-2026-08-18` explicitly preserves the execution and
spending gates. Code presence does not promote the incubation authority.

## Interpretation

A zero finding count means the derived guard and the canonical register agree on
what must currently fail closed. It does **not** mean every deferred capability
is complete, safe to execute, or authorised. Coverage is consistency evidence,
not permission.
