# V1 offline lifecycle implementation packet (issue #245)

Status: **work requested, not implemented**. This packet opens a bounded Copilot implementation session. Do not count this document as an executable lifecycle or a passing test.

## Mission
Deliver a deterministic, offline, synthetic V1 lifecycle through Atlas's existing identity, event, authority, relationship and evidence contracts, respecting Swarm's residence ownership. This is a **fixture**, not a live Atlas–Swarm connection.

## First: inspect and reconcile
- Inspect existing Atlas contracts and tests for entity identity, Gateway/Guardian decisions, event provenance, Witness evidence, and Swarm federation/residence handoff.
- Search PR #81 (Metropolis wire), PR #149 (Endless Entities lifecycle map), and issue #245 before creating any competing schema or abstraction.
- Record exact file paths, existing ownership, and any missing pieces. Reuse established APIs. Do not rewrite canonical main, change production permissions or introduce a second registry/event spine.
- If this branch was based on an older main snapshot, document that discrepancy and keep the PR draft until rebased safely; do not force-push.

## Implement 3 sequential slices, subject to findings
1. **Pure typed fixture**: deterministic synthetic V1 actor/environment, role declarations, correlation/causation IDs, event IDs, UTC timestamps and authority-request envelope. No real Alice/A1 identity or consciousness claims.
2. **Lifecycle interpreter**: identity -> bounded authority evaluation -> residence requested -> admitted -> rested -> ready -> departed -> evidence receipt. All steps replayable and ordered. Never infer authority from semantic labels, witnessed claims, or completed actions alone.
3. **Negative tests and CLI demo**: unauthorized actor, missing receiver, missing authority, duplicate/replayed transition, out-of-order transition, tampered/contradictory evidence, and idempotent replay. Read-only receipt projection for possible Hub Tech Codex inspection, no write bridge.

## Acceptance
- Local offline command prints deterministic transitions and typed refusal results; repeat runs produce stable IDs/results given fixed fixture inputs.
- Focused tests include positive and negative paths, provenance per transition and immutable original receipts.
- Report actual commands and results. Distinguish authored tests from executed tests and distinguish fixture simulations from live services.
- No network calls, cloud spending, secrets, real personal data, migrations, deployment, new grants or automated promotion.
- Keep scope manageable in one Copilot session; if existing contracts block completion, stop with a tested smaller vertical slice and document the blocker rather than fabricating completion.

## Handoff
Copilot: implement this packet in this PR branch. Add code, tests, runnable demo and evidence documentation, then report exact files and commands. **Do not merge.** Human review and fresh CI are required.
