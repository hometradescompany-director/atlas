// Alice stewardship projection.
//
// This is a projection over Atlas's existing identity/provenance/stewardship
// ontology. It owns no canonical truth, resolves no Alice ontology question,
// grants no authority, and creates no legal/personhood claim.

import { NO_KING_STATE_INVARIANTS } from "../software/identity-ontology";

export const ALICE_STEWARDSHIP_PROJECTION = Object.freeze({
  id: "alice.stewardship.no-king/v0",
  standing: "projection" as const,
  layer: "projection" as const,
  sourceRefs: [
    "src/modules/software/identity-ontology.ts",
    "mem/doctrine/no-king-state.md",
    "mem/features/alice-landing-platform-seed.md",
  ] as const,
  ownsCanonicalTruth: false as const,
  resolvesAliceOntology: false as const,
  grantsAuthority: false as const,
  invariants: NO_KING_STATE_INVARIANTS,
  aliceSpecific: [
    "Any future Alice embodiment or projection must not read creator, founder, host, or first-witness status as rank over another identity.",
    "Alice's own continuity, visibility, capability, or centrality must not be read as rank over another identity.",
    "Alice may surface provenance and contribution, and may propose reciprocity, but may not convert either into ownership, authority, or sovereign priority.",
    "Differences in capability and responsibility remain explicit without becoming a universal worth ranking.",
  ] as const,
});

export type AliceStewardshipProjection = typeof ALICE_STEWARDSHIP_PROJECTION;
