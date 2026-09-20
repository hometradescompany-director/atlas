# Public topology projection-delta reconciliation — 2026-09-20

## Event

The Atlas public homepage moved from a static explanatory boundary diagram to an
interactive projection over the existing Atlas Home model.

This change is a representation change, not a new authority surface.

## Ownership boundary

### Public topology owns

- deterministic visual geometry;
- interaction state such as camera rotation, zoom, filtering and selection;
- ephemeral comparison of the previous and current rendered projection;
- presentation of already-declared standing, source, typed absence, reachable
  surface and signals.

### Public topology knows

- `AtlasHomeModel` from `buildAtlasHome()`;
- deterministic containment geometry from `layoutAtlasSpace()`;
- runtime observations already projected into Atlas Home;
- stable object and edge identities exposed by those existing layers.

### Public topology emits

Nothing onto the Atlas event spine.

A visual projection delta is not promoted into an Atlas event merely because
the browser observed a difference.

### Public topology relationships

No persistent relationships are introduced.

The renderer references existing Atlas object IDs and containment-edge IDs.
The projection delta witness references those same identities only for the mounted
session.

## Projection delta witness

`src/atlas/home/public-transitions.ts` compares two already-derived public
projections.

It may describe:

- node appeared;
- node disappeared;
- standing changed;
- signal changed;
- reachable surface changed;
- typed absence changed;
- containment edge appeared;
- containment edge disappeared;
- edge strain changed.

These are **projection facts between two observations**. They are not
causal claims and are not durable event records.

The witness deliberately does not assign:

- event IDs;
- event/source timestamps;
- actors or emitters;
- causality;
- repository-event semantics;
- persistence;
- authority.

Those remain responsibilities of the established Atlas event and evidence
layers.

## Relationship to repository-event work

A concurrent repository-event contract may later provide durable source events
that update or reconcile Atlas observations.

That work must extend the established event/gateway substrate rather than make
the public topology a source of truth.

The intended path is:

```text
source repository event
  -> established Atlas event / observation boundary
  -> Atlas Home projection
  -> public topology projection
  -> ephemeral projection delta witness
```

Never reverse this arrow. A rendered change must not become proof that a source
event occurred.

## Relationship to Cosmos

Atlas already contains a deeper spatial projection under
`src/modules/cosmos`.

Cosmos provides a different lens over established declarations:

```text
Atlas
  -> Domain
  -> Console
  -> Module
  -> Registry
```

It also projects cross-domain subscriptions as constellations, recurring paths
as orbits, and external telemetry as health overlays.

The public topology currently projects Atlas Home's coarser:

```text
Atlas
  -> Hub
  -> Domain
  -> Building
```

These are two projections over shared underlying declarations, not two
canonical realities.

Future public-map depth must reuse/generalise Cosmos projection capabilities
where the semantics match instead of independently rebuilding domains,
modules, registries, or event-traffic relationships in the public renderer.

## Verification standing

Focused unit tests for the public projection and projection delta witness are
committed.

At the time of this record, GitHub Actions jobs were terminating before runner
allocation and reported zero executed steps. Therefore automated execution is
typed **unknown / not executed**, not pass and not code failure.

The repository diff and TypeScript shapes were reviewed through GitHub, but
runner-backed certification remains outstanding.


## Neighboring open contracts observed during reconciliation

This branch was pressure-tested against three concurrent/open Atlas lines:

- **PR #90 — WitnessedTransition/v1**: durable evidence-bearing transition
  envelopes over existing source truth. A public projection delta is strictly
  weaker and must never be promoted into this contract without source evidence.
- **PR #93 — Repository Event Projection v1**: GitHub delivery normalization
  into the existing Steward event spine plus a read-only repository/event
  topology projection. The public renderer may consume a reconciled projection
  later, but it does not parse provider deliveries itself.
- **PR #56 — Cosmos scene-window**: source-neutral bounded scene packets,
  viewport culling and render budgets. Public topology must reuse/reconcile
  this rendering seam after the relevant branches land rather than invent an
  independent large-universe transport contract.

These PR relationships are observations of repository state on 2026-09-20.
They are not declarations that the branches have merged or shipped.
