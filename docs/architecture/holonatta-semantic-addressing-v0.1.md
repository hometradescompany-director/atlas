# Holonatta Semantic Addressing v0.1

Status: bounded executable proof inside the existing Relationship Engine.

## Why this exists

Unicode identifies symbols. DNS identifies locations/names. Holonatta explores a
different coordination problem:

> How can two systems point at the same meaning without requiring the same local
> words, schema field names, natural language, or rendering?

This proof does **not** create a language registry, dictionary database, new
ontology store, or truth engine. It extends the existing Atlas relationship /
meaning substrate with pure projections for semantic identity, temporal
bindings, ambiguity, historical replay, and cross-system coordinates.

## Governing architecture

### What it owns

Nothing persistent.

It owns only deterministic projection/validation functions over caller-supplied
semantic bindings and identities.

### What it knows

- stable semantic identity references;
- human or machine surface forms;
- effective-time and observation-time bindings;
- provenance references;
- local schema/field references;
- typed semantic relationship identities.

### What events it emits

None.

### What relationships it maintains

None persistently. It projects relationships supplied by callers.

Canonical relationship storage remains the existing Relationship Engine and
`entity_relationships`.

## Core distinctions

### Symbol is not meaning

A string, glyph, translation, field name, or spoken token is a surface
projection. It may point at a semantic identity but does not become that
identity.

### Name is not identity

Names may alias, change, fork, supersede, or disappear while a semantic identity
continues.

### Ambiguity is topology

If one surface form maps to more than one active semantic identity, the result
is `ambiguous`. No model or heuristic is allowed to silently invent a winner.

### Effective time is not observation time

A meaning may be effective during one period but only become known/observed by a
particular system later. `knowledgeCutoff` permits historical reconstruction
without leaking later knowledge backward.

### Committed binding beats present reinterpretation on replay

If a past event stores an exact `bindingRef`, replay resolves that exact binding.
Current names, dictionaries, models and later aliases do not reinterpret the
historic event.

This follows the same replay discipline now visible in external deterministic
runtime work: committed facts govern exact replay; current-world conditions do
not rewrite the past.

### Semantic identity is not epistemic truth

Holonatta may faithfully encode:

`A -> causes -> B`

while Atlas still carries the claim at `hypothesis` standing.

The existing semantic ladder remains governing:

`association -> interpretation -> hypothesis -> evidence -> causality`

Encoding meaning does not promote standing.

## Semantic coordinates

`semanticCoordinate(...)` produces a deterministic canonical coordinate from:

- semantic identity refs; and
- typed semantic relation refs.

It intentionally ignores surface language and local field names.

Two systems can therefore compare whether they describe the same semantic shape
without copying each other's schema.

This v0.1 coordinate is **not** a cryptographic hash, global ID allocator, truth
proof, or collision-resistant public standard. It is a deterministic proof
surface only.

## API/schema binding

`projectSemanticFieldBinding(...)` allows a local field such as:

`crm.customer_id`

to state that it projects:

`holonatta:concept:customer`

without granting authority or making the local field globally canonical.

This is the beginning of meaning-addressable interoperability:

`local schema -> semantic identity -> local schema`

rather than a bespoke adapter for every pair of applications.

## Provenance / supersession

Earlier C10 Semantic Compression / Word-as-Registry incubation explicitly
forbade runtime implementation while the candidate was unratified.

On 2026-09-26 Jarrod explicitly authorized implementation of the newly refined
Holonatta semantic-addressing idea. This proof **does not ratify C10 as a Word
Registry**. It supersedes only the implementation ceiling for this bounded pure
projection experiment.

The broader Word Registry, ingestion agents, dictionary tables, trust scoring,
and autonomous semantic evolution remain deferred.

## Falsification

Reject this proof if it:

1. creates a second meaning graph beside the Relationship Engine;
2. creates a table, registry, or persistent identity allocator;
3. lets aliases/names overwrite stable semantic identity;
4. silently resolves ambiguity;
5. uses current language state to rewrite an exact historical binding;
6. lets semantic representation establish epistemic truth;
7. turns local API/schema names into authority;
8. claims cross-language equivalence without shared semantic identities and
   relation identities.

## Source-near trigger

The 2026-09-25 Division SH replay changes reinforced a useful systems rule:
exact replay should recover committed semantic facts before consulting mutable
present-world conditions.

Holonatta adopts that rule narrowly for semantic binding replay.
