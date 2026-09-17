# Model Commons / Rivendell — implementation receipt, 2026-09-17

Decision actor: Jarrod Cobb. Continuing steward: Endless Technologies.

## Purpose

Atlas already had Council/v0: a bounded advisory table with named seats and one evidenced callable transport. This pass adds a **home/address layer** for those identities without creating another council, senate, router, authority system or provider registry.

Working metaphor: **Rivendell**. Canonical implementation name: **Model Commons**.

The Commons answers:

- which named model/agent identities have a residence in Atlas;
- what descriptive residence class they currently occupy;
- whether provider, model and transport bindings are known;
- which bindings are intentionally unresolved;
- whether a resident can currently speak through Council/v0.

It does not answer who is superior, who decides, who may act, or which provider should be preferred.

## Current residents

| Resident | Residence class | Runtime standing |
|---|---|---|
| Gemini | council-tier | Existing evidenced Lovable AI Gateway transport; live only when configuration is present. |
| Sol | council-tier | Named identity, provider/model/transport unresolved. |
| Astra | council-tier | Named identity, provider/model/transport unresolved. |
| Sam | council-tier | Named Lovable agent identity, distinct from Lovable platform and gateway; provider/model/transport unresolved. |
| Codex | specialist | Contributor identity, no Atlas invocation transport. |
| Copilot | specialist | GitHub-side coding-agent identity, no Atlas invocation transport. |
| Luna | unclassified | Named seat, role open. |
| Terra | unclassified | Named seat, role open. |
| Victor | unclassified | Named seat, role open. |
| Lovable Platform | platform | Build-agent/platform identity, separate from Sam and the AI Gateway; no Atlas build-agent transport. |

Residence class is descriptive topology only. It is not a priority, capability rank, permissions lattice or routing preference.

## Sam naming continuity

The steward explicitly declared **Sam** as the name of the Lovable agent identity encountered in practice. Atlas records that naming continuity as a distinct seat. It does **not** infer that Sam is the Lovable AI Gateway, the Lovable platform as a whole, an OpenAI identity, or any particular underlying model.

The name is preserved; the technical binding remains typed-absent until evidence exists.

## Scaling toward the wider model ecosystem

The Commons is deliberately not a flat list of every public model on Earth. Thousands of provider/model/API combinations can later enter through adapter manifests, capability declarations and transport records without each becoming a first-class Council identity.

The intended scaling path is:

`provider/model adapter -> evidenced binding -> capability surface -> optional named residence -> optional Council seat`

Those arrows are not automatic promotions. A transport may exist without a named persona; a named resident may exist without a transport; a specialist may expose one bounded capability without joining the advisory Council.

## Invariants

1. Identity is separate from provider, model and transport.
2. Residence grants no authority.
3. Residence class grants no routing preference or capability rank.
4. No vendor/model binding is guessed from a name.
5. Unknown bindings remain typed absence.
6. A future adapter binds into an existing identity rather than silently cloning it.
7. Council/v0 remains the advisory conversation surface.
8. Atlas remains the federation host; Model Commons is a projection over that architecture, not another truth store.

## Immediate next seam

The next implementation seam is a provider-adapter manifest that can represent large numbers of model/API endpoints with evidence, capability declarations, cost/availability metadata and transport health while keeping identity optional. That is where the long tail of the model ecosystem belongs.
