// Atlas portable certification - pure evaluation of an execution receipt.
//
// This module owns no test result, release state, or provider truth. It evaluates
// supplied phase receipts so a declared command can never masquerade as an
// executed proof and a missing runner can never masquerade as failed code.

export const ATLAS_PORTABLE_CERTIFICATION_CONTRACT =
  "AtlasPortableCertification/v1" as const;

export type CertificationPhaseId =
  | "clean_checkout"
  | "locked_dependencies"
  | "witnessed_transition"
  | "htc_boundary"
  | "v2_readiness"
  | "metropolis_gate"
  | "diamond"
  | "federation"
  | "protected_migrations"
  | "full_suite"
  | "production_build";

export type CertificationPhaseStatus =
  | "passed"
  | "failed"
  | "unavailable"
  | "skipped";

export interface CertificationPhaseReceipt {
  readonly id: CertificationPhaseId;
  readonly status: CertificationPhaseStatus;
  readonly command: string;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  readonly durationMs: number | null;
  readonly exitCode: number | null;
  readonly reason: string | null;
}

export type PortableCertificationStanding =
  | "passed"
  | "failed"
  | "unavailable"
  | "incomplete";

export interface PortableCertificationEvaluation {
  readonly contract: typeof ATLAS_PORTABLE_CERTIFICATION_CONTRACT;
  readonly standing: PortableCertificationStanding;
  readonly executed: boolean;
  readonly failedPhaseIds: readonly CertificationPhaseId[];
  readonly unavailablePhaseIds: readonly CertificationPhaseId[];
  readonly skippedPhaseIds: readonly CertificationPhaseId[];
  readonly gaps: readonly string[];
}

export const REQUIRED_CERTIFICATION_PHASES: readonly CertificationPhaseId[] = [
  "clean_checkout",
  "locked_dependencies",
  "witnessed_transition",
  "htc_boundary",
  "v2_readiness",
  "metropolis_gate",
  "diamond",
  "federation",
  "protected_migrations",
  "full_suite",
  "production_build",
] as const;

/**
 * Fail-closed interpretation of one portable certification run.
 *
 * "passed" requires every required phase to have actually executed and passed.
 * A provider/runner/tool absence is "unavailable", not a code failure.
 */
export function evaluatePortableCertification(
  phases: readonly CertificationPhaseReceipt[],
): PortableCertificationEvaluation {
  const byId = new Map<CertificationPhaseId, CertificationPhaseReceipt>();

  for (const phase of phases) {
    if (!byId.has(phase.id)) byId.set(phase.id, phase);
  }

  const missing = REQUIRED_CERTIFICATION_PHASES.filter((id) => !byId.has(id));
  const failedPhaseIds = REQUIRED_CERTIFICATION_PHASES.filter(
    (id) => byId.get(id)?.status === "failed",
  );
  const unavailablePhaseIds = REQUIRED_CERTIFICATION_PHASES.filter(
    (id) => byId.get(id)?.status === "unavailable",
  );
  const skippedPhaseIds = REQUIRED_CERTIFICATION_PHASES.filter(
    (id) => byId.get(id)?.status === "skipped",
  );

  const gaps: string[] = [];
  if (missing.length > 0) {
    gaps.push(`Missing phase receipts: ${missing.join(", ")}.`);
  }
  if (unavailablePhaseIds.length > 0) {
    gaps.push(
      `Execution unavailable for: ${unavailablePhaseIds.join(", ")}.`,
    );
  }
  if (skippedPhaseIds.length > 0) {
    gaps.push(`Skipped phases: ${skippedPhaseIds.join(", ")}.`);
  }

  let standing: PortableCertificationStanding;
  if (failedPhaseIds.length > 0) {
    standing = "failed";
  } else if (unavailablePhaseIds.length > 0) {
    standing = "unavailable";
  } else if (
    missing.length > 0 ||
    skippedPhaseIds.length > 0 ||
    REQUIRED_CERTIFICATION_PHASES.some(
      (id) => byId.get(id)?.status !== "passed",
    )
  ) {
    standing = "incomplete";
  } else {
    standing = "passed";
  }

  return {
    contract: ATLAS_PORTABLE_CERTIFICATION_CONTRACT,
    standing,
    executed: phases.some(
      (phase) => phase.status === "passed" || phase.status === "failed",
    ),
    failedPhaseIds,
    unavailablePhaseIds,
    skippedPhaseIds,
    gaps,
  };
}
