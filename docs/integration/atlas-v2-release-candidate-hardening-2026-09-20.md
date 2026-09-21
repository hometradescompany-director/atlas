# Atlas V2 release-candidate hardening receipt - 2026-09-20

## Standing

This receipt records a repository change-set on branch
`v2/witnessed-transition-rc-20260920`. It is not a declaration that Atlas V2
has shipped.

The recovered V2 target is treated as an evidence threshold over the existing
Atlas constitution, not a rewrite:

1. witnessed transitions;
2. bounded evidence resolution;
3. generic federation across independently owned products;
4. orphan detection/isolation;
5. product independence / exodus from accidental Atlas ownership;
6. custody, restore and resurrection;
7. reproducible certification from a clean checkout.

## Changes in this release-candidate slice

### WitnessedTransition/v1

`src/contracts/witnessed-transition/v1/index.ts` implements a pure transition
projection over existing source truth.

It introduces no database table, event stream, relationship graph, liveness
store or registry.

Current adapters cover:

- Atlas `system_events`;
- Witness ledger entries and evidence-bundle receipts;
- Git commit/blob/tree object receipts.

The envelope distinguishes occurrence time from observation time, refuses to
invent predecessor ordering, carries typed uncertainty, and requires explicit
present authority plus a recovery route for consequential transitions.

The same slice includes read-only orphan projection, source-diversity continuity
signals and heartbeat-derived integrity.

### HTC ownership boundary

`src/contracts/htc-boundary/v1/index.ts` resolves the ownership ambiguity
identified by `RC-HTC-002` without authorising extraction.

Current rule:

- HTC product/domain truth remains product-owned;
- Atlas owns the shared constitutional substrate;
- physical repository containment does not transfer truth ownership;
- connectivity does not grant authority;
- the runtime is still physically fused;
- no standalone data/auth/deployment split is claimed.

The federation declaration is reconciled to that boundary.

### Release readiness gate

`src/modules/software/v2-release-readiness.ts` makes the V2 threshold
inspectable and fail-closed.

A gate is satisfied only when it has positive evidence references and no
remaining gaps. Unknown does not become probably true.

The current RC deliberately remains **not releasable**.

## Current gate projection

| Gate | Current standing | Reason |
| --- | --- | --- |
| witnessed transitions | unknown | implementation + tests exist, but no successful focused execution has been observed |
| bounded evidence | satisfied by repository evidence | existing versioned evidence/federation contracts plus Witness bundle references |
| generic federation | satisfied by repository evidence | versioned federation registry already spans multiple products |
| orphan integrity | unknown | new cross-envelope projection exists but has not completed a successful execution |
| product independence | unknown | HTC ownership boundary is explicit, but standalone product data/auth/deployment independence is not proven |
| custody / recovery | unknown | restore equivalence and disaster-recovery rehearsal remain unresolved |
| reproducible certification | unknown | a clean-checkout V2 certification pass has not been observed |

## Verification command

The branch now declares:

```sh
bun run v2:certify
```

which runs the focused V2 contracts/readiness tests, federation tests, the full
Vitest suite and production build.

## CI observation

GitHub Actions did start for the PR, but sampled failed jobs expose no normal
steps and no job logs. Therefore this receipt does **not** classify those red
workflow conclusions as code/test failures.

A successful execution remains required before the new gates can be promoted.

## Preservation

Historical contradictions and earlier architectural states remain provenance.
This slice changes the current projection where new code/evidence warrants it;
it does not rewrite the path that led here.
