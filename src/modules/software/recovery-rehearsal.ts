// Atlas V2 recovery rehearsal - read-only evidence projection.
//
// This module turns "we have a repo / backup" into a falsifiable recovery
// statement. It restores nothing and grants no infrastructure authority.
//
// V2 rule: custody is not recovery. A matching commit id, backup object, or
// provider status can support a rehearsal but cannot replace one.

export const RECOVERY_REHEARSAL_CONTRACT = "RecoveryRehearsal/v1" as const;

export type RecoveryScope = "source_only" | "full_system";

export type RecoveryStage =
  | "source_custody"
  | "isolated_checkout"
  | "dependency_restore"
  | "build"
  | "tests"
  | "database_restore"
  | "object_restore"
  | "secrets_rebind"
  | "startup"
  | "cleanup";

export type RecoveryEvidenceStanding =
  | "observed"
  | "failed"
  | "unknown"
  | "not_applicable";

export interface RecoveryStageEvidence {
  readonly stage: RecoveryStage;
  readonly standing: RecoveryEvidenceStanding;
  readonly refs: readonly string[];
  readonly note: string;
}

export interface RecoveryRehearsalInput {
  readonly rehearsalId: string;
  readonly scope: RecoveryScope;
  readonly target: string;
  readonly sourceCommit: string;
  readonly sourceTreeDigest: string | null;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  readonly isolatedEnvironmentRef: string | null;
  readonly stages: readonly RecoveryStageEvidence[];
  /**
   * Evidence that the recovery source is distinct from the editing/runtime
   * surface being recovered. Distinct provider is useful evidence, but not a
   * substitute for restoring from it.
   */
  readonly custodySeparationRef: string | null;
  readonly provenanceRefs: readonly string[];
}

export type RecoveryRehearsalStanding =
  | "proven"
  | "partial"
  | "failed"
  | "unknown";

export interface RecoveryRehearsalResult {
  readonly contract: typeof RECOVERY_REHEARSAL_CONTRACT;
  readonly rehearsalId: string;
  readonly scope: RecoveryScope;
  readonly standing: RecoveryRehearsalStanding;
  readonly requiredStages: readonly RecoveryStage[];
  readonly missingStages: readonly RecoveryStage[];
  readonly duplicateStages: readonly RecoveryStage[];
  readonly malformedStages: readonly RecoveryStage[];
  readonly failedStages: readonly RecoveryStage[];
  readonly unknownStages: readonly RecoveryStage[];
  readonly evidenceRefs: readonly string[];
  readonly gaps: readonly string[];
}

const SOURCE_ONLY_STAGES: readonly RecoveryStage[] = [
  "source_custody",
  "isolated_checkout",
  "dependency_restore",
  "build",
  "tests",
  "cleanup",
];

const FULL_SYSTEM_STAGES: readonly RecoveryStage[] = [
  ...SOURCE_ONLY_STAGES.slice(0, -1),
  "database_restore",
  "object_restore",
  "secrets_rebind",
  "startup",
  "cleanup",
];

function requiredStages(scope: RecoveryScope): readonly RecoveryStage[] {
  return scope === "source_only" ? SOURCE_ONLY_STAGES : FULL_SYSTEM_STAGES;
}

function stagesById(
  input: RecoveryRehearsalInput,
): ReadonlyMap<RecoveryStage, readonly RecoveryStageEvidence[]> {
  const out = new Map<RecoveryStage, RecoveryStageEvidence[]>();
  for (const evidence of input.stages) {
    const current = out.get(evidence.stage) ?? [];
    current.push(evidence);
    out.set(evidence.stage, current);
  }
  return out;
}

function isTimestamp(value: string | null): value is string {
  return value !== null && Number.isFinite(Date.parse(value));
}

