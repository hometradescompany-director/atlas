import { describe, expect, it } from "vitest";
import { FEDERATION_REGISTRY } from "../federation";
import {
  CORE_CONSTELLATION,
  CORE_REPOSITORY_OBSERVATIONS,
  buildCoreConstellation,
  coreConstellationSummary,
  findCoreStars,
} from "../core-constellation";

describe("Software Hub core constellation", () => {
  it("projects every federation declaration and repository observation exactly once", () => {
    const expectedIds = new Set([
      ...CORE_REPOSITORY_OBSERVATIONS.map((item) => item.softwareId),
      ...FEDERATION_REGISTRY.map((item) => item.softwareId),
    ]);

    expect(CORE_CONSTELLATION).toHaveLength(expectedIds.size);
    expect(new Set(CORE_CONSTELLATION.map((item) => item.id)).size).toBe(
      CORE_CONSTELLATION.length,
    );
  });

  it("reconciles known Atlas and HomeFlow embodiments", () => {
    expect(CORE_CONSTELLATION.find((star) => star.softwareId === "atlas")?.standing).toBe(
      "reconciled",
    );
    expect(
      CORE_CONSTELLATION.find((star) => star.softwareId === "homeflow")?.standing,
    ).toBe("reconciled");
  });

  it("reconciles observed repositories when federation identity exists", () => {
    const unresolved = new Set(["cropzero"]);
    for (const { softwareId } of CORE_REPOSITORY_OBSERVATIONS) {
      const standing = CORE_CONSTELLATION.find((star) => star.softwareId === softwareId)?.standing;
      expect(standing, softwareId).toBe(unresolved.has(softwareId) ? "repository_only" : "reconciled");
    }
  });

  it("keeps CropZero repository custody visible without inventing a federation declaration", () => {
    const cropzero = CORE_CONSTELLATION.find((star) => star.softwareId === "cropzero");
    expect(cropzero?.repositoryFullName).toBe("hometradescompany-director/CropZero");
    expect(cropzero?.standing).toBe("repository_only");
    expect(cropzero?.absences).toContain("federation declaration: not-yet-declared");
  });

  it("keeps declared identities visible when no repository is observed", () => {
    const aliceChess = CORE_CONSTELLATION.find(
      (star) => star.softwareId === "alice-chess",
    );

    expect(aliceChess?.standing).toBe("federation_only");
    expect(aliceChess?.absences[0]).toContain("cannot-locate");
  });

  it("supports specific lookup without mutating canonical registries", () => {
    expect(findCoreStars("diamond").map((star) => star.softwareId)).toContain(
      "diamond-security-suite",
    );
    expect(findCoreStars("media-forge").map((star) => star.softwareId)).toContain(
      "world-weaver",
    );
    expect(findCoreStars("swarm").map((star) => star.softwareId)).toEqual([
      "swarm-home-hub",
    ]);
  });

  it("distinguishes the current World Weaver app source from the retained Media Forge lineage", () => {
    const worldWeaver = CORE_CONSTELLATION.find((star) => star.softwareId === "world-weaver");
    expect(worldWeaver?.repositoryFullName).toBe("hometradescompany-director/neural-forge-scape");
    expect(worldWeaver?.previousRepositoryFullNames).toContain("hometradescompany-director/media-forge");
    expect(CORE_CONSTELLATION.filter((star) => star.softwareId === "world-weaver")).toHaveLength(1);
    expect(findCoreStars("neural-forge-scape").map((star) => star.softwareId)).toEqual(["world-weaver"]);
    expect(findCoreStars("media-forge").map((star) => star.softwareId)).toContain("world-weaver");
    expect(worldWeaver?.edgeState).toBe("declared");
    expect(worldWeaver?.releaseStatus).toBe("unknown");
    expect(worldWeaver?.evidence.some((entry) => entry.includes("2026-09-19") && entry.includes("media-forge"))).toBe(true);
  });

  it("reports the unresolved circumference from the same projection", () => {
    const summary = coreConstellationSummary(buildCoreConstellation());
    expect(summary.total).toBe(CORE_CONSTELLATION.length);
    expect(summary.reconciled + summary.unresolved).toBe(summary.total);
    expect(summary.repositoryOnly).toBe(0);
    expect(summary.federationOnly).toBeGreaterThan(0);
  });
});
