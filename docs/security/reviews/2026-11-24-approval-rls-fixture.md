# Approval INSERT and decision boundary: executed offline fixture

Observed on 24 November 2026 (Australia/Brisbane), starting from PR #224 head
`20d83f2052b0449eb57422ecd4cff69eb48bebcc`.

## Change and result

The existing pgTAP suite could not parse: two statements used `$INSERT ... $`
instead of valid PostgreSQL dollar quoting. Those negative INSERT cases also
used an owner-only actor, while the existing `is_staff` helper recognizes admin
or tradie. Such an actor could be rejected by the old staff policy, leaving the
new pending-only policy untested.

The suite now uses valid dollar quoting, explicitly verifies an admin is an
eligible staff actor, accepts a legitimate pending request from that actor, and
tests forged approval and prewritten decision metadata with the same actor.
The plan increases from 10 to 12 assertions. No production policy is changed.

Executed results:

| Verification | Result |
| --- | --- |
| Original SQL suite | Fails to parse, PostgreSQL SQLSTATE `42601` |
| Corrected suite with the proposed migration | **12/12 pgTAP assertions pass**, transaction rollback verified |
| Same suite with only the old INSERT policy restored | **Expected failure:** assertions 5 and 6 accept forged rows instead of raising `42501`; the other 10 pass |
| Existing approval-boundary Vitest file | **6/6 tests pass** |
| Strict TypeScript check of approval-boundary and shared types | Pass |
| Migration inventory receipt | Recomputed blob `92a15aee707585d3a94ff6d37e0dea54de52ae09` matches MIG-0083; both created policies are listed |

The counterexample changes only the INSERT policy inside a disposable database;
the decision-field grants and independent pending-only UPDATE policy stay in
place. It proves the INSERT assertions distinguish this fix from the original
policy rather than succeeding because the actor has no staff access.

## Reproduce the disposable fixture

The helper creates an in-memory PGlite PostgreSQL instance; it accepts no remote
database URL. Dependency installation below is isolated from Atlas's manifest
and lockfiles. Versions used here were PGlite **0.6.0 / PostgreSQL 19.0**, pgTAP
**1.3.5**, Node **24.22.3**, Vitest **4.1.10** and TypeScript **5.9.3**.
The pgTAP source is pinned by commit and checked by its Git blob identity before
execution. The two substitutions match pgTAP's upstream Makefile on Linux.

```sh
ATLAS_RLS_TOOLS=$(mktemp -d)
npm install --prefix "$ATLAS_RLS_TOOLS" --no-save --ignore-scripts --no-audit --no-fund @electric-sql/pglite@0.6.0
curl --fail --location https://raw.githubusercontent.com/theory/pgtap/21ceed193bf370892d530c5115680839ee322851/sql/pgtap.sql.in --output "$ATLAS_RLS_TOOLS/pgtap.sql.in"
export ATLAS_RLS_PGLITE_MODULE="file://$ATLAS_RLS_TOOLS/node_modules/@electric-sql/pglite/dist/index.js"
export ATLAS_RLS_PGTAP_SQL="$ATLAS_RLS_TOOLS/pgtap.sql.in"
node scripts/security/approval-rls-fixture.mjs
node scripts/security/approval-rls-fixture.mjs --legacy-insert
```

The first invocation must exit 0 with 12 assertions passing. The second must
exit 1 and show exactly the two INSERT regressions. A successful exit from the
second invocation would invalidate the regression evidence.

Other executed commands, using the existing focused toolchain:

```sh
vitest run src/modules/permissions/lib/__tests__/approval-boundary.test.ts
tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --types node src/modules/permissions/lib/approval-boundary.ts src/modules/permissions/types.ts
```

## Evidence boundary and remaining merge gates

The fixture bootstraps synthetic auth users, an `auth.uid()` GUC projection and
the declared application role enum. It reads the actual user-role table and
timestamp trigger from the initial migration, applies the original permissions
migration, installs the later `has_role` / `is_staff` definitions, and applies
the proposed approval migration before executing the actual pgTAP suite.
It is a focused PostgreSQL policy execution, not a replay of the entire
Supabase schema or a production migration.