function isWellFormedStageEvidence(
  evidence: RecoveryStageEvidence,
  input: RecoveryRehearsalInput,
): boolean {
  if (!evidence.note.trim()) return false;
  if (evidence.refs.some((ref) => !ref.trim())) return false;

  if (
    (evidence.standing === "observed" || evidence.standing === "failed") &&
    evidence.refs.length === 0
  ) {
    return false;
  }

  if (evidence.standing !== "not_applicable") return true;

  if (
    evidence.stage === "database_restore" ||
    evidence.stage === "object_restore" ||
    evidence.stage === "secrets_rebind"
  ) {
    return evidence.refs.length > 0;
  }

  return evidence.stage === "cleanup" && !input.isolatedEnvironmentRef?.trim();
}

/**
 * Pure fail-closed evaluation.
 *
 * "proven" means every required stage has exactly one well-formed receipt and
 * is either observed or narrowly not applicable, the rehearsal ran in an
 * isolated environment, source custody is separated, and provenance is
 * present. It does not mean production is safe to mutate or that future
 * recovery will necessarily succeed.
 */
export function evaluateRecoveryRehearsal(
  input: RecoveryRehearsalInput,
): RecoveryRehearsalResult {
  const required = requiredStages(input.scope);
  const grouped = stagesById(input);
  const missingStages = required.filter(
    (stage) => (grouped.get(stage)?.length ?? 0) === 0,
  );
  const duplicateStages = required.filter(
    (stage) => (grouped.get(stage)?.length ?? 0) > 1,
  );
  const soleStage = (stage: RecoveryStage) => {
    const evidence = grouped.get(stage);
    return evidence?.length === 1 ? evidence[0] : undefined;
  };
  const malformedStages = required.filter((stage) =>
    grouped.get(stage)?.some((evidence) => !isWellFormedStageEvidence(evidence, input)),
  );
  const failedStages = required.filter(
    (stage) => grouped.get(stage)?.some(
      (evidence) => evidence.standing === "failed" && isWellFormedStageEvidence(evidence, input),
    ),
  );
  const unknownStages = required.filter(
    (stage) => duplicateStages.includes(stage) || grouped.get(stage)?.some(
      (evidence) => evidence.standing === "unknown" && isWellFormedStageEvidence(evidence, input),
    ),
  );

  const gaps: string[] = [];

  if (!input.rehearsalId.trim()) gaps.push("rehearsalId is missing.");
  if (!input.target.trim()) gaps.push("Recovery target is missing.");
  if (!input.sourceCommit.trim()) gaps.push("Source commit identity is missing.");
  if (!input.sourceTreeDigest?.trim()) {
    gaps.push("Source tree identity is missing.");
  }
  if (!input.startedAt) gaps.push("Rehearsal start time is unknown.");
  else if (!isTimestamp(input.startedAt)) gaps.push("Rehearsal start time is invalid.");
  if (!input.completedAt) gaps.push("Rehearsal completion time is unknown.");
  else if (!isTimestamp(input.completedAt)) gaps.push("Rehearsal completion time is invalid.");
  if (
    isTimestamp(input.startedAt) &&
    isTimestamp(input.completedAt) &&
    Date.parse(input.completedAt) < Date.parse(input.startedAt)
  ) {
    gaps.push("Rehearsal completion precedes its start time.");
  }
  if (!input.isolatedEnvironmentRef?.trim()) {
    gaps.push("No isolated restore environment is evidenced.");
  }
  if (!input.custodySeparationRef?.trim()) {
    gaps.push("Source custody separation from the editing/runtime surface is unproven.");
  }
  if (!input.provenanceRefs.some((ref) => ref.trim())) {
    gaps.push("No provenance references are attached to the rehearsal.");
  }
  const unreferencedObservedStages = required.filter((stage) =>
    grouped.get(stage)?.some(
      (evidence) => evidence.standing === "observed" && !evidence.refs.some((ref) => ref.trim()),
    ),
  );
  if (unreferencedObservedStages.length > 0) {
    gaps.push(
      `Observed required stages lack evidence references: ${unreferencedObservedStages.join(", ")}.`,
    );
  }
  if (missingStages.length > 0) {
    gaps.push(`Missing required stages: ${missingStages.join(", ")}.`);
  }
  if (duplicateStages.length > 0) {
    gaps.push(`Duplicate required stages: ${duplicateStages.join(", ")}.`);
  }
  if (malformedStages.length > 0) {
    gaps.push(
      `Malformed required stage evidence: ${malformedStages.join(", ")}.`,
    );
  }
  if (unknownStages.length > 0) {
    gaps.push(`Unresolved required stages: ${unknownStages.join(", ")}.`);
  }

  const refs = [
    ...new Set([
      ...input.provenanceRefs,
      ...input.stages.flatMap((stage) => stage.refs),
      ...(input.custodySeparationRef ? [input.custodySeparationRef] : []),
    ].filter((ref) => ref.trim())),
  ];

  let standing: RecoveryRehearsalStanding;
  if (failedStages.length > 0) {
    standing = "failed";
  } else if (
    gaps.length === 0 &&
    required.every((stage) => {
      const state = soleStage(stage)?.standing;
      return state === "observed" || state === "not_applicable";
    })
  ) {
    standing = "proven";
  } else {
    const positiveStages = required.filter(
      (stage) => {
        const evidence = soleStage(stage);
        return (
          evidence?.standing === "observed" &&
          isWellFormedStageEvidence(evidence, input)
        );
      },
    ).length;
    standing = positiveStages > 0 ? "partial" : "unknown";
  }

  return {
    contract: RECOVERY_REHEARSAL_CONTRACT,
    rehearsalId: input.rehearsalId,
    scope: input.scope,
    standing,
    requiredStages: required,
    missingStages,
    duplicateStages,
    malformedStages,
    failedStages,
    unknownStages,
    evidenceRefs: refs,
    gaps,
  };
}

