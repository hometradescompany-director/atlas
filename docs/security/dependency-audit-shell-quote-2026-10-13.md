# Dependency audit: shell-quote advisory

This is a bounded remediation and inventory receipt for [#219](https://github.com/hometradescompany-director/atlas/issues/219), amending the audit in [#213](https://github.com/hometradescompany-director/atlas/issues/213) and tracking the hardening context in [#207](https://github.com/hometradescompany-director/atlas/issues/207). It records package-manager evidence; it does not grant authority or approve a merge.

## Remediation

`GHSA-pqg4-j6r4-53mv` affects `shell-quote >=1.8.4 <1.11.0`. In affected versions, `quote()` could allow a command to escape a comment when a later string token contained a line terminator (`LF`, `CR`, `U+2028`, or `U+2029`). The patched version is `1.11.0`.

The npm audit dependency path is dev-only:

```text
@lovable.dev/vite-tanstack-config@2.13.1 (devDependency)
└─ @tanstack/devtools-vite@0.8.3
   └─ @tanstack/devtools-bundler-core@0.1.1
      └─ launch-editor@2.14.1
         └─ shell-quote@1.10.0 (before fix)
```

`bun.lock` independently resolved `shell-quote@1.9.0` through `launch-editor@2.14.1`. The manifest now overrides this transitive dependency to exactly `1.11.0`; both lockfiles resolve `1.11.0` with integrity `sha512-JdxDPD0DBTyu08pq0kPC0xSNet/qsU07qT6IsX1AS8oO2ICNRY4ldNa8OAI6PuwAH8tG3lxEhbqmyp4Dw4036g==`.

The launcher's `guess.js` uses `shell-quote.parse()` for an explicitly configured editor string; the examined `launch-editor@2.14.1` source does not call `quote()`. On non-Windows it invokes `spawn(editor, args)`; its Windows `exec()` path escapes shell metacharacters before assembling the command. No direct `shell-quote` imports or command construction were found in Atlas source. The package is nevertheless pinned to the patched release to close the audited vulnerable dependency and protect future consumers.

Regression coverage in `src/modules/security/__tests__/shell-quote-advisory.test.ts` checks that `quote()` rejects each affected line terminator after a comment token and that safe arguments remain quotable.

## Remaining npm audit inventory

Snapshot captured with `npm audit --json` on 2026-10-13 against the pre-remediation `package-lock.json`. npm reported 24 vulnerable package records and 40 distinct GHSA URLs, including `shell-quote`; after the targeted fix this leaves 23 package records / 39 GHSA URLs, rather than the 20 advisories cited in the earlier issue snapshot. These counts are npm's current lockfile result, not a claim that all records are independent runtime exploits.

“Production graph” below means the locked node is not marked `dev` in npm's lockfile, so it can be installed in a production install. It does not establish that the vulnerable code is exercised by Atlas at runtime. A `fixAvailable` report means npm advertised a remediation; only the explicit Nitro entries below were reported as requiring a major-version upgrade.

| Package (locked version) | Severity | Install reachability | npm remediation status | Advisory source / affected range |
| --- | --- | --- | --- | --- |
| `@cloudflare/vite-plugin` (1.50.0) | High | Production graph | Available | Via `miniflare` and `wrangler`; `<=0.0.0-7ae5dd357 || 1.2.3–1.54.6` |
| `@lovable.dev/mcp-js` (0.26.1) | High | Production graph | None reported | Via `@modelcontextprotocol/sdk`; `<=3.0.5` |
| `@modelcontextprotocol/sdk` (1.28.0) | High | Production graph | None reported | [GHSA-6qxp-vccf-f47h](https://github.com/advisories/GHSA-6qxp-vccf-f47h); `1.12.0–1.30.1` |
| `@vitest/coverage-v8` (4.1.10) | Moderate | Dev-only | Available | Via `vitest`; `2.1.0-beta.1–4.1.10` |
| `@vitest/mocker` (4.1.10) | Moderate | Dev-only | Available | [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9); `2.1.0–4.1.10` |
| `brace-expansion` (1.1.18, 5.0.9) | High | Dev-only | Available | [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr), [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7), [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p); `<=1.1.20 || 4.0.0–5.0.11` |
| `env-runner` (0.1.16) | High | Production graph | Nitro `3.0.260903-beta` major upgrade | Via `miniflare`; `0.1.7–0.1.16` |
| `esbuild` (0.27.7) | Low | Production graph | Available | [GHSA-g7r4-m6w7-qqqr](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr); `0.27.3–0.28.0` |
| `fast-uri` (3.1.5) | High | Production graph | Available | [GHSA-5jgf-p345-68v8](https://github.com/advisories/GHSA-5jgf-p345-68v8), [GHSA-f65p-4m7j-42xc](https://github.com/advisories/GHSA-f65p-4m7j-42xc), [GHSA-fph4-wmhf-6fwf](https://github.com/advisories/GHSA-fph4-wmhf-6fwf), [GHSA-jqff-g426-hqxp](https://github.com/advisories/GHSA-jqff-g426-hqxp), [GHSA-qw65-cvwx-89v3](https://github.com/advisories/GHSA-qw65-cvwx-89v3), [GHSA-hrr3-gc8f-f4qj](https://github.com/advisories/GHSA-hrr3-gc8f-f4qj); `3.0.0–3.1.7` |
| `hono` (4.13.0) | Moderate | Production graph | Available | [GHSA-gqvv-2mrq-wpjv](https://github.com/advisories/GHSA-gqvv-2mrq-wpjv), [GHSA-g6gw-c38x-mqfc](https://github.com/advisories/GHSA-g6gw-c38x-mqfc), [GHSA-crvj-82cr-hjcx](https://github.com/advisories/GHSA-crvj-82cr-hjcx), [GHSA-hxh3-vqpv-xpqv](https://github.com/advisories/GHSA-hxh3-vqpv-xpqv); `<=4.13.6` |
| `ip-address` (10.4.0) | Moderate | Production graph | Available | [GHSA-rpw4-54j3-4h4q](https://github.com/advisories/GHSA-rpw4-54j3-4h4q), [GHSA-2vr4-cq9g-pvrc](https://github.com/advisories/GHSA-2vr4-cq9g-pvrc), [GHSA-j6r3-76f7-8jcv](https://github.com/advisories/GHSA-j6r3-76f7-8jcv), [GHSA-h3mg-xc3c-68pw](https://github.com/advisories/GHSA-h3mg-xc3c-68pw); `<=10.7.0` |
| `js-yaml` (4.3.1) | High | Production graph | Available | [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh); `4.0.0–4.3.1` |
| `miniflare` (4.20260730.0 / 5.20260730.0-alpha) | High | Production graph | Nitro `3.0.260903-beta` major upgrade | Via `sharp` and `undici`; `<=0.0.0-fec45ed61 || 4.20250508.3–5.20260926.0-alpha` |
| `nanoid` (3.3.17) | High | Production graph | Available | [GHSA-2v37-7h3g-55p8](https://github.com/advisories/GHSA-2v37-7h3g-55p8); `<3.3.18` |
| `nitro` (3.0.260603-beta) | High | Production graph; direct dependency | `3.0.260903-beta` major upgrade | Via `env-runner`; `3.0.1-alpha.0–3.0.260610-beta` |
| `proxy-addr` (2.0.7) | Critical | Production graph | Available | [GHSA-jqcg-44mw-7w3h](https://github.com/advisories/GHSA-jqcg-44mw-7w3h); `1.1.0–2.0.7` |
| `qs` (6.15.3) | Moderate | Production graph | Available | [GHSA-x5fp-wj9c-mxmx](https://github.com/advisories/GHSA-x5fp-wj9c-mxmx), [GHSA-4mjr-xmp4-gh2g](https://github.com/advisories/GHSA-4mjr-xmp4-gh2g); `2.2.5–6.15.3` |
| `seroval` (1.6.2) | High | Production graph | Available | [GHSA-jp82-f5mq-hwhp](https://github.com/advisories/GHSA-jp82-f5mq-hwhp); `<=1.6.2` |
| `sharp` (0.35.3) | High | Production graph | Nitro `3.0.260903-beta` major upgrade reported | [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c), [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w); `<=0.35.5-rc.1` |
| `source-map-js` (1.2.1) | High | Production graph | Available | [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q); `1.0.0–1.2.1` |
| `undici` (7.29.0) | High | Production graph | Nitro `3.0.260903-beta` major upgrade reported | [GHSA-3wwx-pv8p-q78v](https://github.com/advisories/GHSA-3wwx-pv8p-q78v), [GHSA-pmjh-fq2x-6v4x](https://github.com/advisories/GHSA-pmjh-fq2x-6v4x), [GHSA-r53p-7pc4-xj5r](https://github.com/advisories/GHSA-r53p-7pc4-xj5r), [GHSA-rfgv-xxqx-mfg5](https://github.com/advisories/GHSA-rfgv-xxqx-mfg5), [GHSA-3xpg-4rpp-hhhm](https://github.com/advisories/GHSA-3xpg-4rpp-hhhm), [GHSA-2jfj-6hjv-fm6j](https://github.com/advisories/GHSA-2jfj-6hjv-fm6j), [GHSA-2gqq-gqf2-x968](https://github.com/advisories/GHSA-2gqq-gqf2-x968), [GHSA-w293-vg96-wgc3](https://github.com/advisories/GHSA-w293-vg96-wgc3), [GHSA-8436-99hf-9mmv](https://github.com/advisories/GHSA-8436-99hf-9mmv), [GHSA-rx4f-c7p8-82vq](https://github.com/advisories/GHSA-rx4f-c7p8-82vq); `7.0.0–7.29.0` |
| `vitest` (4.1.10) | Moderate | Dev-only | Available | [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9); `2.1.0-beta.1–4.1.10` |
| `wrangler` (4.118.0) | High | Production graph | Available | Via `miniflare`; `<=0.0.0-7ae5dd357 || 4.16.0–4.130.0` |

### Follow-up boundary

Prioritize a separately scoped review of `proxy-addr` (remaining critical, npm reports a compatible fix), then the requested `source-map-js`, `undici`, `sharp`, `wrangler`, `nitro`, `js-yaml`, and `brace-expansion` paths. npm's current report says fixes are available for `source-map-js`, `wrangler`, `js-yaml`, and `brace-expansion`; it reports only the Nitro major upgrade for `undici`, `sharp`, `miniflare`, and `env-runner`. Confirm each actual dependency path and compatibility before changing it. Do not apply blanket upgrades or duplicate [#208](https://github.com/hometradescompany-director/atlas/issues/208). Each follow-up should retain scoped regression tests, typecheck/build/audit evidence, rollback boundaries, and a human merge decision.

## Sources and verification receipt

- GitHub advisory: [GHSA-pqg4-j6r4-53mv](https://github.com/advisories/GHSA-pqg4-j6r4-53mv).
- Source package metadata and fix: `shell-quote@1.11.0` from `https://registry.npmjs.org/shell-quote/-/shell-quote-1.11.0.tgz`; package integrity is recorded above and in both lockfiles.
- Runtime/devtool behavior inspected from the locked `launch-editor@2.14.1` package archive: `guess.js` calls `shell-quote.parse(specifiedEditor)`; `index.js` appends file arguments and calls `spawn(editor, args)` except on Windows, where it escapes shell metacharacters before `exec()`.
- Lockfile reachability: `package-lock.json` entries for `@lovable.dev/vite-tanstack-config`, TanStack devtools, `launch-editor`, and `shell-quote`; `bun.lock` entries for `launch-editor` and `shell-quote`.
- Remaining inventory is derived from `npm audit --json` and each reported node's `dev` flag in `package-lock.json`. It is a dated snapshot and must be refreshed before follow-up remediation.
