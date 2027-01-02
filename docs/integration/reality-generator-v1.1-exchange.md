# Reality Generator V1.1 — Exchange reference (#254)

**Standing:** draft, synthetic local middleware reference; not a deployed product.

## Architecture gate

Atlas remains federation host, not World Weaver's runtime. The existing
World Weaver product owns its worlds; Atlas owns identity, events, relationships,
evidence and stewardship. This reference extends the evidence/interop seam as
an executable example, not a new registry, route, table or spine event type.

- Owns: only an ephemeral synthetic demonstration session and explicitly saved
  local transcript. It does not own production worlds or Atlas records.
- Knows: caller-supplied synthetic lineage, instance and uint32 seed;
  fictional market rules. No production registry reads or external APIs.
- Emits: local ordered command receipts with logical turn, preceding digest and
  resulting digest. Not Atlas events, authenticated evidence or authority.
- Relationships: an opaque shared lineage and distinct instance identifiers.
  No production foreign keys, copied product data or authority delegation.

Source of truth is genesis plus validated ordered commands. Snapshots and
renderers are projections. Same genesis and ordered inputs reproduce the same
state and digest. Twins share lineage and seed, but distinct instance IDs bind
their own receipts; copying another instance's history fails. A caller must
allocate unique instance IDs; this example does not offer global identity
allocation. Matching actions can produce equal economic snapshots without
equal identities. Divergent actions never mutate the twin.

## Run locally (Bun)

```sh
bun scripts/reality-generator/terminal.ts --demo
bun scripts/reality-generator/terminal.ts family alpha 73
bun scripts/reality-generator/terminal.ts family beta 73
bun run test -- src/contracts/reality-generator/__tests__/exchange-reference.test.ts
```

Commands: acquire energy 2; travel forge; exchange energy 1; incubate;
status; replay; save ./alpha.json; load ./alpha.json; quit. Save creates a new
file, refuses overwrite. Load validates against the explicit expected genesis,
and never replaces active history with a different or shorter history.
Four fictional goods, three markets, 40 cargo units, 256 accepted turns,
integer credits; nothing has real monetary value. Each accepted command
advances logical time; errors do not. No clock, randomness, external network,
database, production permission or proprietary Spine dependency.

The standard SHA-256 digests are reproducibility checks, not signatures,
authentication, authoritative receipts, or a defence against a party able to
rewrite and rehash an entire transcript. A shorter valid prefix can be loaded
into an empty session; an external trusted checkpoint would be required to
prove completeness. Rules/schema changes require a distinct version.

## Scope and next admission

Firm up this reference via reproducible focused checks; then consider a
separately reviewed World Weaver integration against the existing federation
contract and independently verified product lifecycle. Do not advance #254's
production checkpoint based on this example. Bastion and Trajectory remain
future original projections; no game assets, code, characters, or levels from
existing titles are used. No browser deployment or live Atlas integration is
authorised by this draft.