/**
 * A dated repository observation, not a restore receipt.
 *
 * On 2026-09-20 the connected GitHub surface could read Atlas main at
 * e71ecfa..., including source files and workflow declarations. That proves
 * source accessibility at that instant. It does not prove an isolated checkout,
 * dependency restore, build, tests, data restore, or disaster recovery.
 */
export const ATLAS_SOURCE_RECOVERY_OBSERVATION_2026_09_20: RecoveryRehearsalInput = {
  rehearsalId: "atlas-source-observation-2026-09-20",
  scope: "source_only",
  target: "hometradescompany-director/atlas",
  sourceCommit: "e71ecfa24818bdf7b02f1ec8c991617b1680baa0",
  sourceTreeDigest: null,
  startedAt: null,
  completedAt: null,
  isolatedEnvironmentRef: null,
  custodySeparationRef: null,
  provenanceRefs: [
    "GitHub connector: hometradescompany-director/atlas main@e71ecfa24818bdf7b02f1ec8c991617b1680baa0",
    "src/modules/software/custody-observations.ts",
    "src/modules/software/self-hosting-assessment.ts",
  ],
  stages: [
    {
      stage: "source_custody",
      standing: "observed",
      refs: [
        "git:hometradescompany-director/atlas@e71ecfa24818bdf7b02f1ec8c991617b1680baa0",
      ],
      note:
        "Source files were readable from the connected GitHub repository at this commit.",
    },
    {
      stage: "isolated_checkout",
      standing: "unknown",
      refs: [],
      note: "No independent checkout/restore was executed in this observation.",
    },
    {
      stage: "dependency_restore",
      standing: "unknown",
      refs: ["bun.lock"],
      note: "A lockfile exists, but dependencies were not restored in an isolated recovery environment.",
    },
    {
      stage: "build",
      standing: "unknown",
      refs: ["package.json#scripts.build"],
      note: "Build command exists; no successful recovery build was observed.",
    },
    {
      stage: "tests",
      standing: "unknown",
      refs: [".github/workflows/full-suite-certification.yml"],
      note:
        "Verification commands exist. Recent hosted workflow jobs ended without normal step/log evidence, so no test execution is promoted here.",
    },
    {
      stage: "cleanup",
      standing: "not_applicable",
      refs: [],
      note: "No recovery environment was created, therefore no cleanup mutation existed.",
    },
  ],
};

export const ATLAS_SOURCE_RECOVERY_STANDING_2026_09_20 =
  evaluateRecoveryRehearsal(ATLAS_SOURCE_RECOVERY_OBSERVATION_2026_09_20);
