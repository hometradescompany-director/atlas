# Atlas V2 recovery rehearsal lane - 2026-09-20

## Purpose

V2 requires recovery to be demonstrated rather than inferred from source
custody, matching commit ids, provider status or the existence of a backup.

This lane introduces a fail-closed read-only recovery rehearsal projection.

## Contract

`RecoveryRehearsal/v1` distinguishes:

- source custody;
- isolated checkout;
- dependency restoration;
- build;
- tests;
- database restore;
- object restore;
- secret rebinding;
- startup;
- cleanup.

Source-only recovery and full-system recovery are deliberately separate scopes.

A rehearsal can be `proven`, `partial`, `failed` or `unknown`.

A full proof requires:

- every required stage observed or explicitly not applicable;
- an isolated environment;
- separated custody evidence;
- timestamps;
- provenance references;
- no failed stage.

## 2026-09-20 observation

The connected GitHub surface could read Atlas main at:

`e71ecfa24818bdf7b02f1ec8c991617b1680baa0`

That is direct evidence that source was accessible from that surface at the
time of inspection.

It is **not** a restore rehearsal.

No independent checkout, dependency restore, build, test, database restore,
object restore, secret rebind, startup or disaster-recovery run was observed.

The current projection therefore remains `partial`.

## Relationship to existing custody records

This lane extends, but does not supersede:

- `src/modules/software/custody-observations.ts`
- `src/modules/software/self-hosting-assessment.ts`

Matching Git/Lovable commit identifiers remain identifier equality only.
They are not promoted into tree equivalence or backup proof.

## No authority change

This lane provisions nothing, copies no data, changes no backup policy, and
authorises no infrastructure move.
