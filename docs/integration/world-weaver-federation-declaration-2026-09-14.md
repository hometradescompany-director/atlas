# World Weaver ↔ Atlas — federation declaration and campaign-identity lens

Date: 2026-09-14
Standing: declaration only. No transport, no endpoint, no authority grant.

## What this pass did

1. Added the **Campaign Identity Lens** (`CampaignIdentityLens/v0`, `src/modules/software/campaign-identity.ts`) — the steward-declared Endless Technologies tree: the Atlas Kernel's internal sovereign systems and the three outward campaign identities ATLAS (virtual production), ALICE (virtual imagination) and A1-A1 (physical creation / R&D). It is a view, not a registry: it stores nothing, emits nothing and owns nothing.
2. Added an **opt-in campaign grouping to the Cosmos map** (`src/modules/cosmos/campaign-overlay.ts`, toggle in `CosmosConsole`). The canonical domain view remains the default and is unchanged. The overlay regroups the *same* body objects — same ids, luminosity and routes — under campaign identities, with an explicit "Unassigned" grouping for bodies with no declared campaign identity.
3. Promoted the **World Weaver federation edge** from `unavailable` to `declared`, naming `ForgeMediaHandoff/v1` as the contract on both embodiments, with code/test/doc evidence.
4. Added a read-only inspection surface at `/more/architecture/campaign-identities`.

## What this pass deliberately did not do

- No Atlas receiving endpoint, webhook, capability token or runtime transport.
- No write to the World Weaver project and no GitHub mutation.
- No new registry, table, event family or permission.
- No record invented for tree members that do not exist as software (Trade Hubs, Skills Foundry, persistent world runtime, Shenxia, Funny Pages, TradeMate, Sephiroth, wearables, embodied interfaces). Each is a typed absence with the question that would resolve it.

## Ownership boundary (unchanged)

- **World Weaver owns** its narrative, worldbuilding, media generation, provider adapters, artifact lineage and render truth. `canonicalTruthOwner` remains `product`.
- **Atlas owns** the `world-weaver` software identity in the account-level topology, the fact that a versioned handoff contract exists, the campaign-identity classification, and any Atlas-side validation that a future authorised transport would perform.
- **Neither** gains authority from this declaration. `authority.grantsAuthority` and `ForgeMediaHandoffV1.grantsAuthority` remain structurally `false`; `capabilitiesOffered` and `capabilitiesConsumed` remain empty.

## Edge standing

| Edge | State | Why |
| --- | --- | --- |
| World Weaver standalone | implemented | Lovable project 995593f6 exists; producer capability observed 2026-09-08 (commit 656cb62), not re-verified this pass. |
| Atlas mount | **declared** | `ForgeMediaHandoff/v1` exists in Atlas with a green contract suite. No endpoint, token or transport. |
| `atlas FEDERATES_WITH world-weaver` (holonarchy) | candidate | Unchanged. A contract is not a connection. |

Promotion to `implemented` requires an authorised Atlas receiving endpoint with capability gating; promotion to `tested` additionally requires an exercised bounded pseudonymous handoff. Neither is authorised by this pass.

## Provenance preserved

The earlier claim — "No seam exists in this repository; a future federation partner, nothing more" — is recorded in `provenance.supersedes` rather than deleted. The campaign tree is recorded as a steward declaration (Jarrod Cobb, 2026-09-14) with `declared` confidence, distinct from observed repository evidence. Stewardship is recorded through the existing identity ontology role, so it implies no parentage and no legal ownership.

## Validation

- `tsgo` clean.
- 374 tests across `src/modules/software`, `src/modules/cosmos` and `src/contracts` pass, including new invariants: every lens reference resolves or is typed absent; the overlay conserves exactly the canonical body set; the Atlas mount may not reach implemented or tested without a transport.


## Later evidence — 2026-09-20 (append-only)

This section does not rewrite the 2026-09-14 declaration. It records later
events, interpretations and repository observations that refine the current
projection while preserving the earlier state.

### 2026-09-20 — Reality Generator agency loop becomes executable

