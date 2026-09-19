# Swarm Home Hub topology + provenance reconciliation — 2026-09-20

## Event

Swarm Home Hub moved from a repository with unresolved durable purpose to a bounded standalone tooling system with an explicit residence/readiness truth boundary.

This record preserves the earlier 2026-09-19 unresolved state and links it to the later implementation evidence. It does not rewrite the earlier observation as if the boundary had already been known.

## Identity

- Federation identity: `swarm-home-hub`
- Repository: `hometradescompany-director/Swarm-Home-Hub`
- Atlas role: account-level identity/topology and external authority boundary only
- Swarm role: bounded local residence lifecycle truth

## Event chain

1. **2026-09-19**: Atlas federation ratification recorded Swarm Home Hub as public tooling with unresolved purpose and truth ownership.
2. **2026-09-20**: Swarm PR #78 consolidated the stacked 001-077 train into `main`.
3. **2026-09-20**: historical PRs #1-#77 were closed as superseded while their GitHub history remained available as provenance.
4. **2026-09-20**: slot 078 hardened ready handoff capsules as runtime-immutable.
5. **2026-09-20**: slot 079 added a phase-level contract proving request -> admission -> rest -> ready -> handoff -> departure.
6. **2026-09-20**: slot 080 sealed the residence/readiness phase with an explicit CI gate and documented boundary.
7. **2026-09-20**: slot 080 merged to `main` at `7f37b72c406b835c6b62f355e4854dccebeffe55`.
8. **2026-09-20**: `release/080-residence-phase` was created as a branch checkpoint at that exact merge state. It is not a Git tag.
9. **2026-09-20**: slot 081 opened as PR #82 to canonicalize typed absence construction. It remains unmerged at this observation and is not part of the 080 checkpoint.

## Transformation

The governing projection changes from:

`purpose/truth boundary unresolved`

to:

`product-owned bounded local residence truth, with Atlas retaining global identity/authority/federation truth`.

## Topology

### Swarm owns

- residence lifecycle state;
- habitat identity/capacity/status metadata;
- append-only local residence history;
- rest/readiness projection;
- ready-handoff projection and validation;
- local typed absence/provenance handling as implemented in its own package.

### Swarm knows

- opaque Atlas identity references;
- external Atlas authority decisions;
- evidence/provenance receipt references;
- capability/offering references needed for bounded handoff.

### Swarm emits

Residence state-transition events only:

- `swarm.residence.requested`
- `swarm.residence.admitted`
- `swarm.residence.rested`
- `swarm.residence.ready`
- `swarm.residence.departed`
- `swarm.residence.rejected`

### Swarm relationships

- agent identity -> residence
- residence -> habitat
- residence transition -> evidence receipt
- agent identity -> capability/offering refs
- local residence -> external Atlas identity/authority refs

### Atlas retains

- account-level federation topology;
- global identity ownership;
- global permissions and authority semantics;
- Atlas-side provenance truth;
- any future live transport/mount declaration.

No live Atlas transport, token, endpoint or mount is established by this reconciliation.

## Evidence

- Swarm `README.md` and repository source after consolidation
- merged consolidation PR #78
- merged slot 078 PR #79
- merged slot 079 PR #80
- merged slot 080 PR #81
- GitHub Actions run `35454241584` for slot 080: success
- Swarm `main` merge state `7f37b72c406b835c6b62f355e4854dccebeffe55`
- branch checkpoint `release/080-residence-phase`
- open PR #82 for slot 081

## Supersession without erasure

The following historical statements remain preserved as valid observations of their time:

- `2026-09-19: purpose and truth boundary unresolved`
- `2026-09-19: minimal public README only`

They are now superseded for present-state projection by the implementation evidence above.

## Uncertainty / typed absence

- True Git tag: **not created** because the available GitHub connector exposed no tag-creation mutation.
- Live Atlas mount/transport: **never established in the observed sources**.
- Slot 081 status: **open/unmerged** at this observation.
- Autonomous agency: **not inferred** from repository purpose, naming, or residence semantics.

## Validation marker

**✓ Material validation:** the earlier decision to keep Swarm Home Hub as a bounded peer system rather than folding it into Atlas is now supported by the implemented repository boundary: Swarm consumes Atlas contracts while retaining its own local residence truth.

This validation does not imply the full planned 666-slot train is complete. It validates the boundary through the 080 checkpoint only.
