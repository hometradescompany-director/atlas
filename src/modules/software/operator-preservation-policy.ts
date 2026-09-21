// Operator preservation policy.
//
// This is a non-authoritative recommendation layer. It does not diagnose,
// override operator intent, grant authority, or mutate external systems.
// It converts already-derived agency/friction state into bounded actions that
// preserve context and executable choice.

import type { OperatorAgencyStanding } from "./operator-agency";
import type { OperatorFrictionSummary } from "./operator-friction";

export type OperatorActionPressure =
  | "essential"
  | "optional"
  | "repetitive"
  | "cost-increasing"
  | "irreversible";

export type PreservationAction =
  | "preserve-context"
  | "avoid-repetition"
  | "surface-responsible-owner"
  | "restore-executable-options"
  | "defer-nonessential"
  | "require-explicit-confirmation"
  | "continue";

export interface PreservationRecommendation {
  standing: OperatorAgencyStanding;
  pressure: OperatorActionPressure;
  actions: PreservationAction[];
  reasonCodes: string[];
  authoritative: false;
}

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

export function recommendOperatorPreservation(input: {
  standing: OperatorAgencyStanding;
  pressure: OperatorActionPressure;
  friction: OperatorFrictionSummary;
}): PreservationRecommendation {
  const { standing, pressure, friction } = input;
  const actions: PreservationAction[] = [];
  const reasonCodes: string[] = [];

  if (friction.contextReconstructions > 0) {
    actions.push("preserve-context", "avoid-repetition");
    reasonCodes.push("context-reconstruction-observed");
  }

  if (friction.failedHandoffs > 0 || friction.unreachableOwners > 0) {
    actions.push("surface-responsible-owner");
    reasonCodes.push("handoff-or-owner-friction-observed");
  }

  if (friction.repeatedDeadEnds > 0 || friction.irreversibleOnlyChoices > 0) {
    actions.push("restore-executable-options");
    reasonCodes.push("option-collapse-friction-observed");
  }

  if (pressure === "repetitive") {
    actions.push("avoid-repetition");
    reasonCodes.push("repetitive-pressure");
  }

  if (
    pressure === "cost-increasing" ||
    pressure === "irreversible" ||
    friction.mandatoryCostIncreases > 0 ||
    friction.irreversibleOnlyChoices > 0
  ) {
    actions.push("require-explicit-confirmation");
    reasonCodes.push("cost-or-irreversibility-boundary");
  }

  if (
    (standing === "constrained" || standing === "preservation-required") &&
    (pressure === "optional" || pressure === "repetitive")
  ) {
    actions.push("defer-nonessential");
    reasonCodes.push("nonessential-work-yields-to-agency-preservation");
  }

  if (
    standing === "constrained" ||
    standing === "preservation-required"
  ) {
    actions.push("preserve-context", "restore-executable-options");
    reasonCodes.push("agency-preservation-standing");
  }

  if (actions.length === 0 || pressure === "essential") {
    actions.push("continue");
    reasonCodes.push("no-authority-to-stop-essential-work");
  }

  return {
    standing,
    pressure,
    actions: unique(actions),
    reasonCodes: unique(reasonCodes),
    authoritative: false,
  };
}
