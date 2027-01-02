# Offline V1 residence exercise

Implements the synthetic scenario from Atlas #245 and the packet in #251.
For #111 workstream C this tests one handoff in memory. Neither repo needs
a server, network connection, credentials or a running agent for the exercise.

## Reproduce from the Atlas root

With Node 24, run the standalone fixture and its tests.

```sh
node scripts/v1-offline/demo.ts
node --test scripts/v1-offline/lifecycle.test.ts
```

For the additional integration checks use a trusted local Swarm Home Hub
checkout at 347cac93085fa97d6b442fa362c07c3e324b6e06, TypeScript 5.9.3
and Node types already installed. Set SWARM_SRC to its absolute src directory.
The following POSIX commands build only the modules under test into a fresh
temporary directory. SWARM_DIST must contain trusted code.

```sh
set -eu
: "${SWARM_SRC:?Set SWARM_SRC to Swarm-Home-Hub/src}"
export SWARM_DIST="$(mktemp -d)"
printf '%s\n' '{"type":"module"}' > "$SWARM_DIST/package.json"
node_modules/.bin/tsc --target es2022 --module esnext --moduleResolution bundler \
  --skipLibCheck --rootDir "$SWARM_SRC" --outDir "$SWARM_DIST" \
  "$SWARM_SRC/events/journal.ts" "$SWARM_SRC/projection/residence.ts" \
  "$SWARM_SRC/query/residence-recovery.ts"
node_modules/.bin/tsc --noEmit --strict --module nodenext --target es2022 \
  --allowImportingTsExtensions --types node --skipLibCheck scripts/v1-offline/*.ts
node --test scripts/v1-offline/*.test.ts
```

## Ownership and limits

- Atlas base 6e10a83edb9a9171cb6568e6e686d2bf14190fe8. See #81 and
  src/contracts/atlas-authority/v1/index.ts lines 7–78 for the opaque subject,
  request parser and decision type. The real caller gate and enabled-entity
  lookup in src/routes/api/public/v1/authority.ts lines 28–70 are outside
  this simulation. The fixed decision cannot be used as a credential.
- Following #149, a single opaque reference links the subject to the
  synthetic habitat. Alice and A1 are role labels. No identity registry,
  Guardian override, live receiver, Witness signing or Hub Tech write path.
- Swarm owns residence events (src/events/event.ts lines 4–32), journal
  concurrency and capacity (src/events/journal.ts lines 26–100), and state
  transitions (src/policy/transitions.ts lines 3–16). Atlas causation begins
  before the request. The first Swarm predecessor is null by design.
- The demo digest covers eight canonical JSON rows. It detects fixture drift
  but does not authenticate evidence. Replay accepts exact retries and rejects
  contradictions. The optional handoff checks the saved prefix after each
  write before reporting success. A lost response requires a fresh read.
  Fresh Node processes recover exported JSON at each boundary via Swarm’s
  src/query/residence-recovery.ts. This does not prove durable disk writes.

## Local evidence

Node 24.24.0, focused strict type check passed. 18 standalone checks and
13 Swarm integration checks passed, including interruption after each of
five writes, false acknowledgement, concurrent writers and capacity recovery.
Two demo runs matched byte for byte. SHA-256 of stdout including final newline:

`98e6e857cb23d6f62476d5c9560540d8e8e69e56b6bf079f802c114c1c04ec9e`

Run these checks explicitly. The project's src Vitest glob excludes this
directory. Full application CI and durable receiver verification remain open.
