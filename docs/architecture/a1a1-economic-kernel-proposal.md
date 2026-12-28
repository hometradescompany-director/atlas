# A1A1 Economic Kernel: coin-capable, not coin-dependent

Status: architecture proposal only. No runtime, database, credential or monetary changes authorised by this PR.

## Principle
Value follows verified contribution. Authority follows explicit delegation. Ownership follows lawful provenance. Cryptography protects evidence; it does not create truth.

## Boundaries
- Atlas canonical chain: identity -> event -> transformation -> evidence -> outcome.
- Economic ledger is separate from provider credential vault and agent delegation.
- No agent may mint, transfer, redeem, or alter value through provider credentials or inherited authority.
- Contribution evidence does not automatically transfer intellectual-property ownership.
- No blockchain, public token issuance, trading, redemption, exchange or custody feature in V1.
- Regulatory classification and Australian legal review required before transferable/redemption features are enabled.

## Initial economic kernel
- Append-only, immutable double-entry journal; integer minor units with explicit denomination and precision.
- Separate promotional, earned, purchased and reserved entitlements; no implied cash equivalence.
- Idempotency keys, transaction-level balance conservation, deterministic replay and compensating entries.
- Explicit tenant/account ownership, bounded policy decisions, signed approvals where required, and rejection evidence.
- Link every transaction to attributable events, evidence and policy version; redact secrets and personal data.
- Reconciliation reports and independent audit exports; prohibit negative balances unless explicitly designed and approved.
- Track provider usage and costs separately from A1A1 credits, with transparent billing and liability accounting.

## Optional cryptographic layer
- Canonical serialization, domain-separated hashes, versioned algorithms, signatures and key rotation.
- Optional tamper-evident checkpoint/Merkle proofs; no reliance on hashing alone for identity, authorization or truth.
- Settlement adapter interface disabled by default; future external rails must not redefine canonical ledger authority.

## Provider credential vault hardening (separate security domain)
- Provider-issued API keys/OAuth only; Atlas cannot mint external provider credentials.
- Server-side encrypted secret storage, key management and rotation; no plaintext browser, logs, agent context or event payloads.
- Explicit per-provider scopes, tenant isolation, consent, expiry, revocation and audit of non-secret metadata.
- Spending quotas, rate limits, abuse monitoring, reconciliation and failure-safe behavior.
- Never allow credential compromise to authorize economic transactions.

## Delivery gates
1. Inventory existing Atlas/Swarm/Lovable credit and credential systems, migrations, authority guards and related PRs; avoid duplicates.
2. Threat model and ADR with invariants, schema proposal, ledger/credential separation and regulatory decision record.
3. Small reviewable ledger-contract PR with property tests for conservation, replay, idempotency, concurrency and reversals.
4. Separate vault-hardening PR with tenant isolation, revocation and leak-prevention regression tests.
5. Only then propose an internal nontransferable credit pilot with transparent user accounting.
6. Future coin design stays a dormant adapter until legal, financial, security and governance approvals.

## Non-goals / release constraints
No migrations applied, no production writes, no deployment, no automatic merge, no changes to existing PR #234, no secret handling in documentation, and no invented claims of regulatory clearance.

## Copilot review request
Inspect canonical main and open PRs before coding. Identify existing implementations and actual gaps. Propose bounded follow-up PRs, tests and evidence, with explicit provenance and authority boundaries. Do not implement a token launch or merge autonomously.

## Lovable alignment
Plan mode only. Read this GitHub document as the authoritative proposal; reconcile against Lovable Atlas current implementation. Return a gap analysis and cost-aware plan, with zero code edits or deployment. GitHub remains canonical for review.
