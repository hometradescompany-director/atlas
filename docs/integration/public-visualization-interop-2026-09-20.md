# Public Visualization Interop v1 — integration receipt

**Date:** 2026-09-20  
**Scope:** Atlas projections ↔ NASA/JPL Horizons, Cosmograph-compatible graph shape, Neo4j-compatible graph shape  
**Standing:** additive projection/observation seam; no new registry and no foreign authority

## Pre-write ownership gate

| Question | Answer |
| --- | --- |
| **What does it own?** | Only format conversion and one bounded public-data read adapter. Atlas remains owner of its identities/events/relationships/evidence. NASA/JPL remains owner/source of Horizons data. Cosmograph and Neo4j remain external render/database ecosystems. |
| **What does it know?** | Atlas node/edge projections, plus Horizons request parameters and returned vector samples. |
| **What events does it emit?** | None in this slice. Consumers may later record observations through the existing Atlas event spine. |
| **What relationships does it maintain?** | None canonically. All graph rows are derivative projections of relationships already known by Atlas. |

## NASA/JPL Horizons

`src/modules/cosmos/nasa-horizons.ts` speaks only to the documented official public API endpoint.

The adapter:

- builds the documented GET request shape;
- requests vector ephemerides;
- checks HTTP and provider-level errors;
- retains the provider API version when supplied;
- parses only the `$$SOE` / `$$EOE` vector block;
- grants no write authority and carries no credential.

The live fetch function accepts an injected `fetch`, so tests remain deterministic and runtime policy keeps control of network access.

## Cosmograph

Atlas now exposes a `toCosmographProjection()` seam that produces the documented point/link shape without bundling Cosmograph.

This is intentional. Current Cosmograph licensing permits free non-commercial use but requires a separate business license for commercial use. Endless Technologies is therefore not taking a dependency or copying the renderer in this PR.

If/when a commercial license is obtained, the existing adapter can feed the renderer directly without changing Atlas truth/storage semantics.

## Neo4j / Bloom

Atlas now exposes `toNeo4jProjection()`: driver-neutral node and relationship rows.

No Neo4j credentials, connection string, database dependency, or Bloom UI code are added. A future transport can use Neo4j's official JavaScript driver to send these rows to an authorised instance.

Bloom is treated as an external exploration product, not copied into Atlas.

## Why this is leverage rather than cloning

The provider-specific systems become interchangeable projection/observation substrates:

`Atlas truth -> bounded projection -> renderer/database`

and

`public provider data -> bounded observation -> Atlas projection`

Deleting any one external renderer must not delete Atlas meaning, provenance, event history, or relationship semantics.

## Withheld

- No Cosmograph dependency until commercial-use terms are explicitly satisfied.
- No Neo4j database connection until a target instance and credential boundary are authorised.
- No Bloom embedding.
- No NASA imagery/media copying.
- No homepage changes, so the concurrent visual branch remains conflict-resistant.
