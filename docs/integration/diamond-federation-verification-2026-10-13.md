# Atlas–Diamond federation verification — 2026-10-13

## Verified from current repository documentation
- Atlas owns identity, permissions, governed events, evidence and stewardship.
- Standalone Diamond owns defensive execution, findings and receipts.
- Diamond documents local `AtlasDiamondHandoff/v1` review, but expressly has no authenticated network transport.
- `seed.diamond-runtime-expansion` remains deferred with `no_runtime`.

## Atlas source inventory (execution packet step 1)
Inspected at base `bfa111a`. Atlas contains **declarations and guards only**; there is no Atlas-side `AtlasDiamondHandoff/v1` producer, receiver, schema or parser.

| Concern | Atlas evidence | Finding |
| --- | --- | --- |
| Handoff contract | `src/modules/software/federation.ts:569-638` (`diamond-security-suite`) | Contract name is cited as a string pointing at Diamond's `src/integrations/atlas/handoff.ts`; no Atlas schema or code. `eventHandoff.direction: "none"`, idempotency `not-yet-declared`. |
| Producer / receiver | repository-wide search for `AtlasDiamondHandoff` | Only `federation.ts` and docs. **Absent.** |
| Identity / authority mapping | `federation.ts` `authority: NO_AUTHORITY`; `src/contracts/product-federation/v0` | Diamond is not a consumer of the Atlas provider; no service identity, audience, expiry or revocation binding. **Absent.** |
| Receipt ingestion / replay | `src/modules/gateway/lib/event-ingest.ts:72` (`parseEventIngest`) | Generic `atlas-event/v1` ingest exists (used by Swarm); no Diamond event names, grant or wiring. **Absent for Diamond.** |
| Deferred seed | `src/modules/holonarchy/seeds/register.ts:74-98`, `src/modules/diamond/lib/expansion-receipt.ts:23` | `seed.diamond-runtime-expansion` deferred, `no_runtime`, hard-stop guarded. **Confirmed.** |
| Existing guard tests | `src/modules/software/__tests__/federation-registry.test.ts:56-69`, `src/contracts/product-federation/__tests__/metropolis-gate.test.ts:22-95` | Assert product truth ownership, no authority, `eventHandoff.direction === "none"`, empty capabilities, deferred expansion. |

Diamond-side claims above could not be re-verified from this environment (`diamond-security-suite` returned 404 to the Atlas agent); they rest on the 2026-09-20 inspection recorded in `federation.ts` and `docs/integration/metropolis-wire-v1-2026-09-20.md`.

### Test results
`npx vitest run src/contracts/product-federation src/modules/software/__tests__/federation-registry.test.ts src/modules/software/__tests__/diamond-evidence.test.ts src/modules/diamond src/modules/holonarchy` — 24 files, 412 tests passed (2026-10-13).

### Rollback
Documentation only. Revert this file's commit; no runtime, schema, migration or capability state changes.

## Outstanding evidence
- Identify actual Atlas-side producer/receiver source and versioned schema; compare with Diamond's executable contract, not just READMEs.
- Verify cryptographic or authenticated service identity, revocation, audience binding, expiry and replay semantics; absence must fail closed.
- Verify receipt ingestion into Atlas canonical history through an authorised, idempotent boundary, never direct Diamond database writes.
- Add negative contract fixtures and cross-repository compatibility CI; test deployments with explicit authorisation before claiming live connectivity.

## Execution packet
1. Inventory source and tests, report exact paths and test commands.
2. Create small reviewable test-only PR(s) for handoff fixtures and refusals.
3. Design transport separately; keep disabled until security approval and end-to-end smoke tests.
4. Preserve Atlas/ Diamond independent versioning and proprietary boundaries. Do not copy whole subsystems or promote deferred seeds.

**Assessment:** complete operational wiring is unverified; authenticated transport is documented absent. This is an evidence and planning document, not a live integration claim.
