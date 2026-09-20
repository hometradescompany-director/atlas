# Third-party rendering boundary — 2026-09-20

This repository may use third-party rendering engines as **replaceable projection
adapters**. They do not become Atlas truth stores and they do not receive
authority over the Atlas event, evidence, identity or relationship layers.

## Approved in this slice

### 3d-force-graph

- package: `3d-force-graph`
- pinned family: `^1.80.0`
- upstream: https://github.com/vasturiano/3d-force-graph
- upstream license: MIT
- role here: browser-only 3D layout and interaction over an already-derived
  `RepositoryEventProjection`
- authority: none
- storage: none
- network access: none required by the Atlas adapter
- Atlas data mutation: none

The upstream MIT copyright and permission notice must remain available in
distributed dependency notices / package materials.

## Deliberately not vendored

### Cosmograph

The current Cosmograph React package is published under CC-BY-NC-4.0 and its
documentation says commercial use requires a business licence. Atlas does not
vendor, bundle or copy Cosmograph code in this slice.

Its public demonstrations are useful benchmarks for interaction and scale, not
a licence grant.

### Neo4j Bloom

Bloom is treated as an external commercial product. No Bloom source, assets,
styling or proprietary implementation are copied.

### NASA Eyes

NASA Eyes is treated as a reference application, not a code dependency.
Publicly available NASA data, imagery and 3D assets may be used only under
NASA's current media/data usage rules, with source attribution, no implied NASA
endorsement, and separate review of any third-party copyrighted material.

## Other permissive candidates

Sigma.js and deck.gl are currently published under MIT licences. They remain
candidate adapters for 2D graph scale and geospatial/data-layer projections
respectively. No dependency is added until Atlas has a concrete projection that
benefits from them.

## Architectural rule

A renderer may:

- receive a derived projection;
- perform layout;
- animate or filter that projection;
- report user selection back to the UI.

A renderer may not:

- become canonical storage;
- invent evidence, causality or standing;
- rewrite event timestamps;
- upgrade an unknown into an observed fact;
- copy private source payloads for convenience;
- mutate upstream registries.

The renderer is a window. The event spine remains the nervous system.
