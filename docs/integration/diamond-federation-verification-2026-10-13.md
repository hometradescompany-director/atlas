# Atlas–Diamond federation verification — 2026-10-13

## Verified from current repository documentation
- Atlas owns identity, permissions, governed events, evidence and stewardship.
- Standalone Diamond owns defensive execution, findings and receipts.
- Diamond documents local `AtlasDiamondHandoff/v1` review, but expressly has no authenticated network transport.
- `seed.diamond-runtime-expansion` remains deferred with `no_runtime`.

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
