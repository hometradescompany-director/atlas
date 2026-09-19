import type { CommercialModel } from "./types";

/**
 * Capability-economy boundary.
 *
 * The percentages describe a service's declared bounded capacity envelope.
 * They are not percentages of source code, product ownership, permissions,
 * authority, or intellectual-property rights.
 */
export const DEFAULT_INCLUDED_CAPABILITY_FRACTION = 0.05;
export const MAX_EARNABLE_CAPABILITY_FRACTION = 0.05;
export const MAX_NON_CASH_CAPABILITY_FRACTION =
  DEFAULT_INCLUDED_CAPABILITY_FRACTION + MAX_EARNABLE_CAPABILITY_FRACTION;

export type CapabilityAllowanceState =
  | "commons"
  | "within_default"
  | "within_earned"
  | "beyond_allowance"
  | "not_applicable";

export type CommercialAccessKind =
  | "inspect"
  | "evaluate"
  | "execute"
  | "persist"
  | "integrate"
  | "deploy"
  | "redistribute"
  | "transact"
  | "research";

export type ConsumerScale =
  | "public"
  | "individual"
  | "team"
  | "organisation"
  | "platform"
  | "internal";

export interface CommercialBoundaryInput {
  accessKind: CommercialAccessKind;
  consumerScale: ConsumerScale;
  allowanceState: CapabilityAllowanceState;

  /** Real production use, as distinct from an evaluation or demonstration. */
  productionUse?: boolean;
  /** Dedicated private state or continuity retained for the consumer. */
  privatePersistentState?: boolean;
  /** Provider-paid compute/storage/model/API cost is consumed by the request. */
  thirdPartyResourceCost?: boolean;
  /** Bespoke implementation, integration, migration or deployment labour. */
  customImplementation?: boolean;
  /** Redistribution, sublicensing, OEM or white-label rights requested. */
  redistribution?: boolean;
  oem?: boolean;
  hostedForThirdParties?: boolean;
  /** A value-bearing transaction is executed through the product. */
  monetaryTransaction?: boolean;
  /** Dedicated human research, analysis or commissioned investigation. */
  dedicatedResearch?: boolean;
}

export type ChargeBoundary = "commons" | "included" | "earnable" | "paid";

export interface CommercialBoundaryDecision {
  boundary: ChargeBoundary;
  chargeRequired: boolean;
  eligibleModels: CommercialModel[];
  reasonCodes: string[];

  /**
   * Commercial consideration never grants permission or authority.
   * Permission remains governed by the existing authority/permission layers.
   */
  authorityGrant: "none";
}

const unique = <T>(items: readonly T[]): T[] => [...new Set(items)];

function paidModels(input: CommercialBoundaryInput): {
  models: CommercialModel[];
  reasons: string[];
} {
  const models: CommercialModel[] = [];
  const reasons: string[] = [];

  if (input.allowanceState === "beyond_allowance") {
    models.push("usage_based");
    reasons.push("CAPABILITY_ALLOWANCE_EXCEEDED");
  }

  if (input.thirdPartyResourceCost && input.allowanceState === "beyond_allowance") {
    models.push("usage_based");
    reasons.push("METERED_RESOURCE_OVERAGE");
  }

  if (input.customImplementation) {
    models.push("implementation_fee");
    reasons.push("CUSTOM_IMPLEMENTATION");
  }

  if (input.redistribution || input.oem || input.hostedForThirdParties) {
    models.push("licence");
    reasons.push("REDISTRIBUTION_OR_OEM_RIGHTS");
  }

  if (input.productionUse || input.accessKind === "deploy") {
    models.push("licence");
    reasons.push("PRODUCTION_USE");

    if (
      input.consumerScale === "team" ||
      input.consumerScale === "organisation" ||
      input.consumerScale === "platform"
    ) {
      models.push("enterprise_contract");
      reasons.push("ORGANISATIONAL_PRODUCTION_SCOPE");
    }
  }

  if (
    input.privatePersistentState &&
    input.consumerScale !== "internal" &&
    input.consumerScale !== "public"
  ) {
    models.push("subscription");
    reasons.push("PRIVATE_PERSISTENT_STATE");
  }

  if (input.monetaryTransaction || input.accessKind === "transact") {
    models.push("transaction_fee");
    reasons.push("VALUE_BEARING_TRANSACTION");
  }

  if (input.dedicatedResearch || input.accessKind === "research") {
    models.push("research_funding");
    reasons.push("DEDICATED_RESEARCH");
  }

  return { models: unique(models), reasons: unique(reasons) };
}

/**
 * Pure commercial policy rule. It deliberately knows nothing about authority
 * or topology. Atlas callers that need an operational verdict should use
 * evaluateServiceCommercialBoundary(), which binds this rule to the canonical
 * capability/service graph and returns its provenance trail.
 */
export function evaluateCommercialBoundary(
  input: CommercialBoundaryInput,
): CommercialBoundaryDecision {
  if (input.consumerScale === "internal") {
    return {
      boundary: "included",
      chargeRequired: false,
      eligibleModels: ["bundled"],
      reasonCodes: ["INTERNAL_BUNDLED_CAPABILITY"],
      authorityGrant: "none",
    };
  }

  const paid = paidModels(input);
  if (paid.models.length > 0) {
    return {
      boundary: "paid",
      chargeRequired: true,
      eligibleModels: paid.models,
      reasonCodes: paid.reasons,
      authorityGrant: "none",
    };
  }

  if (
    input.accessKind === "inspect" &&
    (input.allowanceState === "commons" || input.allowanceState === "not_applicable")
  ) {
    return {
      boundary: "commons",
      chargeRequired: false,
      eligibleModels: ["free", "public_good"],
      reasonCodes: ["READ_ONLY_COMMONS"],
      authorityGrant: "none",
    };
  }

  if (input.allowanceState === "within_earned") {
    return {
      boundary: "earnable",
      chargeRequired: false,
      eligibleModels: ["free"],
      reasonCodes: ["EARNED_CAPABILITY_ALLOWANCE"],
      authorityGrant: "none",
    };
  }

  return {
    boundary: "included",
    chargeRequired: false,
    eligibleModels: ["free", "bundled"],
    reasonCodes: ["DEFAULT_INCLUDED_CAPABILITY"],
    authorityGrant: "none",
  };
}
