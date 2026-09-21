# Dependency Maintenance Protocol

Status: **P0 repository integrity**

Atlas treats dependency changes as attributable state transitions, not as
background edits to `package.json`.

This protocol is reverse-harvested from the Swarm Home Hub repair on
2026-09-21. Swarm exposed a structural failure: an npm-configured Dependabot PR
changed `package.json` and `package-lock.json` while the governing install
contract was a frozen Bun lockfile. The update was therefore incapable of
passing the repository's own CI. The repair aligned the update bot with the
actual package-manager authority before weakening any integrity gate.

## Architect gate

**Owns:** repository dependency-update policy and package-manager authority.

**Knows:** `package.json`, the canonical lockfile, CI proof state, automated
update provenance, and supersession relationships.

**Emits:** no Atlas domain event in this slice. Git commits, pull requests,
workflow runs, review decisions, merges, and closures are the operational event
trail.

**Relationships:** dependency observation -> update proposal -> lockfile
transition -> verification evidence -> merge or supersession.

No new registry is required.

## Governing invariants

1. Bun is the present package-manager authority.
2. `bun.lock` is the single current lockfile.
3. Current CI installs dependencies with `bun install --frozen-lockfile`.
4. Dependabot uses the `bun` ecosystem for JavaScript dependency updates.
5. Dependency proposals must pass package-manager authority checks, frozen
   install, the full test suite, and the production build before merge.
6. Runner/account failures remain distinct from code/test failures. A job that
   executes zero steps is not evidence that the tests failed.
7. Invalid or superseded update PRs are closed with an explicit relationship to
   their replacement. Closure does not erase Git/GitHub history.
8. Historical verification may replay the package-manager state captured at a
   pinned historical commit. Historical evidence is not rewritten to resemble
   current policy.

## Operational path

```
dependency observation
        ↓
Dependabot proposal
        ↓
package.json + bun.lock transition
        ↓
package-manager contract
        ↓
frozen install
        ↓
full tests
        ↓
production build
        ↓
review
        ↓
merge OR explicit supersession
```

A missing proof is a gap, not a green state.

## Dependency grouping

Minor and patch changes may be grouped where compatibility is naturally shared:

- development tooling;
- TanStack packages;
- AI SDK packages.

Major-version updates remain individually visible unless a later reviewed
policy explicitly groups them.

GitHub Actions updates remain a separate ecosystem.

## Historical exception

`.github/workflows/campaign1-retained-baseline.yml` intentionally replays a
pinned historical Atlas commit. It may use the package-manager state contained
inside that old commit. It is evidence replay, not current package-manager
authority.

## Red-to-green repair protocol

When a dependency-related PR is red:

1. establish whether a runner actually started;
2. if zero steps executed, classify the result as infrastructure/account state;
3. if steps executed, identify the first failing transition;
4. repair the update mechanism before weakening lockfile/test invariants;
5. rerun proof;
6. merge only after governing checks are green;
7. close superseded proposals with a provenance note.

This sequence is engineering evidence, not dashboard housekeeping.