- [x] Valid pgTAP SQL and an actor eligible under the old staff policy.
- [x] Legitimate pending INSERT and malicious direct INSERT regressions executed.
- [x] Self-decision, non-approver, forged-actor and repeat-decision assertions executed.
- [x] Independent owner/admin decisions and request-field grants checked.
- [x] Counterexample proves both INSERT tests detect the old policy.
- [x] Existing migration blob provenance checked without rewriting history.
- [x] Reconcile the PR against current canonical main, preserving other migration inventory entries.
- [ ] Execute the full Supabase migration chain and database suite.
- [ ] Verify tenant-specific approval semantics and live authentication/RLS configuration.
- [ ] Execute competing decisions in independent database transactions.
- [ ] Obtain fresh full Atlas CI on the integrated candidate and review the complete stack.

The six Vitest tests include an in-memory client simulation of competing
decisions; that is not a concurrent PostgreSQL transaction test. The focused
fixture does not complete these remaining gates. No PR merge, production write,
deployment, credential change or paid job was performed for this verification.

## Canonical branch reconciliation

The follow-up branch update retains the prior PR head
`31155efd56b79d0243b69f0b7ab72dfcf36e2934` and canonical main
`c23d2e550388c5ecfc4240eb87fbce421d84f453` as commit parents. This synchronizes
the candidate branch; it does not merge this PR into main.

Both branches had independently added the same continuation filename and
`MIG-0083`. Main's triadic-root-guard receipt stays unchanged. The approval
receipt is now `MIG-0084` in
`mem/migrations/inventory-continuation-2026-11-24-approval-decisions.json`, with
explicit evidence linking its original MIG-0083 identity and unchanged SQL blob.
The original generation metadata and prior Git history remain attributable.

The verification snapshot fetched 161 exact main corpus files. Before adding
the approval change, the real dashboard generator reproduced main's exact
dashboard blob `fdbb5475c2271f48b3fe044e0f3e35481971f559`. Adding the original
approval receipt reproduced `id.duplicate` for MIG-0083. After reconciliation,
the actual cohesion baseline validator passes with **84 live / 84 inventoried
migrations**, no orphaned or uninventoried migrations, and no validation errors.
The dashboard was regenerated by that renderer, not hand-edited.

The main and original-base permission-function blobs were identical before
applying this PR's owned changes. No unrelated permission behavior was discarded
to resolve the branch. Full Supabase execution, tenant semantics, independent
transaction races and fresh complete CI remain the unchecked gates above.

## 2026-12-22 rebase onto main

The candidate was rebased onto canonical main
`846422f37f46c790dd1e752ba7e2edd18dbec33e`. Main had since assigned `MIG-0084`
and `MIG-0085` to the 2026-12-07 device-owner migrations, so this receipt is
now `MIG-0086` in
`mem/migrations/inventory-continuation-2026-12-22-approval-decisions.json`,
continuing from the 2026-12-07 shard. The migration file was re-dated from
`20261013085000` to `20261222120000` so that it orders after every migration
already on main. Its SQL and Git blob `92a15aee707585d3a94ff6d37e0dea54de52ae09`
are unchanged.

- Cohesion validator: **86 live / 86 inventoried migrations**, no errors.
  Restoring the previous `MIG-0084` id fails with `id.duplicate`, as expected.
- The dashboard was regenerated by the real renderer. Main's 85/85 counts
  became 86/86; no other line changed.
- The disposable fixture against the re-dated migration passes **12/12** pgTAP
  assertions. `--legacy-insert` still fails exactly the two forged-INSERT
  assertions.
- Permissions, cohesion and quote-decision security suites pass (34 tests).
  Protected migrations pass 2/2.

The open gates above are unchanged: the full Supabase replay, tenant and live
auth/RLS semantics, independent-transaction concurrency, and whole-stack review.

## 2026-12-25 — migration replay and independent-connection concurrency

