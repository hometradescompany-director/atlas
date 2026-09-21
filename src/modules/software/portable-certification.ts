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
  readonly duplicatePhaseIds: readonly CertificationPhaseId[];
  readonly malformedPhaseIds: readonly CertificationPhaseId[];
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

function hasExecutedReceiptEvidence(phase: CertificationPhaseReceipt): boolean {
  if (phase.status !== "passed" && phase.status !== "failed") return false;
  if (!phase.command.trim()) return false;
  if (!phase.startedAt || !phase.completedAt) return false;
  if (phase.durationMs === null || phase.durationMs < 0) return false;
  if (phase.exitCode === null) return false;
  if (phase.status === "passed") return phase.exitCode === 0;
  return phase.exitCode !== 0;
}

/**
 * Fail-closed interpretation of one portable certification run.
 *
 * "passed" requires exactly one well-formed receipt for every required phase,
 * with every required phase having actually executed and passed.
 *
 * Duplicate or malformed evidence remains incomplete rather than being promoted
 * into proof. Provider/runner/tool absence remains "unavailable", not a code
 * failure.
 */
export function evaluatePortableCertification(
  phases: readonly CertificationPhaseReceipt[],
): PortableCertificationEvaluation {
  const grouped = new Map<
    CertificationPhaseId,
    CertificationPhaseReceipt[]
  >();

  for (const phase of phases) {
    const current = grouped.get(phase.id) ?? [];
    current.push(phase);
    grouped.set(phase.id, current);
  }

  const missing = REQUIRED_CERTIFICATION_PHASES.filter(
    (id) => !grouped.has(id),
  );
  const duplicatePhaseIds = REQUIRED_CERTIFICATION_PHASES.filter(
    (id) => (grouped.get(id)?.length ?? 0) > 1,
  );

  const soleReceipt = (id: CertificationPhaseId) => {
    const receipts = grouped.get(id);
    return receipts?.length === 1 ? receipts[0] : undefined;
  };

  const malformedPhaseIds = REQUIRED_CERTIFICATION_PHASES.filter((id) => {
    const phase = soleReceipt(id);
    if (!phase) return false;
    if (phase.status !== "passed" && phase.status !== "failed") return false;
    return !hasExecutedReceiptEvidence(phase);
  });

  const failedPhaseIds = REQUIRED_CERTIFICATION_PHASES.filter((id) => {
    const phase = soleReceipt(id);
    return (
      phase?.status === "failed" &&
      hasExecutedReceiptEvidence(phase)
    );
  });
  const unavailablePhaseIds = REQUIRED_CERTIFICATION_PHASES.filter(
    (id) => soleReceipt(id)?.status === "unavailable",
  );
  const skippedPhaseIds = REQUIRED_CERTIFICATION_PHASES.filter(
    (id) => soleReceipt(id)?.status === "skipped",
  );

  const gaps: string[] = [];
  if (missing.length > 0) {
    gaps.push(`Missing phase receipts: ${missing.join(", ")}.`);
  }
  if (duplicatePhaseIds.length > 0) {
    gaps.push(
      `Duplicate phase receipts are not valid proof: ${duplicatePhaseIds.join(", ")}.`,
    );
  }
  if (malformedPhaseIds.length > 0) {
    gaps.push(
      `Executed-status receipts lack attributable execution evidence: ${malformedPhaseIds.join(", ")}.`,
    );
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
    duplicatePhaseIds.length > 0 ||
    malformedPhaseIds.length > 0 ||
    skippedPhaseIds.length > 0 ||
    REQUIRED_CERTIFICATION_PHASES.some(
      (id) => soleReceipt(id)?.status !== "passed",
    )
  ) {
    standing = "incomplete";
  } else {
    standing = "passed";
  }

  return {
    contract: ATLAS_PORTABLE_CERTIFICATION_CONTRACT,
    standing,
    executed: REQUIRED_CERTIFICATION_PHASES.some((id) => {
      const phase = soleReceipt(id);
      return phase ? hasExecutedReceiptEvidence(phase) : false;
    }),
    failedPhaseIds,
    unavailablePhaseIds,
    skippedPhaseIds,
    duplicatePhaseIds,
    malformedPhaseIds,
    gaps,
  };
}
