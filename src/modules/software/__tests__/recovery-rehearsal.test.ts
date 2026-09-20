import { describe, expect, it } from "vitest";
import {
  ATLAS_SOURCE_RECOVERY_STANDING_2026_09_20,
  RECOVERY_REHEARSAL_CONTRACT,
  evaluateRecoveryRehearsal,
  type RecoveryRehearsalInput,
  type RecoveryStage,
  type RecoveryStageEvidence,
} from "../recovery-rehearsal";

const stage = (
  stage: RecoveryStage,
  standing: RecoveryStageEvidence["standing"] = "observed",
): RecoveryStageEvidence => ({
  stage,
  standing,
  refs: [`receipt:${stage}`],
  note: `${stage} receipt`,
});

const sourceOnly = (
  over: Partial<RecoveryRehearsalInput> = {},
): RecoveryRehearsalInput => ({
  rehearsalId: "rr-1",
  scope: "source_only",
  target: "atlas",
  sourceCommit: "abc123",
  sourceTreeDigest: "tree123",
  startedAt: "2026-09-20T06:00:00Z",
  completedAt: "2026-09-20T06:05:00Z",
  isolatedEnvironmentRef: "scratch:rr-1",
  custodySeparationRef: "mirror:independent-source",
  provenanceRefs: ["prov:rr-1"],
  stages: [
    stage("source_custody"),
    stage("isolated_checkout"),
    stage("dependency_restore"),
    stage("build"),
    stage("tests"),
    stage("cleanup"),
  ],
  ...over,
});

describe("recovery rehearsal", () => {
  it("proves only a complete evidenced isolated source recovery", () => {
    const result = evaluateRecoveryRehearsal(sourceOnly());
    expect(result.contract).toBe(RECOVERY_REHEARSAL_CONTRACT);
    expect(result.standing).toBe("proven");
    expect(result.gaps).toEqual([]);
  });

  it("does not confuse source custody with recovery", () => {
    const result = evaluateRecoveryRehearsal(
      sourceOnly({
        isolatedEnvironmentRef: null,
        completedAt: null,
        stages: [stage("source_custody")],
      }),
    );

    expect(result.standing).toBe("partial");
    expect(result.missingStages).toContain("isolated_checkout");
    expect(result.missingStages).toContain("build");
    expect(result.gaps.join(" ")).toContain("isolated");
  });

  it("makes an executed failed stage a failed rehearsal", () => {
    const result = evaluateRecoveryRehearsal(
      sourceOnly({
        stages: [
          stage("source_custody"),
          stage("isolated_checkout"),
          stage("dependency_restore"),
          stage("build", "failed"),
          stage("tests", "unknown"),
          stage("cleanup"),
        ],
      }),
    );

    expect(result.standing).toBe("failed");
    expect(result.failedStages).toEqual(["build"]);
    expect(result.unknownStages).toEqual(["tests"]);
  });

  it("requires full-system data and startup recovery separately from source restore", () => {
    const source = sourceOnly();
    const result = evaluateRecoveryRehearsal({
      ...source,
      scope: "full_system",
      stages: source.stages,
    });

    expect(result.standing).toBe("partial");
    expect(result.missingStages).toEqual([
      "database_restore",
      "object_restore",
      "secrets_rebind",
      "startup",
    ]);
  });

  it("does not call the 2026-09-20 GitHub source observation a recovery rehearsal", () => {
    expect(ATLAS_SOURCE_RECOVERY_STANDING_2026_09_20.standing).toBe("partial");
    expect(ATLAS_SOURCE_RECOVERY_STANDING_2026_09_20.unknownStages).toContain(
      "isolated_checkout",
    );
    expect(ATLAS_SOURCE_RECOVERY_STANDING_2026_09_20.unknownStages).toContain(
      "build",
    );
    expect(ATLAS_SOURCE_RECOVERY_STANDING_2026_09_20.unknownStages).toContain(
      "tests",
    );
  });
});
