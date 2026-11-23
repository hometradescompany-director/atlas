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
- [ ] Reconcile the PR against current canonical main, preserving other migration inventory entries.
- [ ] Execute the full Supabase migration chain and database suite.
- [ ] Verify tenant-specific approval semantics and live authentication/RLS configuration.
- [ ] Execute competing decisions in independent database transactions.
- [ ] Obtain fresh full Atlas CI on the integrated candidate and review the complete stack.

The six Vitest tests include an in-memory client simulation of competing
decisions; that is not a concurrent PostgreSQL transaction test. The focused
fixture does not complete these remaining gates. No PR merge, production write,
deployment, credential change or paid job was performed for this verification.
