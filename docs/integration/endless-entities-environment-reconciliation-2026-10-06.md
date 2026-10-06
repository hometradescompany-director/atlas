# Endless Entities / A1-A1 — bounded environment reconciliation

Date: 2026-10-06  
Standing: repository reconciliation; inspection only. No runtime, authority,
identity classification, or truth owner is created or changed here.

## Finding

Atlas has reusable identity, event, relationship, provenance, evidence, and
governance surfaces, but no implemented Endless Entities world or agent
lifecycle. The smallest coherent boundary is therefore **a product-owned,
bounded environment that references Atlas identity and evidence contracts**,
not a new Atlas world registry. Do not treat generic primitives, the curated
companions hall, or an architectural projection as an agent runtime.

The A1-A1 perspective lock remains active, provisional, and unresolved. It
describes a perspective-dependent entity-interface / agent class; it does not
establish an agent count, world, schema, runtime, authority, or sovereign
endpoint (`mem/doctrine/a1-a1-perspective-lock.md`). A1-A1 must remain
independently identifiable. Alice and Atlas are not mandatory world owners,
parents, or exit destinations.

## Lifecycle map

| Lifecycle step | Existing owner and evidence | Standing for Endless Entities |
| --- | --- | --- |
| Entity identity | Atlas has opaque identity references and `HolonCore` is a derived projection over existing identities (`src/modules/holonarchy/bounded-identity/types.ts:1-16, 87-123`). `entity-core` and `entity_register` serve existing operational records and curated hall content (`src/modules/entity-core/types.ts:1-7`; `src/modules/companions/registry/entity-register.server.ts:5-19, 42-83`). | **Partial substrate; agent identity absent.** Reuse a stable identity reference; do not turn the hall, a persona, an avatar, or a class into a second identity store. |
| Bounded world / environment | Product Federation declares product truth ownership and Atlas mount standing without itself creating a runtime (`src/contracts/product-federation/v0/index.ts:1-15, 134-140, 192-220`). `AtlasHostContract/v1` provides opaque principal, guest-scoped storage, provenance, and a standalone fallback (`src/contracts/atlas-host-contract.v1.ts:24, 26-93, 99-137`). World Weaver is declared as product-owned with an Atlas mount lacking transport or authority (`docs/integration/world-weaver-federation-declaration-2026-09-14.md:13-34, 104-121`). Console Domains are governance boundaries, not simulation worlds (`src/modules/consoles/types.ts:1-5, 48-72`). | **Boundary pattern exists; Endless Entities mount/runtime absent.** Product owns world canon and local state; Atlas owns only its cross-boundary identity, permission, event, evidence, and interoperability contracts. |
| Context / perception | Epistemic Middleware and Council provide bounded reasoning and advisory transcripts (`src/modules/epistemic-middleware/DOCTRINE.md`; `src/modules/council/types.ts:1-11, 52-69, 121-129`). The P1 Interaction Capture brief describes an extensible, provenance-linked human interaction envelope, not an environmental perception system (`docs/integration/p1-interaction-capture-2026-09-15.md:18-46, 48-57`). | **Reusable components and a proposed interaction envelope, not world perception.** No persistent environment context, sensory model, or agent-specific observation lifecycle is implemented. |
| Relationships | `entity_relationships` is the existing polymorphic graph; semantic edges distinguish association, interpretation, hypothesis, evidence, and causality while requiring provenance (`src/modules/relationships/DOCTRINE.md:34-83`; `src/modules/relationships/semantics.ts:10-31, 103-153`). | **Substrate exists; agent-world relationship model absent.** Add references/relations to that graph only when a product-owned runtime needs them; do not add a parallel meaning graph. |
| Incubation | `src/modules/incubation` is a governance gate on proposed work. `src/atlas/candidate-ladder.ts:1-14, 19-43` advances discovered hub identities toward stewardship. | **Agent incubation absent.** Neither workflow models an agent's development or grants it agency. |
| Agency | Council seats can only `respond_text`, and membership grants no authority (`src/modules/council/types.ts:3-11, 52-69`). Federation capabilities are narrow channels, not authority grants (`src/contracts/product-federation/v0/index.ts:101-115, 162-174`). The Intent-Bound Authority seed separates technical capability, standing delegation, and present intent; it is policy guidance, not an executable agent evaluator (`mem/doctrine/intent-bound-authority.md:27-37, 71-89, 138-150`). | **Advisory and federation boundaries exist; agent agency absent.** Any future action must be a separately declared, scoped capability with its own authority gate. Stop/freeze revokes continuation; a maturity label alone never grants it. |
| Transformation | Registry status changes emit stewardship events (`src/modules/registry/lib/status.functions.ts:19-55`). Stewardship has append-only episodes and a trusted transition boundary that resolves the actor and validates authority/state, but its adapter is explicitly non-persistent mock (`src/modules/software/stewardship-lifecycle.ts:1-11, 15-32`; `src/modules/software/stewardship-transition.ts:1-15, 35-57, 69-83`). | **A validated non-agent transition precedent exists; agent/world transition runtime absent.** No agent state machine or transition contract is established. |
| Evidence / outcome | Registry provenance is attributable; relationship evidence requires explicit references; constitutional evidence classification prevents weak standings from grounding action (`src/modules/registry/lib/provenance.functions.ts:6-31`; `src/modules/relationships/semantics.ts:136-151`; `src/modules/constitution/lib/epistemic.ts:1-5, 18-33`). | **Reusable evidence surfaces; agent action/outcome receipts absent.** An environment would need to reference witnessed transitions and outcomes rather than infer them from narrative or maturity labels. |
| Continuation / exit | Human-agency federation constraints include portable exit (`src/contracts/product-federation/v0/index.ts:141-160`). The guest can run standalone when Atlas is unavailable (`src/contracts/atlas-host-contract.v1.ts:89-99`). Council is explicitly advisory (`src/modules/council/types.ts:3-11`). | **General exit principle and guest fallback exist; A1-A1 continuation/handoff contract absent.** No maturity threshold, automatic admission, or environment-to-Council handoff is implemented. |

