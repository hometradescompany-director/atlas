import type { ProvenanceRef } from "./types";
import type { LibraryPattern } from "./library";

export type PatternTransferScope =
  | "local"
  | "upstream"
  | "lateral"
  | "organization";

export type PatternTransferStanding =
  | "observed"
  | "candidate"
  | "accepted"
  | "rejected"
  | "superseded";

export interface PatternTransferAssessment {
  readonly id: string;
  readonly patternId: string;
  readonly sourceSoftwareId: string;
  readonly sourceRepositoryRef: string;
  readonly targetScope: PatternTransferScope;
  readonly targetSoftwareIds: readonly string[];
  readonly rationale: string;
  readonly evidenceRefs: readonly string[];
  readonly verificationRefs: readonly string[];
  readonly provenance: readonly ProvenanceRef[];
  readonly standing: PatternTransferStanding;
  readonly reviewedByRole?: string;
  readonly reviewedAt?: string;
  readonly supersedes?: string;
}

export interface PatternTransferViolation {
  readonly subject: string;
  readonly rule: string;
  readonly detail: string;
}

export function validatePatternTransfers(
  transfers: readonly PatternTransferAssessment[],
  patterns: readonly LibraryPattern[],
): readonly PatternTransferViolation[] {
  const violations: PatternTransferViolation[] = [];
  const patternIds = new Set(patterns.map((p) => p.id));
  const transferIds = new Set<string>();

  const fail = (subject: string, rule: string, detail: string) =>
    violations.push({ subject, rule, detail });

  for (const t of transfers) {
    if (transferIds.has(t.id)) fail(t.id, "identity", "Duplicate transfer assessment id.");
    transferIds.add(t.id);

    if (!patternIds.has(t.patternId)) {
      fail(t.id, "pattern-reference", `Unknown pattern "${t.patternId}".`);
    }
    if (!t.sourceSoftwareId.trim()) fail(t.id, "source", "Source software identity is required.");
    if (!t.sourceRepositoryRef.trim()) fail(t.id, "source", "Source repository reference is required.");
    if (!t.rationale.trim()) fail(t.id, "rationale", "Transfer rationale is required.");
    if (t.evidenceRefs.length === 0) fail(t.id, "evidence", "Transfer assessment requires source evidence.");
    if (t.provenance.length === 0) fail(t.id, "provenance", "Transfer assessment requires provenance.");

    if (t.targetScope === "local" && t.targetSoftwareIds.length > 0) {
      fail(t.id, "scope", "Local patterns must not declare external targets.");
    }
    if (t.targetScope !== "local" && t.targetSoftwareIds.length === 0) {
      fail(t.id, "scope", "Non-local transfer requires at least one target software identity.");
    }

    if (t.standing === "accepted") {
      if (t.verificationRefs.length === 0) {
        fail(t.id, "verification", "Accepted transfer requires verification evidence.");
      }
      if (!t.reviewedByRole?.trim() || !t.reviewedAt?.trim()) {
        fail(t.id, "authority", "Accepted transfer requires an attributable steward review.");
      }
    }

    if (t.standing === "superseded" && !t.supersedes) {
      fail(t.id, "supersession", "Superseded transfer must name the transfer it supersedes.");
    }
    if (t.supersedes && !transfers.some((x) => x.id === t.supersedes)) {
      fail(t.id, "supersession", `Unknown superseded transfer "${t.supersedes}".`);
    }
    if (t.supersedes === t.id) {
      fail(t.id, "supersession", "A transfer cannot supersede itself.");
    }
  }

  return violations;
}

export function transferCandidatesForPattern(
  patternId: string,
  transfers: readonly PatternTransferAssessment[],
): readonly PatternTransferAssessment[] {
  return transfers.filter((t) => t.patternId === patternId);
}

export function acceptedTransfers(
  transfers: readonly PatternTransferAssessment[],
): readonly PatternTransferAssessment[] {
  return transfers.filter((t) => t.standing === "accepted");
}

export function proposedTargets(
  transfer: PatternTransferAssessment,
): readonly string[] {
  return transfer.targetScope === "local" ? [] : transfer.targetSoftwareIds;
}