Run on head `5169cea` plus this evidence commit, PostgreSQL **18.7**, pgTAP **1.3.3**, psycopg 3.

**Full migration replay.** `scripts/security/replay-migrations.sh` boots a fresh database with
`scripts/security/supabase-shaped-bootstrap.sql` (Supabase roles, `auth` and `storage` stubs) and
applies all **86/86** migrations in filename order, each in its own transaction, with no errors. The
pgTAP suite `supabase/tests/database/approval_requests_rls.test.sql` then passes **12/12** against
the fully replayed schema — not the reduced fixture. Boundary: this is plain PostgreSQL with Supabase
stubs, not the hosted Supabase image (PG 15/17, real GoTrue/PostgREST); a hosted replay remains
advisable before the production migration.

**Competing decisions on independent connections.** `scripts/security/approval-concurrency.py`
seeds a tradie requester, an owner and an admin, then for each round has the owner and admin open
separate connections and transactions as `authenticated` and decide the same pending request at
once, plus a held-lock interleave where the second decision must wait on the first.

| Database | Isolation | App `status='pending'` predicate | Result (per mode) |
| --- | --- | --- | --- |
| All 86 migrations | read committed | with / without | 100/100 rounds: one winner, other updates 0 rows; row matches winner |
| All 86 migrations | repeatable read, serializable | with / without | 100/100 rounds: one winner, other gets serialization failure |
| Negative control: 85 migrations (without `20261222120000`) | read committed | without | **30/30 rounds both decisions succeed** — the race is real under the old policy |

So the new UPDATE policy alone (without relying on the app's predicate) makes decisions single-use
under PostgREST's default read-committed isolation, and the test detects the regression when the
migration is removed.

**Tenant semantics — finding, not a pass.** `approval_requests` has no tenant column, and
`has_role`/`is_staff` ignore `user_roles.scope_type`/`scope_id`. Today any owner or admin may decide
any request in the deployment, i.e. one deployment = one business. Also note `is_staff` = `admin` or
`tradie` only, so `office`/`estimator` users cannot file approval requests.

## Business-scoped approvals (MIG-0087, stacked on #224) — 2026-12-25

The tenant finding above is resolved by `supabase/migrations/20261225120000_approval_business_scope.sql`,
on its own PR stacked on #224. The #224 evidence above (86 migrations, 12/12, 100/100 races, 30/30
negative control) is retained as recorded; nothing in MIG-0086 changed.

**Owner direction.** Scope approvals to the owning business using the existing tenancy and role
architecture; every request has an explicit business; owners/admins approve only within it; users of
several businesses act under an explicit active business; office staff and estimators may file within
their assigned permissions; filing and deciding stay separate; cross-business approval only by explicit
delegation; legacy requests without a verifiable business fail closed.

**How it maps onto what already exists.**

| Rule | Mechanism |
| --- | --- |
| Explicit business | `approval_requests.organisation_id` → `organisations`; `CHECK (organisation_id IS NOT NULL) NOT VALID` binds every new row and every update |
| Active context | `active_organisation_id(auth.uid())` must equal the request's business, for filing and for member decisions |
| Who may file | active `organisation_memberships` role in owner/admin/office/estimator/tradie **and** that role holds the permission in `role_permissions` |
| Who may decide | active owner/admin membership in that business (`is_org_approver`), or a delegation below; global `user_roles` grant nothing |
| Delegation | `approval_delegations`: granted by an owner/admin of the business via `grant_approval_delegation`, to an owner/admin of a different home business, exercised only with that home business active, revocable, optionally expiring, logged to `system_events`. Grants approval decisions only — not membership, not filing, not data access |
| Entity coherence | trigger `guard_approval_request_org` refuses a request whose entity resolves (via `entity_scope`) to another business, or cannot be resolved |
| Legacy rows | not backfilled; invisible to approvers, undecidable by policy and by the constraint; still visible to their requester |

