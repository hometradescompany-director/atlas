import { describe, expect, it } from "vitest";
import { CORE_CONSTELLATION } from "../core-constellation";
import {
  REPOSITORY_ANCESTRY_EDGES,
  REPOSITORY_ANCESTRY_NODES,
  ancestryChildren,
  ancestryParents,
  repositoryAncestryViolations,
} from "../repository-ancestry";

describe("repository ancestry lens", () => {
  it("is structurally valid and acyclic", () => {
    expect(repositoryAncestryViolations()).toEqual([]);
  });

  it("records Diamond as an observed Atlas source descendant", () => {
    expect(ancestryParents("repo:diamond-security-suite")).toContainEqual(
      expect.objectContaining({
        parentId: "repo:atlas",
        relation: "source_extracted_from",
        standing: "observed",
      }),
    );
  });

  it("records CropZero as developed inside Atlas without inventing the exact extraction commit", () => {
    const edge = ancestryParents("repo:cropzero")[0];
    expect(edge).toMatchObject({
      parentId: "repo:atlas",
      relation: "developed_inside",
      standing: "observed",
    });
    expect(edge.note).toContain("exact extraction/source commit is not asserted");
    expect(
      CORE_CONSTELLATION.find((star) => star.softwareId === "cropzero")?.standing,
    ).toBe("repository_only");
  });

  it("keeps Trade Hubs as a campaign branch rather than falsifying Git parentage", () => {
    const edge = ancestryParents("repo:trade-hubs")[0];
    expect(edge).toMatchObject({
      parentId: "repo:atlas",
      relation: "campaign_branch",
      standing: "declared",
    });
    expect(edge.note).toContain("not a claim that Git history forked from Atlas");
  });

  it("keeps Media Forge outside Atlas source ancestry", () => {
    expect(ancestryParents("repo:media-forge")).toContainEqual(
      expect.objectContaining({
        parentId: "ecosystem:endless-technologies",
        relation: "ecosystem_member",
      }),
    );
    expect(
      REPOSITORY_ANCESTRY_EDGES.some(
        (edge) => edge.parentId === "repo:atlas" && edge.childId === "repo:media-forge",
      ),
    ).toBe(false);
  });

  it("records World Weaver as an application surface of Media Forge", () => {
    expect(ancestryParents("surface:world-weaver")).toEqual([
      expect.objectContaining({
        parentId: "repo:media-forge",
        relation: "application_surface",
        standing: "observed",
      }),
    ]);
  });

  it("gives Atlas several first-order branches without pretending all are the same kind", () => {
    const atlasChildren = ancestryChildren("repo:atlas");
    expect(atlasChildren.map((edge) => edge.childId)).toEqual(
      expect.arrayContaining([
        "repo:diamond-security-suite",
        "repo:cropzero",
        "repo:trade-hubs",
        "repo:property-hubs",
        "repo:homeflow",
      ]),
    );
    expect(new Set(atlasChildren.map((edge) => edge.relation)).size).toBeGreaterThan(1);
  });

  it("keeps every referenced repository identity visible as a node", () => {
    const nodeIds = new Set(REPOSITORY_ANCESTRY_NODES.map((node) => node.id));
    for (const edge of REPOSITORY_ANCESTRY_EDGES) {
      expect(nodeIds.has(edge.parentId), edge.parentId).toBe(true);
      expect(nodeIds.has(edge.childId), edge.childId).toBe(true);
    }
  });
});
