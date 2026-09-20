# Atlas Apollo 10 proof harness - 2026-09-21

## Standing

This branch starts the evidence programme for Atlas without requiring a customer, operator cohort, or external "astronaut" to volunteer as the first proof surface.

It extends the existing V2 release-candidate work. It does not create a new source of truth, a new event stream, or a parallel release system.

The governing distinction is:

- **system proof**: can a clean machine reproduce, test, build, falsify and recover Atlas?
- **adoption proof**: will external people choose to use Atlas under real operating conditions?

The first can and should advance before the second.

## Pre-write ownership gate

| Question | Answer |
| --- | --- |
| **What does it own?** | No canonical domain truth. The harness owns only local, derived execution receipts for a specific source commit and command set. |
| **What does it know?** | Git commit/tree identity, Bun/runtime metadata, lockfile digest, command outcomes, durations, and the existing V2/recovery criteria. |
| **What events does it emit?** | No Atlas runtime event. It writes machine-readable JSON receipts to a local ignored artifact path. A future authorised ingestion can observe those receipts separately. |
| **What relationships does it maintain?** | receipt -> source commit/tree; phase -> command; phase -> process outcome; recovery rehearsal -> isolated checkout -> certification receipt. |

## What this slice adds

### 1. Portable certification receipt

`scripts/certification/atlas-proof.mjs` executes the existing proof surfaces and writes `AtlasPortableCertification/v1`.

The receipt distinguishes:

- executed pass;
- executed failure;
- execution unavailable;
- skipped because a prerequisite never executed.

The harness does not convert a missing runner into a code failure and does not convert a declared command into execution evidence.

The proof phases are deliberately composed from existing architecture rather than rebuilding it:

1. clean-checkout preflight;
2. locked dependency restore;
3. witnessed-transition contract;
4. HTC ownership boundary;
5. V2 readiness projection;
6. Metropolis higher-order gate;
7. Diamond bounded security implementation;
8. federation contracts;
9. protected migrations;
10. full Vitest suite;
11. production build.

### 2. Source-only recovery rehearsal

`scripts/certification/source-recovery-rehearsal.mjs` creates a disposable local clone with Git local optimisations disabled, then runs the portable certification inside that isolated checkout.

The execution receipt is deliberately compatible with the adjacent `RecoveryRehearsal/v1` V2 lane, while this branch keeps the execution observation separate from the recovery evaluator so concurrent work does not duplicate ownership.

A successful local rehearsal may evidence:

- isolated checkout;
- dependency restore;
- tests;
- build;
- cleanup.

It **cannot** prove independent custody because its source is still the current local repository. That gap remains explicit. Full-system database/object/secret/startup recovery is outside this source-only rehearsal.

### 3. Runner-independent command surface

The same commands can run on a laptop, disposable VM, CI runner, container host, or another provider as long as the environment supplies Git and Bun.

```sh
bun run proof:certify
bun run proof:recovery
bun run proof:apollo10
```

GitHub Actions is only one execution substrate. The proof contract is not defined by GitHub Actions.

## Evidence rule

A green badge is not the proof.

The proof is the tuple:

```text
source commit/tree
+ locked dependency state
+ declared proof contract
+ actual process outcomes
+ receipt digest
+ retained known gaps
```

A run that never receives a runner produces no certification receipt and therefore remains **execution unavailable**, not failed code.

## Current limits

This slice does not claim:

- independent provider custody;
- full-system disaster recovery;
- production load evidence;
- real-user behaviour;
- production economics;
- long-duration operations;
- that an isolated local clone is equivalent to a provider-independent restore;
- that passing tests prove every architectural claim.

Those are later proof rungs.

## Next pressure

After this receipt path executes successfully at least once, the next hardening lane is a deterministic failure corpus: reordered/duplicated events, malformed identities, missing evidence, adapter failure, network interruption, budget exhaustion and restart/replay behaviour.

The target is not "more tests" as a vanity number. The target is increasingly difficult falsification with attributable receipts.