A delegation table rather than a scoped `user_roles` row: `has_role`/`is_staff` ignore `user_roles`
scope and `user_roles` is unique on `(user_id, role)`, so a scoped admin row there would become a
deployment-wide admin.

**Local evidence** (Supabase-shaped PostgreSQL 18.7, stub auth/storage — not hosted Supabase):

- 87/87 migrations replay; `approval_requests_rls.test.sql` 12/12 (same 12 assertions, fixture now
  gives the four actors one business; assertion 3 checks `can_request_approval_in` instead of
  `is_staff`); new `approval_business_scope.test.sql` 35/35 covering tenant isolation, active context,
  role permissions for filing, delegation grant/use/revoke/expiry/home-standing, legacy fail-closed,
  entity coherence and audit rows.
- Mutation check: removing each guard in turn (global-role admission, active-context check,
  revocation, expiry, delegate home standing, filing-role list, permission grant, entity trigger,
  legacy policy) makes at least one named assertion fail.
- `approval-concurrency.py` now races four separate connections per round — owner and admin of the
  business, a delegated admin from a second business, and that business's undelegated owner:
  600/600 rounds across three isolation levels, with and without the app predicate, exactly one winner;
  the undelegated foreign owner never wins. `--scope-racers=0` reproduces the original two-racer run.

Open: hosted Supabase replay before production; UI for granting/revoking delegations (SQL functions
only for now); existing pending requests filed before MIG-0087 must be re-filed under a business.

## MIG-0087 review follow-ups (2026-12-26)

An independent static review of #334 approved the membership/active-context approach and the narrow delegation model, and asked for three bounded follow-ups. It did not execute tests or certify production readiness.

1. **Renewal after expiry.** `approval_delegations_one_live` covers every unrevoked row, including lapsed ones. Defined behaviour: `grant_approval_delegation` locks the pair's open row (`FOR UPDATE`). A live row refuses the grant (`23505`, revoke first), so every change of terms has its own grant and revoke record. A lapsed row is closed with `closed_reason = 'expired_renewed'` in the same transaction as its replacement and audited once as `approval.delegation.expired_closed`, which names the replacement. New `closed_reason` column, constrained to agree with `revoked_at`/`revoked_by`.
2. **Idempotent revocation.** `revoke_approval_delegation` now returns `boolean`. Authority is checked on every call, closed rows included, so there is no state oracle for non-approvers. The guarded `UPDATE … WHERE revoked_at IS NULL RETURNING` is the only transition, and only the call that performs it writes `approval.delegation.revoked`. Repeat or concurrent revokes return `false` (READ COMMITTED) or a serialization failure (REPEATABLE READ / SERIALIZABLE) and write nothing.
3. **App boundary fails closed.** `evaluateApprovalDecision` no longer has a global-role path: `decisionActorRoles` and `approver-role-required` are removed, `organisation_id` is required on `ApprovalStanding`, and an omitted, null, empty or blank business identity is refused `business-identity-required` even when the actor holds global owner/admin and claims authority. Only a literal `true` from `can_decide_approval_in` grants business authority.

Evidence (local Supabase-shaped PostgreSQL 18.7, stub auth/storage; not hosted Supabase):
- 87/87 migrations replay; `approval_requests_rls` 12/12 unchanged; `approval_business_scope` 47/47 (35 prior + 12 new: renewal, overlap refusal, renewed delegation decides, repeat revoke no-op, single revoke event, closed-row authority).
- `scripts/security/delegation-concurrency.py`: 450/450 rounds over revoke, renew-after-expiry and fresh grant × 3 isolation levels × {simultaneous, held-lock}. Each has exactly one transition, one audit event and the expected open-row count. Negative control: with the previous unguarded revoke, both concurrent revokers returned success and wrote two events in the first READ COMMITTED round.
- `approval-concurrency.py` 300/300 rerun (50 rounds × 6 modes) unchanged.
- Vitest boundary suite 11 → 14 cases (two global-role cases retired, five fail-closed cases added), including omitted/undefined/empty/blank identity with a stray global roles field, and truthy non-boolean authority.
