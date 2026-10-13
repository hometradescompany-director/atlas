# Atlas defensive security audit — first phase

**Status:** Draft; bounded first-phase review, not a complete security certification  
**Audit date:** 2026-10-13  
**Audited repository state:** `hometradescompany-director/atlas` `main` at
`f723a2aea147970ea07fab7716137f6b93709e1a`  
**Report/register:** this file and
[`2026-10-atlas-full-audit-findings.json`](2026-10-atlas-full-audit-findings.json)  
**Execution boundary:** no production database changes, credentials, rotation,
deployment, destructive tests, brute force, intrusive scanning, or live exploit
traffic. No secrets or secret values are included.

This is a point-in-time assessment of the exact main SHA above. Regression
remediations described below are later changes on the audit branch and do not
change that baseline. The audit branch is the separate draft PR for issue #212;
neither this report nor the referenced follow-ups authorize a merge or deploy.

## Executive summary

Four fail-closed defects were confirmed in the newly merged, pure Guardian
transition evaluator (#210): an invalid evaluation clock could bypass time
comparisons; blank approver IDs were accepted; unknown runtime permission
decisions fell through; and replay classification compared only proposal ID,
revision, and destination status. All four are fixed on this audit branch with
focused regression tests. The evaluator has no runtime caller or durable ledger
in the audited source, so these are confirmed contract defects, **not evidence
of a remotely reachable exploit**. Approver authenticity/standing still needs a
trusted caller and durable approval source before this evaluator is wired into
an authority-bearing path.

The package-lock audit returned **24 advisories** (2 critical, 15 high, 6
moderate, 1 low); the production-only audit returned **19** (1 critical, 14
high, 3 moderate, 1 low). The critical production advisory is
`proxy-addr@2.0.7`, reachable in the dependency graph through
`@lovable.dev/mcp-js@0.26.1` → `@modelcontextprotocol/sdk@1.28.0` →
`express@5.2.1`. The vulnerable code path was not shown to be reachable in
Atlas's deployment. The second critical, `shell-quote@1.10.0`, is development
only through `launch-editor`. No dependencies were changed; urgent dependency
triage belongs in a separate, narrowly scoped remediation PR.

Other material follow-ups are approval-request self-decision/replay controls,
the provenance identity supplied to a privileged triadic RPC, enforcement of
Gateway scope declarations, and evidence-receipt freshness/authenticity. These
are described with reachability limits in the register. No cross-tenant RLS,
MCP-tool, or public API exploit was confirmed in this bounded review; live RLS,
deployment configuration, and full route-by-route testing remain unverified.

## Architecture and data-flow threat model

| Principal / input | Assets and path | Trust boundary and controls observed | Residual question |
| --- | --- | --- | --- |
| Browser user / customer | TanStack Start routes and server functions → Supabase | `requireSupabaseAuth` calls Supabase `auth.getClaims` with the publishable key and forwards the verified user token; database RLS remains the user-query boundary (`src/integrations/supabase/auth-middleware.ts:9-78`). | Policies and tenant joins were sampled, not exercised against a database or exhaustively reviewed. |
| Server-side application | Service-role Supabase client → privileged tables/RPCs | The service-role client is isolated in a server-only module and explicitly bypasses RLS (`src/integrations/supabase/client.server.ts:1-41`). Call-site authorization was not exhaustively traced. | Confirm every service-role call has a server-side authorization boundary and cannot be reached from client bundles. |
| OAuth/MCP client and tool arguments | `/mcp`, `/.well-known/oauth-protected-resource`, MCP list/invoke routes → tool handlers → Supabase | The MCP issuer uses the project Supabase OAuth issuer (`src/lib/mcp/index.ts:32-48`); MCP Supabase access forwards the user token and publishable key (`src/lib/mcp/supabase.ts:54-61`), not the service role. | Per-tool least privilege, prompt injection, quotas, tool-output handling, and ingress forwarded-header behavior were not dynamically tested. |
| Gateway client / bearer token | Public v1 gateway endpoints → token lookup → capability match → service-role reads and audit events | Tokens are hashed, checked for revocation/expiry, and capability matching denies a missing verb/subject-kind grant (`src/modules/gateway/lib/pipeline.server.ts:9-27,59-121`). | `scope` is present in the row and federation declarations but is not passed to the matcher; see `ATL-GW-001`. |
| Webhook/provider | HomeFlow, Twilio, GitHub and other public hooks → event/identity ingestion | Route inventory includes provider-specific signature paths; HomeFlow's integration has raw-body signature tests. The complete provider matrix and production secret configuration were not tested. | Validate each provider's current signature, timestamp/replay window, tenant binding, rate limit, and retention behavior in an isolated environment. |
| Maintainer / GitHub Actions / dependency publisher | Workflow triggers → package install/build/test → artifacts and secrets | The security regression workflow uses read-only repository permissions, an offline manifest job, and a minimum executed-test threshold for live tests (`.github/workflows/security-regression.yml:33-56,58-93`). Lockfiles are present. | Branch-protection requirements, artifact attestations/provenance, all workflows/actions, secret rotation, and deployment permissions were not verified. |
| Untrusted documents, events, model output | MCP/tool inputs, imported evidence, events and generated interpretations | Source/evidence and authority are separated in the reviewed contracts; Federation v0 says a declaration is not runtime authority (`src/contracts/product-federation/v0/index.ts:1-15`). | Prompt-injection resilience and safe propagation/retention of untrusted text were not tested end-to-end. |

### Surface inventory reviewed

- **Authentication/authorization:** Supabase OAuth/JWT call sites, server auth
  middleware, user-scoped and service-role clients, permission approvals,
  Gateway token/capability checks, and Guardian transition logic.
- **Entry points:** MCP OAuth/resource metadata and tool routes, selected public
  API and integration/webhook paths, and server functions. This was an
  inventory/sample, not a complete review of every route or tool.
- **Database/storage:** 82 migration files and the security surface manifests
  were searched; RLS/policy patterns and the approval-request policy were
  sampled. The offline manifest declares no anon-callable database functions
  and no public buckets (`src/modules/security/restricted-surface.ts:10-16,
  67-94`).
- **Frontend/deployment:** source configuration and header probes were checked
  at a high level. Runtime CSP, HSTS, frame, content-type and referrer headers
  are not established by this source-only review.
- **Supply chain/CI:** `package.json`, `package-lock.json`, `bun.lock`, selected
  workflows and the npm advisory database were checked. No lockfile changes
  were made.
- **Federation/Witness:** the in-repository Product Federation v0 declarations,
  provider declaration, Human Agency evidence receipt and related tests were
  sampled. A receipt or event is not itself proof of current authority or
  factual truth.

### Explicitly untested in this phase

No dynamic or live tests were performed for cross-tenant RLS, service-role
call-site completeness, OAuth/session expiry or revocation, approval identity
proof, replay under concurrent writers, MCP/tool prompt injection, SSRF
destinations, XSS/injection, CORS/CSP, application rate limits, or storage
authorization. The open Diamond redirect PR (#156) is relevant to SSRF
containment but is not a current-main verification. Provider webhook signatures
were inventoried, not each independently reproduced. No deployed security
headers, GitHub branch-protection rules, action pinning/provenance attestations,
secret rotation, event/Witness retention policy, backup restore, disaster
recovery, or rollback rehearsal was verified.

## Findings register

Stable IDs and machine-readable records are in the adjacent JSON file. Severity
is the upstream advisory severity for dependency findings; for code findings it
reflects the potential consequence if the path is used. “Confirmed” identifies
the observed code/configuration behavior, not necessarily a remotely exploitable
production path.

| ID | Severity / standing | Finding | Owner and follow-up |
| --- | --- | --- | --- |
| `ATL-GUARD-001` | Medium; confirmed at baseline, fixed on branch | Invalid clock could bypass approval time checks. | Guardian transition maintainers; focused test in this branch. |
| `ATL-GUARD-002` | Medium; confirmed at baseline, fixed on branch | Blank approver ID passed approval validation. | Guardian transition maintainers; identity authenticity remains follow-up work. |
| `ATL-GUARD-003` | Medium; confirmed at baseline, fixed on branch | Unrecognized runtime permission decision fell through. | Guardian transition maintainers; runtime validation/test added. |
| `ATL-GUARD-004` | Medium; confirmed at baseline, fixed on branch | Replay check could equate requests with different intent. | Guardian transition maintainers; compare full request payload except evaluation clock. |
| `ATL-AUTH-001` | Medium; confirmed control-integrity gap | Approval endpoint permits an owner/admin to decide their own request and update an already-decided request. | Permissions/database maintainers; review open PR #69, rebase to current main, verify SQL/RLS and atomic single-use behavior. |
| `ATL-AUTH-002` | Medium; suspected caller-attribution gap | A server-only triadic writer forwards a supplied actor ID to a service-role RPC; no non-test caller was found. | Triadic registry maintainers; review open PR #208 and prove trusted identity binding before adding callers. |
| `ATL-GW-001` | Medium; confirmed enforcement mismatch, impact unverified | Gateway capability scope is not part of runtime matching or the grant input. | Gateway/federation maintainers; define scope semantics and add object/tenant-bound regression tests before relying on declared scope. |
| `ATL-FED-001` | Low; design limitation | Human Agency evidence receipt has a parseable `generatedAt`, but no issuer authentication or expiry contract. | Federation maintainers; add verification/freshness only before any consumer treats receipts as runtime evidence. |
| `ATL-MCP-001` | Medium; suspected deployment-dependent | MCP routes enable `trustForwardedHost`; safety depends on ingress overwriting forwarded-host headers. | Deployment/MCP maintainers; verify ingress configuration without sending traffic to production; disable or allowlist if not guaranteed. |
| `ATL-SCA-001` | Critical advisory; runtime reachability unverified | Production dependency tree contains vulnerable `proxy-addr@2.0.7` (GHSA-jqcg-44mw-7w3h). | Dependency maintainers; prioritize separate update/override review and test the deployed proxy chain. |
| `ATL-SCA-002` | Critical advisory; dev-only | Development tree contains `shell-quote@1.10.0` (GHSA-pqg4-j6r4-53mv), via `launch-editor`. | Build-tool maintainers; update the transitive package and confirm untrusted strings cannot reach command construction. |
| `ATL-SCA-003` | High advisory; reachability unverified | MCP dependency tree includes `@modelcontextprotocol/sdk@1.28.0` (GHSA-6qxp-vccf-f47h) and npm reports `@lovable.dev/mcp-js@0.26.1` affected with no fix available. | MCP/dependency maintainers; confirm affected path versus Atlas's resource-server use and coordinate upstream remediation. |
| `ATL-SCA-004` | High/moderate/low advisories; triage open | npm audit reports the remaining 21 advisories across transitive and direct dependencies; package names/counts are in the JSON register. | Dependency maintainers; rank by runtime reachability and updateability; do not bulk-upgrade on this audit branch. |

### Selected evidence and safe reproduction

#### Guardian transition contract (#210)

At the audited baseline, `src/modules/guardian-transition/evaluate.ts` parsed
`request.now` and compared approval issue/expiry times without rejecting a
non-finite clock; `approvalRefusals` did not validate `approverId`; the
permission switch had no default refusal; and `classifyReplay` compared only
proposal ID, revision and target status. There was no runtime caller or durable
ledger (`src/modules/guardian-transition/types.ts:157-179,239-259` describes a
non-persistent contract).

Safe reproduction is local and pure: call the evaluator with
`now: "not-a-clock"` and otherwise-valid approval data; provide an approval
with a whitespace-only `approverId`; pass
`permission.decision: "unexpected" as never`; or compare a recorded request
with the same ID/revision/status but a changed kind, subject, scope, or
approval. At baseline these cases could be accepted or acknowledged without a
refusal. No service or production data is required.

The branch adds explicit refusal for invalid clocks, blank approver IDs and
unrecognized permission values. Replay classification now requires the same
nonblank request reference and canonical full request payload, ignoring only
the evaluation clock. The regression suite covers these cases. These changes
do **not** authenticate an approver ID, resolve its current standing, or create
durable evidence; do not treat this pure evaluator as an authorization boundary
until a trusted caller and storage path are separately reviewed.

#### Approval request decision path

`src/modules/permissions/lib/permissions.functions.ts:131-160` updates the row
and emits an approval event with only `requireSupabaseAuth` on the endpoint.
`supabase/migrations/20260704085729_c38b4c22-eccc-4587-bec5-4874a01fbd61.sql`
defines the table and owner/admin update policy at lines 87-109 but does not exclude
`requested_by = auth.uid()` or constrain old status to `pending`. The requester
can therefore self-decide if they hold owner/admin standing, and a decided row
can be changed again through the same path. This is an approval-integrity and
separation-of-duties gap; the audit found no execution path that consumes the
approval row as proof to execute the requested permission, so a privilege
escalation is not confirmed.

Safe reproduction belongs in a disposable local Supabase fixture: create a
pending request whose requester is an owner/admin, call the decision function
as that principal, then attempt a second decision. Do not perform this against
production. Open PR #69 proposes requester separation, current-role checking,
and an atomic `pending` predicate; it is still open and based on an older main
SHA (`1fb630d899854b10b4869d7d78b30aa41e791863`).

#### Triadic attribution

`src/modules/triadic-registry/persistence.server.ts:14-16,39-52` describes a
trusted server-only API, accepts `actorUserId` in its input, and forwards that
value to a service-role RPC. The SQL-side staff check (covered by the
module's migration tests) proves the claimed ID is staff, not that it matches
the authenticated caller. Repository search found tests but no application
callsite. This is therefore a latent attribution risk, not a demonstrated
unauthenticated route. Open PR #208 proposes deriving actor identity from a
verified bearer and is based on older main `9ba0c60dfd068a2a2f891b27a58fe1a5e58c17f6`.

Safe reproduction is a mocked unit test asserting a forged staff ID cannot
reach the RPC when a different principal is authenticated. No live RPC call is
needed.

#### Gateway scope and federation receipts

`src/modules/gateway/lib/capability.ts:14-29` matches active grants by verb and
subject kind only; `GatewayCapabilityRow.scope` is not an input to that
function (`src/modules/gateway/types.ts:52-62`). The admin grant function also
does not accept or insert a scope (`src/modules/gateway/lib/admin.functions.ts:83-115`).
By contrast, `src/contracts/product-federation/v0/atlas-provider.ts:57-65`
declares that governed knowledge reads outside a narrow declared scope are
refused. This mismatch is confirmed statically, but no end-to-end cross-tenant
or out-of-scope read was attempted; downstream route filters may constrain
individual resources. Safe reproduction is a pure `matchCapability` call with
a grant whose JSON scope does not match the requested object—the matcher has no
object-scope argument and returns on verb/kind alone.

Federation v0 is explicitly declarative, not a runtime authority layer
(`src/contracts/product-federation/v0/index.ts:1-15`). The Human Agency receipt
has `softwareId`, `generatedAt` and evidence references but no issuer,
signature, audience, or expiry fields (`src/contracts/product-federation/v0/human-agency-evidence.ts:48-54`);
validation only checks whether `generatedAt` parses (`:94-102`). This is not
currently an authentication bypass because the contract does not grant
authority. It is insufficient as a freshness/authenticity proof if a later
consumer uses it for an authorization decision.

The supplied Atlas PR references #18 and #19 do not identify Council federation
contracts in this repository: they are merged, documentation-only briefs for
customer identity reconciliation and interaction capture. No provider receipt
or scope/expiry contract from the referenced Council work could be identified.
Please supply the correct repository/PR URLs or artifact paths for that part of
the audit.

#### Dependency advisories

`npm audit` against the committed `package-lock.json` was run without printing
secret values. `npm explain proxy-addr shell-quote` traces the critical
production `proxy-addr@2.0.7` through the MCP SDK/Express dependency tree; the
critical `shell-quote@1.10.0` is development-only through
`launch-editor`. `@modelcontextprotocol/sdk@1.28.0` is affected by
GHSA-6qxp-vccf-f47h; the reported OAuth-client path was not shown to be used by
Atlas's configured OAuth resource issuer. npm also reports a high advisory for
the direct MCP package with no available fix. These findings are actionable
dependency exposure signals, not proof that a vulnerable function is reachable
in a production request. The safe next step is version/path triage and a
focused dependency-update PR, not an unreviewed `npm audit fix`.

## Pull request and federation scope

| Reference | State / baseline | Review result |
| --- | --- | --- |
| #210 | Merged to audited main | Reviewed the Guardian transition contract and focused tests. Four fail-closed defects are recorded above and fixed on this audit branch. |
| #18 | Merged | Actual title/brief: P0 Customer Identity Reconciliation; documentation is not a Council federation contract. |
| #19 | Merged | Actual title/brief: P1 Interaction Capture; documentation is not a Council federation contract. |
| #69 | Draft, open; base `1fb630d…` | Approval self-decision/replay hardening proposal; not merged and not verified on current main. |
| #156 | Draft, open; base `752d71a…` | Diamond redirect-containment proposal; relevant SSRF/redirect work, but stale-base proposal is not evidence of current-main remediation. |
| #208 | Draft, open; base `9ba0c60…` | Triadic attribution and migration-provenance hardening proposal; not merged. |
| #213 | Draft, open; base is audited `f723a2a…` | This report is delivered on the separate draft audit PR. |

The open-PR inventory was queried and the security-relevant PRs above were
reviewed at metadata/diff level where available. This phase did **not** review
every changed line in every open PR or every stale branch. Branch protection
and merge state should be checked again when follow-up work is scheduled.

## Validation performed

| Command / check | Result |
| --- | --- |
| `npm ci --ignore-scripts --no-audit --no-fund` | Passed; installed from the lockfile without lifecycle scripts. |
| `npm test -- src/modules/guardian-transition/__tests__/guardian-transition.test.ts` | Passed after the audit-branch fixes: 54 tests. |
| `npm run test:security:manifest` | Passed: 22 offline security-manifest tests. |
| `npm test -- src/contracts/product-federation src/contracts/atlas-snapshot-adapter src/modules/software/__tests__` | Passed: 300 tests. |
| `npm run typecheck` | Passed. |
| `npx eslint` on the three changed Guardian files | Passed after formatting. |
| `NODE_OPTIONS=--max-old-space-size=4096 npm run build` | Passed; emitted `inputValidator()` deprecation warnings in untouched routes. |
| `npm audit --json` | 24 advisories: 2 critical, 15 high, 6 moderate, 1 low. |
| `npm audit --omit=dev --json` | 19 advisories: 1 critical, 14 high, 3 moderate, 1 low. |

Not run: full Vitest suite, live security suite, browser DAST, deployment
header check, Supabase CLI/database policy tests, or live MCP/webhook tests.
The live tests were deliberately not run because this phase used no Supabase
credentials or service traffic. Passing local tests are regression evidence,
not a security certification.

## Coverage limits and bounded follow-up plan

1. **Critical/high dependencies (P1):** dependency maintainers should trace
   runtime reachability and prepare a separate focused remediation for the
   critical production `proxy-addr` advisory, development `shell-quote`, and
   high direct/transitive MCP/runtime packages. No update was applied here.
2. **Approval and actor authenticity (P1/P2):** rebase/review #69 and #208 on
   current main; test requester/approver separation, pending-only atomic
   transition, authenticated actor binding, and current role/tenant standing
   against a disposable database.
3. **Gateway/federation scopes and receipts (P2):** define whether JSON scope
   is descriptive or enforced; if enforced, pass validated resource and tenant
   scope through capability matching. Keep provider receipts declarative until
   issuer, audience, integrity and expiry checks are specified and tested.
4. **Runtime configuration (P2):** deployment owner to verify forwarded-host
   overwrite, OAuth resource origin, CORS/CSP/security headers, rate limits,
   storage policies, retention and recovery settings without production probes.
5. **Complete follow-on audit:** review every API/MCP tool, RLS policy and
   SECURITY DEFINER function, tenant/relationship join, storage rule, GitHub
   workflow/action, artifact provenance path, logging/Witness retention path,
   and current open PR head. Use isolated fixtures for SSRF, XSS/injection,
   replay/concurrency, and prompt/tool trust tests. No follow-up issue was
   created in this phase; owners should file bounded tickets before expanding
   scope.

No remediation was made to database policies, dependencies, workflows, runtime
configuration, deployment, credentials, or production data in this phase.
The only code remediation is pure Guardian evaluation logic plus local tests;
the branch can be rolled back by reverting its code/docs commits, with no schema
or live-state rollback required. Any future database, dependency, or deployment
change needs its own reviewed rollback and recovery plan.
