import { describe, expect, it } from "vitest";
import {
  ATLAS_PORTABLE_CERTIFICATION_CONTRACT,
  REQUIRED_CERTIFICATION_PHASES,
  evaluatePortableCertification,
  type CertificationPhaseReceipt,
  type CertificationPhaseStatus,
} from "../portable-certification";

const phase = (
  id: CertificationPhaseReceipt["id"],
  status: CertificationPhaseStatus = "passed",
): CertificationPhaseReceipt => ({
  id,
  status,
  command: `cmd:${id}`,
  startedAt: status === "skipped" ? null : "2026-09-21T00:00:00.000Z",
  completedAt: status === "skipped" ? null : "2026-09-21T00:00:01.000Z",
  durationMs: status === "skipped" ? null : 1000,
  exitCode: status === "passed" ? 0 : status === "failed" ? 1 : null,
  reason: status === "passed" ? null : status,
});

const complete = (
  over: Partial<
    Record<CertificationPhaseReceipt["id"], CertificationPhaseStatus>
  > = {},
) =>
  REQUIRED_CERTIFICATION_PHASES.map((id) =>
    phase(id, over[id] ?? "passed"),
  );

describe("Atlas portable certification", () => {
  it("passes only when every required phase actually passes", () => {
    const result = evaluatePortableCertification(complete());
    expect(result.contract).toBe(ATLAS_PORTABLE_CERTIFICATION_CONTRACT);
    expect(result.standing).toBe("passed");
    expect(result.executed).toBe(true);
    expect(result.duplicatePhaseIds).toEqual([]);
    expect(result.malformedPhaseIds).toEqual([]);
    expect(result.gaps).toEqual([]);
  });

  it("classifies an executed non-zero phase as failed code evidence", () => {
    const result = evaluatePortableCertification(
      complete({ diamond: "failed" }),
    );
    expect(result.standing).toBe("failed");
    expect(result.failedPhaseIds).toEqual(["diamond"]);
  });

  it("keeps unavailable execution separate from failed code", () => {
    const result = evaluatePortableCertification(
      complete({ full_suite: "unavailable" }),
    );
    expect(result.standing).toBe("unavailable");
    expect(result.failedPhaseIds).toEqual([]);
    expect(result.unavailablePhaseIds).toEqual(["full_suite"]);
  });

  it("does not promote a skipped phase into evidence", () => {
    const result = evaluatePortableCertification(
      complete({ production_build: "skipped" }),
    );
    expect(result.standing).toBe("incomplete");
    expect(result.skippedPhaseIds).toEqual(["production_build"]);
  });

  it("fails closed when a required phase has no receipt at all", () => {
    const phases = complete().filter(
      (item) => item.id !== "metropolis_gate",
    );
    const result = evaluatePortableCertification(phases);
    expect(result.standing).toBe("incomplete");
    expect(result.gaps.join(" ")).toContain("metropolis_gate");
  });

  it("does not let duplicate phase receipts masquerade as proof", () => {
    const phases = [...complete(), phase("full_suite", "passed")];
    const result = evaluatePortableCertification(phases);
    expect(result.standing).toBe("incomplete");
    expect(result.duplicatePhaseIds).toEqual(["full_suite"]);
    expect(result.gaps.join(" ")).toContain("Duplicate phase receipts");
  });

  it("does not accept a declared pass without execution metadata", () => {
    const phases = complete().map((item) =>
      item.id === "production_build"
        ? {
            ...item,
            startedAt: null,
            completedAt: null,
            durationMs: null,
            exitCode: null,
          }
        : item,
    );
    const result = evaluatePortableCertification(phases);
    expect(result.standing).toBe("incomplete");
    expect(result.malformedPhaseIds).toEqual(["production_build"]);
    expect(result.executed).toBe(true);
  });

  it("does not call a failed label code-failure evidence without an exit code", () => {
    const phases = complete().map((item) =>
      item.id === "diamond"
        ? {
            ...item,
            status: "failed" as const,
            exitCode: null,
            reason: "runner disappeared",
          }
        : item,
    );
    const result = evaluatePortableCertification(phases);
    expect(result.standing).toBe("incomplete");
    expect(result.failedPhaseIds).toEqual([]);
    expect(result.malformedPhaseIds).toEqual(["diamond"]);
  });
});
