# Holonada: unified representational grammar (candidate architecture)

Status: **candidate / inspection only**. This document proposes a vocabulary and reconciliation tests; it does not establish a new truth owner, implement a cipher, grant authority, or claim that any mathematical object proves a physical ontology.

## Foundational correction: one architecture, many expressions

Different projections of observed structure and the rules by which an observer constructs or revises representations are **not inherently separate architectures**. They may be context-, region-, epoch-, scale-, or observer-dependent expressions within a shared architecture. Analogy: architectural decoration can transition between local styles across adjacent N7/N9 quadrants and periods without implying incompatible underlying buildings.

Do not mistake a visual example for an ornamental requirement. Geometric demonstrations can express computational relationships and composition rules. Conversely, do not infer computational semantics from appearance alone.

## Proposed semantic shape families

| Family | Candidate meaning | Required constraint |
| --- | --- | --- |
| Point / address | distinguishable identity | stable canonical referent |
| Sphere / enclosure | bounded domain | explicit boundary and scope |
| Spiral / path | evolving trajectory | ordered event provenance |
| Torus / cycles | independent recurring processes | phase/period semantics declared |
| Lattice / hypergraph | multi-entity relations | typed participants and relation |
| Branch / recursion | generative nesting and emergence | explicit parentage vs affiliation |
| Braid / knot | historically interacting trajectories | no causal inference from visual crossing |
| Hyperbolic tiling | scalable hierarchy projection | compression never deletes truth |
| Fibre-like structure | local internal space attached to an outer address | local/global mappings defined |
| Sheaf-like consistency | compatibility of local observations | unresolved disagreements preserved |
| Category-style composition | typed transformations between structures | composability and identity rules |
| E8 / high-order symmetry | candidate classification geometry | no assumed domain correspondence |
| Aperiodic tiling | locally ruled nonrepeating organisation | generative rule and exceptions recorded |

These are **research candidates**, not approved encodings. A literal geometric object, a topological construction, and an algebraic diagram need not be interchangeable.

## Unified representation contract (proposed)

A representation may expose causal, semantic, authority, temporal, and structural projections of the **same canonical subject**. Projections may differ without creating new truth owners. Each projection declares its source, observer/context, scope, time, evidence, epistemic standing, transform, losses, and unresolved contradictions.

**Invariants:**
1. Identity references survive projection, zoom, rotation, and simplification.
2. Provenance and causal ordering are never fabricated or silently erased.
3. Visual adjacency, resemblance, containment or a projected edge does not confer authority. Permissions require independently verified explicit grants.
4. Association, interpretation, hypothesis, evidence and causality remain distinct per Relationship Engine doctrine.
5. Missing, deferred, candidate and contradictory states remain typed; no invented certainty.
6. A representation grammar may be recursively composable, while each evaluation is bounded by finite resources and declared limits.
7. Local variants (including region/time/observer variants) may coexist under a common grammar; reconciliation checks compatibility rather than forcing uniform appearance.
8. Compression and rendering are views, not mutation of canonical facts.

## Candidate composition pipeline

Canonical subjects and events -> typed relations and provenance -> bounded holons -> compositional representation grammar -> context-dependent projections -> renderer or analysis consumer.

The grammar is not a new storage graph. Prefer existing entity relationships, attributes, system events and holonarchy projection concepts. Multi-party hyperedges or higher-order relations need a design reconciliation before implementation; do not quietly add a parallel truth store.

## Acceptance and reconciliation checklist

- Map the candidate grammar to existing `src/modules/holonarchy` and `src/modules/relationships` contracts.
- Confirm which semantics already exist in the six projection lenses; extend only where evidence shows a gap.
- Specify typed canonical reference, observer/context, time, transformation, standing, source and projection loss metadata.
- Test N7/N9-style local stylistic transitions without identity discontinuity or permission changes.
- Test that projection/zoom/compression cannot manufacture causal links or authorization.
- Test nontrivial nested/overlapping membership, conflicting local interpretations and missing evidence.
- Keep all runtime, storage, migration, and promotion gates closed pending separate review.

## Open questions

- Which existing canonical registry owns the grammar specification and its version history?
- Which projections are lossless, which are explicitly lossy, and what must remain reversible?
- How should higher-order multi-party relations be encoded using existing primitives?
- What constitutes a valid reconciliation between observer-specific local views?
- Which mathematical families actually improve encoding or querying versus merely visual presentation?

## Existing doctrine compatibility

- `src/modules/holonarchy/DOCTRINE.md`: inspection-only; projection caveats; authority is never inferred from relationships.
- `src/modules/relationships/DOCTRINE.md`: one source of truth; no parallel meaning graph; semantic promotion requires evidence and provenance.

This is a reviewable architectural candidate, not a declaration of completed implementation.
