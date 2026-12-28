# Hyperbolic Pseudo v0 — incubation proposal

**Standing:** experimental, inactive, read-only.  
**Base:** Atlas `8bda5476a1ce2ec77e3499c3b2ca35cbf3b59101`.  
**Ancestry:** Atlas Genome Projection/v0, Cosmos spatial projection, Holonarchy relationship lenses, Atlas Synthetic Genome and the existing Yang game.

## Architecture boundary

| Question | Answer |
| --- | --- |
| Owns | Versioned scale and direction vocabulary, coordinate validation, synthetic recurrence and traversal. |
| Reads | Explicit references to existing Atlas Genome nodes; no second registry. |
| Emits | No events: pure functions and returned synthetic outcomes only. |
| Relationships | Coordinate references; no inferred parentage, permissions, ownership or authority. |

No persistence, migration, process, credential, network call, scheduling, or gameplay
change is introduced. The config is inactive by default. No new identity is asserted,
and no cell is a live agent. Cosmos and the existing projection retain ownership.

## Eight-scale hierarchy (proposed)

Universal Alpha → Directional Frame → Galactic Family → Galactic →
Solar Family → Stellar System → World → Cell.

A coordinate is an ordered prefix of this scale chain, plus a direction.
The reference in each segment must be explicit; no physical or organizational
parentage is inferred. Binding checks the terminal reference against the Genome
projection; unresolved references and existing typed absences remain distinguished.

## Eight directions

| Direction | Existing Yang hall | Standing |
| --- | --- | --- |
| Dynamis | Dynamis | Vocabulary match |
| Geometri | Geometria | Spelling reconciliation |
| Episteme | Episteme | Vocabulary match |
| Potenti | Potentia | Spelling reconciliation |
| Recursi | Recursio | Spelling reconciliation |
| Logos | Logos | Vocabulary match |
| Poiesa | Poiesis | Spelling reconciliation |
| Kards | — | Unresolved vocabulary |

Harmonia and Kairos remain existing game halls. Neither is erased, recast as a
center, nor mapped to Kards without an explicit decision. Existing saved game
indices are untouched. The directional frame is a proposed lens, not an
eight-dimensional mathematical manifold or a claim of negative curvature.

## Cell arithmetic

Generation zero accepts both pure poles: (1,0) and (0,1).
Each generation advances the ordered recurrence (a,b) → (a+b,a);
the anchor determines which weight is called yin and which yang. The full pair
is retained; neither expression implies higher standing or sovereignty.
Generation is bounded to 0–40; all weights are safe integers. This is a
synthetic arithmetic candidate, not a validated biological or physical theory.

Movement between distinct named directions advances one synthetic turn without
changing identity. The real Yang reducer remains separate and authoritative
for its game state, including encounters that advance a day.

## Evidence and promotion

- Local Node v24 test harness: eight cases passed (same authored test cases,
  with the test-runner import adapted from Vitest to Node's built-in runner).
- Atlas integration tests: authored, awaiting full repository execution.
- Full Atlas typecheck, federation test suite, build and CI: not yet observed.
- Security review: the candidate has no external calls or underlying authority.
  An actual repository scan is still required before promotion.

Next: verify with `bun run test:federation`, `bun run typecheck`, and
`bun run build` against a fresh Atlas head. Resolve naming and scale
questions during incubation; only then consider a versioned Hero adapter.
The Hero app and the public Genome research repository are not changed here.

Reversibility: remove the companion module, two tests, and this receipt.
No canonical record or migration is affected.
