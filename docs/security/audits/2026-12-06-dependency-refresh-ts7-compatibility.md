# Atlas dependency refresh and TypeScript 7 compatibility

Observed 6 December 2026 (Brisbane). This is a bounded dependency candidate;
the existing whole-stack merge hold remains in force.

## Baselines and candidate

| Repository / snapshot | Commit |
| --- | --- |
| Atlas checkout before changes | `5db684a15fb0014e6fa42abcb463e8fcd03d4bb5` |
| Atlas canonical `main` baseline and PR #288 base | `5d2eeb9875269dae4d26d28ed509cdb82dbe4667` |
| Atlas source/dependency candidate verified locally | `81f4238200556fb3fd2db8bc09beea317980bc09` |
| Swarm-Home-Hub `main` | `24432dca6a002b4b2e7d42f72b6bc6dec0ded82a` |

Atlas main's `package.json` and npm lock resolved TypeScript `5.9.3`, Vitest
`4.1.10`, Vite `7.3.6`, React Start `1.168.35`, Start server core `1.169.18`,
MCP SDK `1.28.0`, `proxy-addr` `2.0.7`, and Zod `4.4.3`. Its Bun lock used a
different package graph. Swarm main declares TypeScript `^7.0.2`, Vitest
`^5.1.2`, and Playwright `1.65.1`; its Bun lock resolves those exact versions.
No Swarm files or workflows were changed.

## Changes and compatibility decisions

- Refreshed packages within their existing declared ranges in both lockfiles
  using native npm and Bun commands. The Bun graph was regenerated from the
  updated npm lock; its resolved TanStack Router/Core/Store versions match npm.
- Carried forward #241's verified Start/security fixes: React Start `1.168.60`,
  Start server core `1.169.39`, MCP SDK `1.32.2`, and `proxy-addr` `2.0.8`.
  The Router `1.170.41` and router-plugin `1.168.42` pins keep the tested
  TanStack graph coherent with that Start release. All existing overrides,
  including `shell-quote: 1.11.0`, remain.
- Kept TypeScript at `5.9.3`. The isolated TypeScript `7.0.2` compiler ran the
  root `tsconfig.json` check successfully after the route error-contract
  adaptation. However, `typescript-eslint@8.74.0` and
  `@typescript-eslint/parser@8.74.0` declare a TypeScript peer range of
  `>=4.8.4 <6.1.0`; there is no supported Atlas lint/type-analysis install
  with TypeScript 7. The compiler-only pass is not certification of a TS7
  toolchain. This is the separate TS7 compatibility hold.
- Adapted the six affected route error views to the verified Router
  `ErrorComponentProps` contract (`error: unknown`) using a safe fallback
  formatter. Its 11 focused tests preserve ordinary `Error` messages and
  handle unknown values, hostile getters, and proxies.
- Kept incompatible or major changes separate: Vitest 5 (and matching
  coverage tooling), Vite 8, `@lovable.dev/mcp-js` 3, `@hookform/resolvers` 7,
  `lucide-react` 1, `react-day-picker` 10, Recharts 3, and
  `vite-plugin-pwa` 2. React Start `1.170.1` was not selected because its peer
  requires Vite 8. The PWA audit's offered `vite-plugin-pwa@1.1.0` remediation
  is a downgrade and was not applied.

At the tested candidate, the key installed versions are TypeScript `5.9.3`,
typescript-eslint `8.74.0`, Vitest / coverage-v8 `4.1.12`, Vite `7.3.8`,
Prettier `3.9.6`, React Start `1.168.60`, Start server core `1.169.39`,
React Router `1.170.41`, router-plugin `1.168.42`, MCP JS `0.26.3`, MCP SDK
`1.32.2`, `proxy-addr` `2.0.8`, and Zod `4.6.7`. The remaining direct and
transitive resolutions are recorded in the two lockfiles and can be listed
with `npm ls --depth=0`.

Package metadata and advisory checks used the public npm registry:

```sh
npm view typescript@7.0.2 engines --json
npm view typescript-eslint@8.74.0 peerDependencies --json
npm view @typescript-eslint/parser@8.74.0 peerDependencies --json
npm view vitest@5.1.2 peerDependencies engines --json
npm view @tanstack/react-start@1.170.1 peerDependencies --json
npm audit --omit=dev --json
```

## Commands and verification

Native lock generation and clean frozen installs (lifecycle scripts were
skipped; application checks below were run separately):

```sh
npm exec --yes --package=npm@11.21.3 -- npm update --package-lock-only --ignore-scripts --no-audit --no-fund
npm exec --yes --package=npm@11.21.3 -- npm install --package-lock-only --ignore-scripts --no-audit --no-fund
# Move the previous bun.lock outside the checkout, then:
npm exec --yes --package=bun@1.4.5 -- bun install --lockfile-only --ignore-scripts --registry https://registry.npmjs.org
npm exec --yes --package=npm@11.21.3 -- npm ci --ignore-scripts --no-audit --no-fund
npm exec --yes --package=bun@1.4.5 -- bun install --cwd /tmp/atlas-bun-clean --frozen-lockfile --ignore-scripts --registry https://registry.npmjs.org
```

The clean npm install added 892 packages; the clean Bun frozen install added
875. `mcp-security-lockfiles.test.ts` checks the MCP/proxy/shell-quote pins,
public-registry lock provenance, the patched Start graph, six npm/Bun shared
TanStack resolutions, and the installed Start serialization export.

| Gate / command | Result |
| --- | --- |
| `bun run typecheck` (TypeScript 5.9.3) | Pass |
| Isolated `typescript@7.0.2` `tsc --noEmit` | Pass; peer range above blocks supported stack adoption |
| Focused lock/error regressions | 23 tests pass |
| `bun run test:federation` | 330 tests pass |
| `bun run test:security:manifest` | 22 tests pass |
| `bun run test:holons` | 34 tests pass |
| `bun run check:protected-migrations` | 2/2 protected migrations intact |
| `bun run build` | Pass; existing TanStack/PWA/Wrangler warnings remain |
| `bun run test:e2e` | 92 pass, 1 skipped, 13 files |
| `bun run test` | 3,922 pass, 74 failed, 40 skipped (4,036 total; 261 files) |
| `bun run lint` | 18,989 errors / 48 warnings; canonical-main baseline is 18,991 / 48 |

The two failing full-suite files are the live cloud performance test and
`portal-token-access.live.test.ts`; the sandbox returns DNS `ENOTFOUND` for the
configured Supabase host. These are not treated as passing security evidence.
Changed helper and new test files pass focused ESLint. The repository-wide
lint result is non-green on both canonical main and this candidate; no broad
formatting churn was applied.

Final `npm audit --omit=dev --json` exits 1 with 5 affected package records:
0 critical, 0 high, 4 moderate, and 1 low. The remaining records are `glob`,
`minimatch`, `vite-plugin-pwa`, `workbox-build`, and `esbuild`; the PWA-related
fix offered by audit requires a major/downgrade path. The baseline audit had
36 records (7 critical, 18 high, 9 moderate, 2 low). No clean audit is claimed.

The nine hosted workflow runs on PR #288 currently conclude
`action_required`; representative full-suite, security, and Holons runs have
zero jobs. They are not CI pass/fail results, and no gate was approved or
bypassed.

## Cross-repository coordination and remaining holds

A coordinated release with Swarm is not practical yet: Swarm is already on
TypeScript 7 / Vitest 5 / Playwright, while Atlas remains on TypeScript 5 /
Vitest 4 and Puppeteer, and Atlas's TypeScript ESLint peer range excludes TS7.
Revisit after compatible TS-ESLint support and a separately tested Vitest /
coverage major migration.

#220's proxy fix is represented in the combined graph; #221's configured-origin
and hostile Host / forwarded-host proof remains separate. #241's older locks
were not copied over. #284's workflow-only Node/action update remains separate
and untouched. The #240 whole-stack technical/authority hold remains: this
candidate makes no canonical architecture, authority, permission, production
migration, merge, or deployment change.
