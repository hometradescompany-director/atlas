# MCP dependency lockfile reconciliation: executed candidate

Observed 24 November 2026 (Australia/Brisbane), starting at PR #241 head
`efd9be215e651f964ef90de551870b86e258effd`. Canonical main observed at
`c23d2e550388c5ecfc4240eb87fbce421d84f453`.

## OAuth origin follow-up, 26 December 2026

The PR now also pins the MCP OAuth resource to a configured HTTPS origin,
disables forwarded-host trust, and tests metadata and authentication challenges
against hostile headers. This expands the dependency-only scope described in
the historical phases below; those phases and their green SHAs are not evidence
for this later work.

Deployments must supply `VITE_MCP_PUBLIC_ORIGIN` as their real canonical HTTPS
origin at Vite build time, without a path. No production value or deployment
has been verified here. Browser tests use an isolated example origin.

The [full suite and production build](https://github.com/hometradescompany-director/atlas/actions/runs/51916572137)
passed on merge head `263d087fa2122bf4745af267b333903404e6d38c`; this does
not certify later review fixes. The browser check was still in progress when
inspected. Fresh checks on any later head remain necessary.

Status: **draft; stack merge hold remains**. Frozen-install success does not
complete the OAuth origin, integrated application or dependency-audit gates.

## Latest compiler compatibility: unknown route errors

The coherent graph repaired the server/build mismatch. Hosted certification then
identified six route error views that assumed the Router always supplied an
`Error`; the patched Router correctly declares thrown values as `unknown`.

The root, Diamond and Software error-component signatures now use the Router's
actual `ErrorComponentProps`. Their views, document intake and the quote portal
use one small formatter in the existing `error-page` module. Genuine Error
messages are preserved; unknown values and failing getters/proxies produce a
generic retry message instead of failing the fallback itself. No route authority,
handler, normal data view, permission or transport behavior is changed here.

Eleven formatter cases were observed failing before implementation and now pass.
Together with the thirteen dependency/parity/runtime cases, **24 focused tests
pass**, with focused strict TypeScript checks. The dependency files remain the
same coherent graph already verified by clean installs and 137 exact-main
diagnostics cases. Fresh complete hosted CI must verify this compatibility patch.

## Latest verification: shared TanStack graph

Hosted CI at `d96146e88b9c6f0fc6f7c7ce832d601924a98975` exposed a Bun-specific
split after the incremental Start update: old root Router/Core/Store versions
remained beside newer nested copies. Full typecheck lost the route `server`
augmentation, the production build lacked `makeSerovalPlugin` at the root, and
the browser server failed. This failed result is retained, not called green.

The Bun lock is now migrated again from the verified npm lock after the Start
patch. The npm manifest and lock remain byte-identical to the verified npm
install/audit. There are no hand-edited resolutions or private cache references.

- **13/13 focused cases pass**, covering every npm security resolution, public
  retrieval, the Start patch, six shared TanStack singleton versions across both
  managers, and the actual installed serializer export used by the server build.
- The split-lock counterexample fails exactly the four Router/Core/Store parity
  cases. The old installed root also fails the serializer-export regression.
- A fresh clean Bun frozen install succeeds with lifecycle scripts disabled:
  **833 packages**. The verified npm frozen install remains **842 packages**.
- **137 exact-main diagnostics tests pass again** with the coherent graph and
  actual root **Zod 4.6.7**. Focused strict TypeScript checks pass.
- Production audit remains **21 affected package records: 0 critical, 11 high,
  8 moderate, 2 low**, from the unchanged npm lock. Fresh full hosted CI must
  certify this repaired head before this gate can be completed.

The earlier phases below document the initial candidates and their own results;
their counts and green SHAs are historical, not substituted for the latest head.

## Final follow-up: upstream critical server-function patch

The first lockfile candidate, commit
`f88c90aa75738dc65f8172b8218cc5624db042b3`, passed all ten hosted check contexts,
including full-suite certification and the production build. That result belongs
to that exact commit, before the further security patch below.

The production audit's five critical package records traced to one upstream
advisory, [GHSA-qx66-fv34-fjm8](https://github.com/advisories/GHSA-qx66-fv34-fjm8).
The verified patch release is `@tanstack/react-start@1.168.60`, with
`@tanstack/start-server-core@1.169.39`. This candidate now pins the direct Start
dependency to that patch release and regenerates both locks. Existing overrides
and the MCP/proxy pins remain intact. The original two-version npm delta
described below is the first phase; the final delta also contains this targeted
TanStack family update.

Final local verification, after the patch:

- **6/6 focused regressions pass**, including a new guard for both patched
  server-function package versions. The guard was observed failing first.
- The **137 current-main skill-diagnostics tests pass** against the final
  installed dependency graph. All 11 tested module source-file blobs were
  checked against canonical main `c23d2e550388c5ecfc4240eb87fbce421d84f453`
  before that compatibility run; the temporary toolchain link was restored.
  This specifically checks the continuity/receipt validators against the new
  graph, including its Zod resolution. It is not a complete main integration run.
- Clean npm and Bun frozen installs pass with lifecycle scripts disabled,
  installing **842** and **845** packages respectively. Both installed trees
  expose the patched Start and server-core versions.
- The production audit still exits **1**, now with **21 affected package records:
  0 critical, 11 high, 8 moderate and 2 low**. No clean audit or live exploitability
  result is claimed.
- A compatible audit-fix dry run proposed zero package changes. No forced
  upgrades, major-version remediation or plugin downgrade was applied.
- Fresh complete hosted CI is required for this further patch; the first
  candidate's ten green contexts are not reused as certification of a new SHA.

The final npm delta changes 23 existing package-path versions, including the
targeted TanStack family, compatible peer resolutions such as Router and Zod,
and their serializer dependencies. No direct framework major upgrade or forced
audit remediation was used. Full application CI must assess this complete delta.

The following sections retain the first-phase commands and results for provenance.

## Manifest and lockfile ownership

The branch manifest is identical to current main except for the two requested
overrides: `proxy-addr: 2.0.8` and `@modelcontextprotocol/sdk: 1.32.1`. All nine
existing overrides, including `shell-quote: 1.11.0`, are retained.

Both lockfiles were regenerated by package managers. The npm lock's only
changed package versions are `proxy-addr` 2.0.7 -> 2.0.8 and MCP SDK 1.28.0 ->
1.32.1. npm also removes two obsolete lock paths; this is not a blanket update.

The old Bun lock and npm lock already represented different dependency graphs.
An incremental Bun refresh retained 967 private Lovable cache references. That
candidate was discarded locally. The final Bun lock was generated by Bun's
native migration from the regenerated public-registry npm lock, retaining npm's
recorded graph. This is a larger Bun version/placement diff than the two npm
version changes and must receive full application CI. It is not described as a
two-package-only change to Bun. No tarball URLs or resolution records were
hand-edited, and no private registry credentials were used.

The repository certification workflow uses `bun-version: latest`; it does not
pin a Bun release. This execution records Bun **1.4.5**, Node **24.22.3**, Vitest
**4.1.10** and TypeScript **5.9.3**. It does not silently introduce a runtime pin.

## Executed verification

```sh
npm install --package-lock-only --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org --fetch-retries=1 --fetch-timeout=20000
# Preserve the incremental private-cache Bun lock outside the checkout, then:
bun install --lockfile-only --ignore-scripts --registry https://registry.npmjs.org
bun install --frozen-lockfile --ignore-scripts --registry https://registry.npmjs.org
# In a separate clean directory containing package.json and package-lock.json:
npm ci --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org --fetch-retries=1 --fetch-timeout=20000
vitest run src/modules/security/__tests__ --reporter=dot
npm audit --omit=dev --json --registry=https://registry.npmjs.org
```

| Verification | Result |
| --- | --- |
| npm lock generation | Exit 0 |
| Bun native npm-lock migration | Exit 0 |
| Clean Bun frozen install | Exit 0; 834 packages installed |
| Clean npm frozen install | Exit 0; 843 packages installed; lockfile bytes unchanged |
| Installed versions, independently under Bun and npm | proxy-addr **2.0.8**, MCP SDK **1.32.1**, shell-quote **1.11.0** |
| Focused lockfile tests | **5/5 pass**, including every npm resolution and private-cache independence |
| Regression sensitivity | Before Bun migration, the cache-independence test fails; after migration it passes |
| Production audit | **Exit 1:** 28 affected package records: 5 critical, 13 high, 8 moderate, 2 low |

The original #220 regression test is retained here from source blob
`5c66a462e23c20bbe257b160db42a113bca29c1c`. #220 must not later overwrite the
combined overrides/locks. #221's OAuth code is a separate required change; it
has not been incorporated or certified by this dependency patch.

The five lockfile cases and focused TypeScript check used a targeted source
snapshot with the complete installed dependency graph. The full Atlas source
suite and production build were not run locally for this candidate.

Both frozen installs disabled lifecycle scripts explicitly. Their success
proves locked dependency retrieval, not postinstall behavior or a production
application build. Package-manager deprecation warnings were emitted; there is
no claim of a warning-free or vulnerability-free install. npm's audit counts
include dependency chains and are not 28 independently proven runtime exploits.

## Remaining gates

- [x] Retain canonical manifest overrides and add both security pins.
- [x] Generate both lockfiles with package managers.
- [x] Remove private-cache retrieval dependency without exposing credentials.
- [x] Verify both clean frozen installs and installed security-package versions.
- [x] Carry #220's guard and execute combined lockfile regressions.
- [x] Record the production audit without suppressing its nonzero result.
- [ ] Review Bun/npm graph convergence and certify the combined application against current main.
- [ ] Complete configured-origin / hostile Host and forwarded-host tests from #221.
- [ ] Triage and repair remaining critical/high audit findings through bounded security work.
- [ ] Obtain fresh complete CI, technical review and whole-stack readiness before merging.

No PR was merged, no production environment was changed, and no paid agent or
cloud job was launched to perform this local verification.


## Synchronization with canonical main

The compatibility candidate `fb3aab8c21814260b093941e02152d857706db77` passed all ten hosted check contexts,
including complete typecheck, tests, build and browser verification. Its branch
is then synchronized with canonical main `c23d2e550388c5ecfc4240eb87fbce421d84f453`, retaining both commit
parents and all current-main work. All seven pre-change source blobs touched by
the UI compatibility patch were checked identical between the older base and
current main before applying the owned patch. The manifest and lockfile base
also retain the already-verified canonical overrides and dependency requirements.

The synchronized tree contains the owned dependency/UI changes alongside the
latest Atlas source, including #252. Fresh complete certification is required
for that synchronized SHA; the prior green result is not reused as its result.
Main itself remains untouched, and no PR merge or deployment is performed.