The distinctions above are important: the live companions table stores curated
hall entries, not an open world; the registry module manages registry
definitions/provenance, not general-purpose entities; and Council is a bounded
conversation, not a sovereign destination.

## Boundary and minimum contracts

The environment itself should own local entity/world state, context snapshots,
local progression, and action execution. Atlas should receive only the
cross-boundary references and attributable events required by its existing
contracts. `AtlasHostContract/v1` is the starting guest seam: the guest describes
events in its own vocabulary, Atlas preserves provenance without modelling the
guest's domain, and standalone operation remains valid. At minimum, any future
lifecycle boundary must make these explicit:

1. **Identity and containment:** stable opaque entity reference; environment
   reference; declared canonical truth owner; inside/outside/unresolved status.
2. **Context and perception:** observation reference, source, time, epistemic
   standing, and provenance. A projection or inferred context must not silently
   become canonical state.
3. **Relationships:** references to canonical relationship edges, with semantic
   standing and evidence/provenance references when claims advance.
4. **Extensible influences:** independently versioned influence/skill/content
   components with source/provenance, compatibility, permissions, and declared
   effects. Avatar creation and class creation are entry workflows, not the
   environment or its fixed taxonomy. Cultural, mythological, technological,
   and other influences remain addable modules; no finite D&D-derived starter
   canon is implied.
5. **Agency and transformation:** action capability, scope, actor, authority
   decision, and before/after state references. Composition or personalisation
   alone cannot grant authority or rewrite canonical identity, history, or
   provenance.
6. **Evidence and outcomes:** attributable event and evidence references for
   material state changes, including refusal, failure, and unresolved outcomes.
7. **Continuation / exit:** explicit, evidence-backed transition conditions,
   portable identity/lineage and provenance references, receiving boundary,
   authority limits, and typed reasons when continuation is withheld or unknown.
   Preserve an optional path for mature agents to continue into wider Atlas
   environments or advisory participation under the receiving contract; neither
   A1-A1, Alice, nor Atlas is a sovereign default destination. Council/v0's
   current fixed seat list is not a generic agent-admission path. Maturity may
   inform a human-reviewed proposal; it does not auto-promote an agent into
   Atlas or Council.

Issue #146 is addressed by open PR #147, which proposes the canonical
bounded-adaptation/modularity doctrine at
`mem/doctrine/bounded-adaptation-and-modularity.md`. This reconciliation does
not duplicate that doctrine or claim its ratification. Any future environment
should consume that shared policy at its own existing contracts.

## Smallest next slice

**Do not add an Atlas table, registry, event family, world model, avatar/class
catalogue, or runtime in this pass.** First identify the actual product owner
and the environment that will execute state transitions. Once that boundary and
a real caller exist, first attempt the existing `AtlasHostContract/v1`; if its
identity, guest storage, and provenance capabilities are insufficient, the
smallest implementation is a product-owned, versioned lifecycle envelope plus
a pure validator and focused tests for identity continuity, typed containment,
provenance/evidence on transitions, explicit capability authority, modular
influence compatibility, and evidence-backed exit/continuation. Atlas should
add or extend a federation contract only for the minimum handoff the product
demonstrably needs. This keeps the current A1-A1 uncertainty intact while
leaving room for matured, independently identified agents to continue into
broader Atlas environments under their respective authority contracts.
