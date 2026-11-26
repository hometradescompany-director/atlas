// Compass maturity vocabulary ↔ federation edge states.
//
// The Compass surfaces publish a six-rung maturity ladder (LIVE, BUILT,
// DEMONSTRATED, PLANNED, RESEARCH, VISION). Atlas publishes edge states and
// embodiment states. Both vocabularies are kept — neither is erased — and this
// module is the single place the correspondence is stated, so an outward claim
// can be DERIVED from the registry rather than re-typed by hand.
//
//   Owns:      the mapping only. No identity, no state, no storage.
//   Knows:     the two vocabularies it maps between.
//   Emits:     nothing. Pure functions.
//   Maintains: federation declaration -> outward maturity claim.
//
// Direction matters. Registry -> Compass is derivation and is safe. Compass ->
// registry is NOT authoritative: a hand-authored "BUILT" can never promote an
// edge, so that direction returns the weakest honest state.

import type {
  EdgeState,
  EmbodimentState,
  ProductFederationDeclaration,
} from "@/contracts/product-federation/v0";

/** The Compass ladder, strongest claim first. */
export type CompassStatus =
  | "LIVE"
  | "BUILT"
  | "DEMONSTRATED"
  | "PLANNED"
  | "RESEARCH"
  | "VISION"
  | "UNKNOWN";

export const COMPASS_STATUS_ORDER: readonly CompassStatus[] = [
  "LIVE",
  "BUILT",
  "DEMONSTRATED",
  "PLANNED",
  "RESEARCH",
  "VISION",
  "UNKNOWN",
];

/**
 * UNKNOWN is Atlas's addition. The Compass ladder has no rung for "we have not
 * looked", and without one every unassessed thing silently inflates to a
 * promise. Typed absence outranks a tidy vocabulary.
 */
export const COMPASS_STATUS_MEANING: Record<CompassStatus, string> = {
  LIVE: "Running in the real world today.",
  BUILT: "Built and working internally, not broadly deployed.",
  DEMONSTRATED: "Shown working as a demo or prototype.",
  PLANNED: "Committed direction, not yet built.",
  RESEARCH: "Active exploration. Outcome unknown.",
  VISION: "Long-horizon intent. Not a promise.",
  UNKNOWN: "Not assessed. Absence of evidence, stated rather than filled in.",
};

/** The strongest embodiment a declaration can honestly claim. */
function strongestEdge(d: ProductFederationDeclaration): EdgeState {
  const rank: Record<EdgeState, number> = {
    tested: 5,
    implemented: 4,
    degraded: 3,
    declared: 2,
    unavailable: 1,
    unknown: 0,
  };
  // A claimed implementation, test or demo without an evidence reference
  // is not a stronger edge than an explicitly declared plan.
  const evidencedState = (ref: ProductFederationDeclaration["standalone"]): EdgeState =>
    (ref.state === "implemented" || ref.state === "tested" || ref.state === "degraded") &&
    !ref.evidence.some(item => item.source.trim().length > 0)
      ? "unknown"
      : ref.state;
  const standalone = evidencedState(d.standalone);
  const mount = evidencedState(d.atlasMount);
  return rank[standalone] >= rank[mount] ? standalone : mount;
}

const EMBODIMENT_CEILING: Partial<Record<EmbodimentState, CompassStatus>> = {
  declared_planned: "PLANNED",
  historical: "UNKNOWN",
  prototype: "DEMONSTRATED",
  tooling: "UNKNOWN",
};

/**
 * Derive the outward maturity claim from a federation declaration.
 *
 * Deliberately conservative: a repository declaration cannot establish live operation, an unevidenced edge can never exceed PLANNED, and a
 * historical or tooling identity cannot present as a live product at all.
 */
export function compassStatusFor(d: ProductFederationDeclaration): CompassStatus {
  const ceiling = EMBODIMENT_CEILING[d.embodimentState];
  const edge = strongestEdge(d);
  let status: CompassStatus;
  if (edge === "tested" || edge === "implemented") {
    status = "BUILT";
  } else if (edge === "degraded") {
    status = "DEMONSTRATED";
  } else if (edge === "declared" || (
    d.embodimentState === "declared_planned" &&
    d.standalone.state === "unavailable" && d.atlasMount.state === "unavailable"
  )) {
    // The explicit planned declaration with both embodiments known absent is
    // evidence of intent only (e.g. Diamond Academia), not of implementation.
    status = "PLANNED";
  } else {
    status = "UNKNOWN";
  }

  const cap = (value: CompassStatus, limit: CompassStatus): CompassStatus =>
    COMPASS_STATUS_ORDER.indexOf(value) < COMPASS_STATUS_ORDER.indexOf(limit) ? limit : value;
  // Ceilings can only weaken a derived claim; they never manufacture evidence.
  if (ceiling) status = cap(status, ceiling);
  if (d.classification === "research_programme") status = cap(status, "RESEARCH");
  return status;
}

/**
 * Compass -> Atlas. A hand-authored claim is never evidence, so the honest
 * answer is always "declared" at best: it records that someone said so.
 */
export function edgeStateForCompassClaim(status: CompassStatus): EdgeState {
  return status === "UNKNOWN" ? "unknown" : "declared";
}

/**
 * Where an outward claim outruns the registry. Used to surface drift rather
 * than to silently rewrite either side.
 */
export function compassClaimOverstates(
  claimed: CompassStatus,
  d: ProductFederationDeclaration,
): boolean {
  const derived = compassStatusFor(d);
  return COMPASS_STATUS_ORDER.indexOf(claimed) < COMPASS_STATUS_ORDER.indexOf(derived);
}
