// C16 clarification — Human Agency Resource Floor.
//
// This evaluator measures caller-supplied resource conditions around an opaque
// human identity reference. It never scores the person's worth, never merges
// identities, never grants authority, and never performs an intervention.
//
// The distinction is constitutional:
//   human identity != resource state != stewardship authority
//
// Resource sufficiency is treated as a condition of practical agency. The
// evaluator is deliberately categorical rather than numeric so scarcity cannot
// become a hidden human ranking.

import type {
  HumanAgencyResourceFloorAssessment,
  HumanAgencyResourceFloorInput,
  HumanResourceDimension,
} from "../types";

export const SURVIVAL_RESOURCE_DIMENSIONS = [
  "food",
  "water",
  "shelter",
  "physical_safety",
  "healthcare",
] as const satisfies readonly HumanResourceDimension[];

export const AGENCY_RESOURCE_DIMENSIONS = [
  "liquidity",
  "mobility",
  "communication",
  "digital_access",
  "legal_identity",
  "social_participation",
  "education",
  "discretionary_capacity",
] as const satisfies readonly HumanResourceDimension[];

export const HUMAN_RESOURCE_DIMENSIONS = [
  ...SURVIVAL_RESOURCE_DIMENSIONS,
  ...AGENCY_RESOURCE_DIMENSIONS,
] as const satisfies readonly HumanResourceDimension[];

const isSurvivalDimension = (dimension: HumanResourceDimension) =>
  (SURVIVAL_RESOURCE_DIMENSIONS as readonly HumanResourceDimension[]).includes(dimension);

export function assessHumanAgencyResourceFloor(
  input: HumanAgencyResourceFloorInput,
): HumanAgencyResourceFloorAssessment {
  const unavailableDimensions: HumanResourceDimension[] = [];
  const strainedDimensions: HumanResourceDimension[] = [];
  const unknownDimensions: HumanResourceDimension[] = [];

  let observedCount = 0;

  for (const dimension of HUMAN_RESOURCE_DIMENSIONS) {
    const availability = input.resources[dimension] ?? "unknown";

    if (availability !== "unknown") observedCount += 1;
    if (availability === "unavailable") unavailableDimensions.push(dimension);
    if (availability === "strained") strainedDimensions.push(dimension);
    if (availability === "unknown") unknownDimensions.push(dimension);
  }

  const survivalAtRisk = unavailableDimensions.some(isSurvivalDimension);

  const agencyConstrained =
    survivalAtRisk ||
    unavailableDimensions.length > 0 ||
    strainedDimensions.length > 0;

  let standing: HumanAgencyResourceFloorAssessment["standing"];

  if (observedCount === 0) {
    standing = "unobserved";
  } else if (survivalAtRisk) {
    standing = "critical";
  } else if (agencyConstrained) {
    standing = "strained";
  } else if (unknownDimensions.length > 0) {
    standing = "incomplete";
  } else {
    standing = "adequate";
  }

  const reason =
    standing === "unobserved"
      ? "No resource dimensions are observed. Atlas must not infer sufficiency from silence."
      : standing === "critical"
        ? "At least one survival resource is unavailable. The assessment flags a resource condition, never a defect in the person."
        : standing === "strained"
          ? "At least one resource dimension is strained or unavailable, constraining practical agency without changing identity, dignity, or worth."
          : standing === "incomplete"
            ? "Observed dimensions are secure, but one or more dimensions remain unknown. Unknown is not treated as safe."
            : "All declared resource dimensions are observed as secure. This describes current resource conditions only, not human worth or future guarantee.";

  return {
    identityRef: input.identityRef,
    contextRef: input.contextRef,
    standing,
    agencyConstrained,
    survivalAtRisk,
    unavailableDimensions,
    strainedDimensions,
    unknownDimensions,
    noHumanWorthInference: true,
    reason,
  };
}
