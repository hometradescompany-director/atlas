// Federation capability economy v0.1.
// Policy constants and pure evaluation only. No billing, provider calls or spending.

export const FEDERATION_ECONOMY_VERSION = "v0.1" as const;
export const USER_BASELINE_ALLOCATION = 0.05 as const;
export const ATLAS_BASELINE_ALLOCATION = 0.05 as const;

export interface CapabilityAllocation {
  recipient: "user" | "atlas";
  baselineFraction: number;
  earnedFraction: number;
  totalFraction: number;
  basis: readonly string[];
}

export interface ContributionEvidence {
  contributionRef: string;
  qualityScore: number;
  provenanceComplete: boolean;
  rightsCleared: boolean;
  stewardApproved: boolean;
}

export interface FederationAllocationPolicy {
  version: typeof FEDERATION_ECONOMY_VERSION;
  userBaseline: typeof USER_BASELINE_ALLOCATION;
  atlasBaseline: typeof ATLAS_BASELINE_ALLOCATION;
  runtimeEnabled: false;
  monetaryValue: "unresolved";
  providerBinding: "unresolved";
}

export const FEDERATION_ALLOCATION_POLICY: FederationAllocationPolicy = {
  version: FEDERATION_ECONOMY_VERSION,
  userBaseline: USER_BASELINE_ALLOCATION,
  atlasBaseline: ATLAS_BASELINE_ALLOCATION,
  runtimeEnabled: false,
  monetaryValue: "unresolved",
  providerBinding: "unresolved",
};

export function evaluateContributionEvidence(
  evidence: ContributionEvidence,
): { eligible: boolean; earnedFraction: number; reasons: string[] } {
  const reasons: string[] = [];

  if (evidence.qualityScore < 0.8) reasons.push("quality_below_threshold");
  if (!evidence.provenanceComplete) reasons.push("provenance_incomplete");
  if (!evidence.rightsCleared) reasons.push("rights_not_cleared");
  if (!evidence.stewardApproved) reasons.push("steward_approval_missing");

  return {
    eligible: reasons.length === 0,
    earnedFraction: 0,
    reasons,
  };
}

export function buildAllocation(recipient: "user" | "atlas", evidence?: ContributionEvidence): CapabilityAllocation {
  const baselineFraction = recipient === "user"
    ? USER_BASELINE_ALLOCATION
    : ATLAS_BASELINE_ALLOCATION;

  const evaluated = evidence ? evaluateContributionEvidence(evidence) : {
    eligible: false,
    earnedFraction: 0,
    reasons: ["no_contribution_evidence"],
  };

  return {
    recipient,
    baselineFraction,
    earnedFraction: evaluated.earnedFraction,
    totalFraction: baselineFraction + evaluated.earnedFraction,
    basis: [
      "Federation capability economy v0.1",
      "5% baseline allocation",
      ...(evaluated.eligible ? ["contribution evidence eligible"] : evaluated.reasons),
    ],
  };
}
