# Enterprise Corporatization Boundary

## Decision

The repositories are corporate product assets with founder-era provenance, not
personal memory repositories.

Do **not** rebuild them from scratch. Git history is evidence and should remain.
Corporatization is a boundary migration:

1. reusable runtime contracts are identity-neutral;
2. organisation and tenant configuration is injected;
3. founder/person-specific history is retained as private provenance;
4. demo/test fixtures use synthetic identities;
5. public or customer-facing surfaces never inherit founder journals, chat
   transcripts, personal hypotheses, distress records, or private memory by
   default.

## Enterprise layers

### Product/runtime

May contain:

- generic identity/event/relationship/evidence/stewardship contracts;
- organisation roles;
- tenant-scoped configuration;
- synthetic fixtures;
- public product documentation.

Must not require a named founder to function.

### Corporate provenance

May contain:

- founding decisions;
- named decision actors where legally/auditably required;
- repository lineage and historical ownership/stewardship transitions;
- migration receipts.

This material is operationally private by default and is not customer payload.

### Personal provenance

Personal conversation history, private life events, emotional records, health,
family, finances, and other individual context are a separate data domain.
They are not a software module, product seed, customer default, demo fixture, or
onboarding asset.

A customer buying Atlas receives the architecture and their own tenant state,
not the founder's personal continuity corpus.

## Ownership / knowledge / events / relationships

**Owns:** classification and boundary rules for what may ship in enterprise
runtime versus what is retained as corporate or personal provenance.

**Knows:** repository paths and content classes. It does not own the underlying
provenance records.

**Emits:** no runtime events in v0. CI violations are build findings, not domain
events.

**Relationships:** runtime artifact -> provenance reference may exist through an
opaque reference. Provenance content is not copied into runtime code.

## Migration strategy

- Preserve existing commits.
- Generalise current runtime identities in place.
- Move founder-specific payload out of reusable modules incrementally.
- Add CI guards before broad refactors.
- Use compatibility aliases for identifiers that external callers may already
  depend on.
- Create new repositories only when a real product/security/release boundary
  requires one, not merely to obtain a clean-looking history.

## Current audit snapshot — 2026-09-21

Obvious founder-name code-search hits:

- Atlas: concentrated hotspot; founder identity appears in reusable software
  ontology/library/stewardship code plus historical mem/docs.
- HomeFlow: founder-like values are limited to privacy/security test fixtures
  and should become synthetic fixtures.
- Diamond Security Suite: named decision actor appears in provenance seeds and a
  source record; keep as corporate provenance, not runtime configuration.
- Media Forge: author actor IDs appear in tests; replace with synthetic actor
  fixtures.
- Skills Foundry, Trade Hubs, Swarm Home Hub and CropZero: no obvious founder
  name hits in the first code-search pass.

This is a search snapshot, not a proof that no other personal payload exists.
Semantic/privacy audit remains required.
