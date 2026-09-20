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

function byStage(
  input: RecoveryRehearsalInput,
): ReadonlyMap<RecoveryStage, RecoveryStageEvidence> {
  const out = new Map<RecoveryStage, RecoveryStageEvidence>();
  for (const evidence of input.stages) {
    if (!out.has(evidence.stage)) out.set(evidence.stage, evidence);
  }
  return out;
}

/**
 * Pure fail-closed evaluation.
 *
 * "proven" means every required stage is either observed or explicitly not
 * applicable, the rehearsal ran in an isolated environment, source custody is
 * separated, and provenance is present. It does not mean production is safe to
 * mutate or that future recovery will necessarily succeed.
 */
export function evaluateRecoveryRehearsal(
  input: RecoveryRehearsalInput,
): RecoveryRehearsalResult {
  const required = requiredStages(input.scope);
  const observed = byStage(input);
  const missingStages = required.filter((stage) => !observed.has(stage));
  const failedStages = required.filter(
    (stage) => observed.get(stage)?.standing === "failed",
  );
  const unknownStages = required.filter(
    (stage) => observed.get(stage)?.standing === "unknown",
  );

  const gaps: string[] = [];

  if (!input.rehearsalId.trim()) gaps.push("rehearsalId is missing.");
  if (!input.target.trim()) gaps.push("Recovery target is missing.");
  if (!input.sourceCommit.trim()) gaps.push("Source commit identity is missing.");
  if (!input.startedAt) gaps.push("Rehearsal start time is unknown.");
  if (!input.completedAt) gaps.push("Rehearsal completion time is unknown.");
  if (!input.isolatedEnvironmentRef) {
    gaps.push("No isolated restore environment is evidenced.");
  }
  if (!input.custodySeparationRef) {
    gaps.push("Source custody separation from the editing/runtime surface is unproven.");
  }
  if (input.provenanceRefs.length === 0) {
    gaps.push("No provenance references are attached to the rehearsal.");
  }
  if (missingStages.length > 0) {
    gaps.push(`Missing required stages: ${missingStages.join(", ")}.`);
  }
  if (unknownStages.length > 0) {
    gaps.push(`Unresolved required stages: ${unknownStages.join(", ")}.`);
  }

  const refs = [
    ...new Set([
      ...input.provenanceRefs,
      ...input.stages.flatMap((stage) => stage.refs),
      ...(input.custodySeparationRef ? [input.custodySeparationRef] : []),
    ]),
  ];

  let standing: RecoveryRehearsalStanding;
  if (failedStages.length > 0) {
    standing = "failed";
  } else if (
    gaps.length === 0 &&
    required.every((stage) => {
      const state = observed.get(stage)?.standing;
      return state === "observed" || state === "not_applicable";
    })
  ) {
    standing = "proven";
  } else {
    const positiveStages = required.filter(
      (stage) => observed.get(stage)?.standing === "observed",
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
  startedAt: "2026-09-20T06:00:00Z",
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
