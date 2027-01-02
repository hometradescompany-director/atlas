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
    expect(result.duplicateStages).toEqual([]);
    expect(result.malformedStages).toEqual([]);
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

  it("does not silently keep the first duplicate stage", () => {
    const input = sourceOnly();
    const result = evaluateRecoveryRehearsal({
      ...input,
      stages: [...input.stages, stage("build")],
    });

    expect(result.standing).toBe("partial");
    expect(result.duplicateStages).toEqual(["build"]);
    expect(result.gaps.join(" ")).toContain("Duplicate required stages");
  });

  it("preserves evidenced failures and marks duplicates unresolved in either order", () => {
    const completeStages = sourceOnly().stages;
    const failedBuild = stage("build", "failed");
    for (const stages of [
      [...completeStages, failedBuild],
      [failedBuild, ...completeStages],
    ]) {
      const result = evaluateRecoveryRehearsal(sourceOnly({ stages }));
      expect(result.standing).toBe("failed");
      expect(result.failedStages).toContain("build");
      expect(result.unknownStages).toContain("build");
      expect(result.gaps).toContain("Duplicate required stages: build.");
    }
  });

  it("does not treat a malformed duplicate failure as evidence of failure", () => {
    const completeStages = sourceOnly().stages;
    const failedBuild = { ...stage("build", "failed"), refs: [] };
    for (const stages of [
      [...completeStages, failedBuild],
      [failedBuild, ...completeStages],
    ]) {
      const result = evaluateRecoveryRehearsal(sourceOnly({ stages }));
      expect(result.standing).toBe("partial");
      expect(result.failedStages).toEqual([]);
      expect(result.duplicateStages).toEqual(["build"]);
      expect(result.malformedStages).toEqual(["build"]);
      expect(result.unknownStages).toContain("build");
    }
  });

  it("does not promote an unevidenced failed label into failure evidence", () => {
    const input = sourceOnly();
    const result = evaluateRecoveryRehearsal({
      ...input,
      stages: input.stages.map((item) =>
        item.stage === "build"
          ? { ...item, standing: "failed" as const, refs: [] }
          : item,
      ),
    });

    expect(result.standing).toBe("partial");
    expect(result.failedStages).toEqual([]);
    expect(result.malformedStages).toEqual(["build"]);
  });

  it("requires attributable source identity and ordered timestamps", () => {
    const result = evaluateRecoveryRehearsal(
      sourceOnly({
        sourceTreeDigest: null,
        startedAt: "not-a-date",
        completedAt: "2026-09-20T05:00:00Z",
      }),
    );

    expect(result.standing).toBe("partial");
    expect(result.gaps).toContain("Source tree identity is missing.");
    expect(result.gaps).toContain(
      "Rehearsal start time is invalid.",
    );
  });

  it("rejects completion timestamps that precede the start", () => {
    const result = evaluateRecoveryRehearsal(
      sourceOnly({
        startedAt: "2026-09-20T06:05:00Z",
        completedAt: "2026-09-20T06:00:00Z",
      }),
    );

    expect(result.standing).toBe("partial");
    expect(result.gaps).toContain(
      "Rehearsal completion precedes its start time.",
    );
  });

  it("rejects malformed completion timestamps", () => {
    const result = evaluateRecoveryRehearsal(sourceOnly({ completedAt: "not-a-date" }));
    expect(result.standing).toBe("partial");
    expect(result.gaps).toContain("Rehearsal completion time is invalid.");
  });

  it("rejects blank isolation, custody, and provenance references", () => {
    const result = evaluateRecoveryRehearsal(
      sourceOnly({
        isolatedEnvironmentRef: " ",
        custodySeparationRef: " ",
        provenanceRefs: [" "],
      }),
    );

    expect(result.standing).toBe("partial");
    expect(result.gaps).toContain("No isolated restore environment is evidenced.");
    expect(result.gaps).toContain(
      "Source custody separation from the editing/runtime surface is unproven.",
    );
    expect(result.gaps).toContain("No provenance references are attached to the rehearsal.");
    expect(result.evidenceRefs).not.toContain(" ");
  });

  it("requires a nonblank evidence reference for every observed required stage", () => {
    const result = evaluateRecoveryRehearsal(
      sourceOnly({
        stages: sourceOnly().stages.map((receipt) => ({
          ...receipt,
          refs: [],
          note: "",
        })),
      }),
    );

    expect(result.standing).toBe("unknown");
    expect(result.gaps).toContain(
      "Observed required stages lack evidence references: source_custody, isolated_checkout, dependency_restore, build, tests, cleanup.",
    );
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

  it("requires applicability evidence for each full-system recovery exemption", () => {
    const source = sourceOnly();
    const exemptStages: RecoveryStage[] = ["database_restore", "object_restore", "secrets_rebind"];
    const stages = [
      ...source.stages,
      ...exemptStages.map((name) => stage(name, "not_applicable")),
      stage("startup"),
    ];

    const valid = evaluateRecoveryRehearsal({ ...source, scope: "full_system", stages });
    expect(valid.standing).toBe("proven");
    expect(valid.malformedStages).toEqual([]);

    for (const name of exemptStages) {
      for (const refs of [[], [" "], ["receipt:applicability", " "]]) {
        const result = evaluateRecoveryRehearsal({
          ...source,
          scope: "full_system",
          stages: stages.map((item) => (item.stage === name ? { ...item, refs } : item)),
        });
        expect(result.standing).toBe("partial");
        expect(result.malformedStages).toEqual([name]);
        expect(result.gaps).toContain(`Malformed required stage evidence: ${name}.`);
      }
    }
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
