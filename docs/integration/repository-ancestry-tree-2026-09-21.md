# Repository ancestry tree — 2026-09-21

## Event

Jarrod identified a structural mismatch between how the software estate feels in
practice and how repository/product lineage is presently exposed: the software
has grown through descendants, extractions, side branches and independent roots,
but much of the current Software Hub is still read as a flat constellation.

The tree metaphor is useful, but it must not collapse distinct relationships.

## Architectural decision

Add a **read-only repository ancestry lens** over existing Software Hub,
federation, campaign and repository evidence.

Do not use long-lived Git branches as the durable family tree.

A Git branch is a mutable pointer used to develop a change. It can be deleted,
rebased or merged. Product ancestry must survive all of those operations.

Therefore:

- Git branches remain development mechanics;
- repository/product ancestry is stored as typed relationships with evidence;
- the ancestry projection is a view, not a new registry;
- existing Product Federation and repository observations remain truth owners.

## Four-question gate

### What does it own?

Nothing authoritative. Only a derived tree projection.

### What does it know?

Existing software identities, repository observations, campaign grouping and
source-near lineage evidence.

### What events does it emit?

None.

### What relationships does it maintain?

References only: parent -> child with a typed relationship and standing.

## Why one tree needs several edge types

A single `parent` field would lie.

### Atlas -> Diamond Security Suite

`source_extracted_from` / observed.

Diamond's README directly records an import of the bounded Diamond modules from
Atlas commit `5a1c032e815b9a461cea79d0148fc37d863e2ad0`.

This is genuine source ancestry.

### Atlas -> CropZero

`developed_inside` / observed.

Atlas's CropZero README says CropZero was developed inside Atlas while remaining
platform-neutral and "not of it". A standalone CropZero repository now exists.
The exact extraction/source commit has not been established by the evidence
inspected here, so the lens does not invent one.

The Core Constellation now includes the directly observed CropZero repository as
`repository_only`, preserving the existing federation-declaration gap rather
than hiding it.

### Atlas -> Trade Hubs / Property Hubs / HomeFlow

`campaign_branch` / declared.

These belong under the ATLAS outward identity/campaign tree, but that does not
mean their Git histories literally forked from Atlas.

Product lineage and source-code ancestry are different relations.

### Endless Technologies -> Media Forge

`ecosystem_member` / declared.

Media Forge's own README explicitly says it is the root product and its codebase
was never part of Atlas. Therefore the tree keeps it outside Atlas source
ancestry.

### Media Forge -> World Weaver

`application_surface` / observed.

The Media Forge README names World Weaver as the first application/interface
surface of the root product. It is not modelled as a competing repository truth.

## Current first-order sketch

```text
Endless Technologies
├── Atlas
│   ├── Diamond Security Suite   [source_extracted_from]
│   ├── CropZero                 [developed_inside]
│   ├── Trade Hubs               [campaign_branch]
│   ├── Property Hubs            [campaign_branch]
│   └── HomeFlow                 [campaign_branch]
├── Media Forge                  [ecosystem_member]
│   └── World Weaver             [application_surface]
├── Skills Foundry               [ecosystem_member]
└── Swarm Home Hub               [ecosystem_member]
```

This is a projection of currently evidenced relationships, not a claim that all
siblings have equal maturity, implementation depth or authority.

## Branch policy

The work implementing this lens lives on:

`architecture/repository-ancestry-tree-2026-09-21`

That branch is intentionally temporary development state.

The ancestry it describes is durable because the edges carry their own evidence
and relation type.

## Open edges

- CropZero has a standalone repository but no federation declaration in current
  Atlas. Existing reconciliation already identifies this as a gap.
- Trade Hubs source-code ancestry is not asserted; only campaign/product
  parentage is.
- Media Forge remains an independent root product relative to Atlas.
- Future systems should enter the tree only when a source/declaration can name
  the relationship type honestly.