- **Change:** the separate `media-forge` product now has an observed, executable Xianxia agency vertical slice on PR #18. The slice reuses World Weaver / Reality Engine state, proposal, evaluation, consequence, explicit canon-commit and replay contracts, then projects a novel-ready chronicle beat from committed state.
- **Replaces:** the earlier practical state in which Xianxia / persistent-world agency was an intended application direction without an observed executable end-to-end story loop.
- **Why:** the original Agency Edition requires the world to persist beyond the currently visible scene while the author acts through a bounded viewport.
- **Evidence:** direct GitHub observation of `hometradescompany-director/media-forge` PRs #3–#6 and PR #18 on 2026-09-20. PR #18 was observed open and unmerged; its head was `a68ab991dd0e078d4ebf2ea243194a2d9a288766`, based on the stacked `build/media-continuity-custody-20260920` branch. GitHub reported the PR non-mergeable against that immediate base at observation time.
- **Status:** candidate
- **Consequence:** the first Xianxia Agency loop is implementation evidence inside Media Forge / World Weaver. It is **not** evidence of a release, a merge to `main`, a new Atlas runtime seam, or a new Atlas-owned truth domain.

### 2026-09-20 — viewport continuity principle

- **Change:** preserve the design rule **presence is not existence; spotlight is a rendering allocation**. Off-screen characters, places, relationships, causal threads and world state may continue to exist even when the user can only resolve a bounded active cast / scene.
- **Replaces:** any UI or prompt model that treats “not currently rendered” as “not currently existing”.
- **Why:** the user explicitly connected the Greendale ensemble constraint to the Media Forge requirement that continuity outlive the screen and the current attention budget.
- **Evidence:** steward/user statement in the 2026-09-20 conversation. The Community / Chang material is retained as an explanatory analogy, not as proof of product behaviour.
- **Status:** candidate
- **Consequence:** the next authoring surface may use a spotlight / viewport scheduler over persistent world state rather than loading the entire world into each active scene.

### 2026-09-20 — promotion and salience are projections, not identity

- **Change:** preserve four separations for narrative systems: underlying identity, capability topology, performed role, and audience recognition. A peripheral entity may accumulate causal weight and later be promoted into the active ensemble without being newly created at promotion time.
- **Replaces:** any model that equates centrality with existence, screen time with importance, or recognition with capability.
- **Why:** the user used Chang / Ken Jeong as the working typology for latent capability becoming legible and for peripheral entities gaining justified spotlight.
- **Evidence:** user-directed analogy plus assistant interpretation in the 2026-09-20 conversation; no claim here that the analogy itself establishes an external fact about Media Forge.
- **Status:** candidate
- **Consequence:** spotlight rank and salience should remain projections over persistent identity/event state, not canonical identity fields.

### 2026-09-20 — “vents” are infrastructure, not the destination

- **Change:** preserve the design distinction between hidden continuity infrastructure and the visible operating surface. Hidden channels may be necessary for maintenance, background computation, provenance and deferred state, but they must not be confused with the user’s permanent place of operation.
- **Replaces:** the earlier assistant interpretation that accidentally mapped the metaphor back onto the trades / construction world.
- **Why:** the user explicitly corrected that reading and stated that the desired transition is into the software economy, not back into trade work.
- **Evidence:** direct user correction in the 2026-09-20 conversation.
- **Status:** held
- **Consequence:** future topology and product language must not interpret HomeFlow, Trade Hubs or other trade-sector software assets as evidence that the user wants to return personally to trades or trade onboarding.

### 2026-09-20 — software-first strategic correction governs current projection

- **Change:** the current commercial direction is software-first, including selling software to software companies and using advertising / outbound where required. Trade-sector products remain software assets, not a governing career-path inference.
- **Replaces:** interpretations that treat trade-network onboarding as the default route back to revenue merely because trade-sector assets exist.
- **Why:** the user has repeatedly corrected this interpretation and explicitly requested that it stop being re-litigated.
- **Evidence:** direct user correction in the 2026-09-20 conversation, linked to the 2026-09-19 wedding closure event. Personal circumstances are intentionally not expanded here beyond what is needed to preserve the strategic correction.
- **Status:** held
- **Consequence:** account topology may continue to contain HomeFlow / Trade Hubs as products, while the current strategic projection remains software-company-first.

## Topology interpretation after the later evidence

The account-level topology is intentionally unchanged:

- `media-forge` remains the repository/root product lineage represented by the existing `world-weaver` software identity.
- World Weaver / Media Forge remains the canonical owner of narrative and world truth; Atlas remains the owner only of the account topology and bounded evidence seam.
- Xianxia Agency is currently an **application / genre slice inside Media Forge**, not a second product federation identity.
- `ForgeMediaHandoff/v1` remains declared-only on the Atlas side. No endpoint, token, transport, runtime authority or tested handoff is inferred from PR #18.
- The Xianxia branch evidence changes implementation standing inside the product, not federation authority.

That negative topology is deliberate: a new genre or authoring mode does not deserve a
new registry or product identity merely because it has become executable.
