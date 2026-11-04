# Diamond ↔ Witness: bounded evidence integration (draft)

Date: 2026-11-04. Scope: Atlas source only. Related #185 and #212.

## Ownership
- Witness remains independently publishable and owns the append-only observation chain, signatures and verification. Do not import Diamond into Witness.
- Diamond may consume a **read-only projection** of a report obtained from `Recorder.verify()`. A report supplied by a browser/client is not trusted evidence until verified by a trusted process.
- Chain integrity and device attribution are not factual truth, external timestamp proof, human approval, skill activation, operational continuity or security clearance.
- No new ledger, authority, database table, network endpoint, permission, deployment or automatic security decision is introduced.

## Implemented in this PR
- Pure typed projection `src/modules/diamond/lib/witness-evidence.ts`.
- Refusal on empty chains, unsigned entries, integrity findings and inconsistent reports.
- Focused negative tests. Tests have **not been executed in this connector session**; CI must establish results.

## Follow-on proof gates
1. #185: run seven existing continuity matrix cases using existing retrieval harness; separately label simulated vs observed model/tool activation, preserve corrections and typed absence. Witness is only an optional integrity envelope for the resulting receipts.
2. #212: assess original audit findings and open follow-ups before marking anything complete. Confirm trusted server-side verification, identity binding, tenant isolation, revocation and tamper/rollback tests. Witness never grants an approval.
3. Diamond repo: reconcile its existing evidence contracts before adding an adapter; preserve proprietary boundaries and explicit ownership.
4. Validate package typecheck, focused Vitest, CI and full security review before considering integration into runtime.

## Acceptance
- Tampering, broken links, unknown signatures, empty evidence and contradictory reports cannot be promoted to verified.
- No claim that passing verification proves continuity activation, authorisation, factual accuracy or AGI.
- No merge or deployment without separate approval.
