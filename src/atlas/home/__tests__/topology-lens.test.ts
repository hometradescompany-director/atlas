import { describe, expect, it } from "vitest";
import {
  assertTopologyLensProjection,
  reconcileTopologyLensIdentities,
} from "@/atlas/topology/lens";
import { buildAtlasHome } from "../model";
import { projectPublicAtlas } from "../public-projection";
import { atlasHomeTopologyLens } from "../topology-lens";
import { buildCosmos } from "@/modules/cosmos";
import type { CosmosNode } from "@/modules/cosmos";
import { cosmosTopologyLens } from "@/modules/cosmos/topology-lens";

function countCosmos(node: CosmosNode): number {
  return 1 + node.children.reduce((sum, child) => sum + countCosmos(child), 0);
}

describe("shared topology lens contract", () => {
  it("conserves every Atlas Home public identity", () => {
    const publicProjection = projectPublicAtlas(buildAtlasHome());
    const lens = atlasHomeTopologyLens(publicProjection);

    expect(assertTopologyLensProjection(lens)).toEqual([]);
    expect(new Set(lens.nodes.map((node) => node.id))).toEqual(
      new Set(publicProjection.nodes.map((node) => node.id)),
    );
    expect(lens.relations.filter((relation) => relation.kind === "contains")).toHaveLength(
      publicProjection.edges.length,
    );
  });

  it("conserves the complete Cosmos hierarchy", () => {
    const cosmos = buildCosmos();
    const lens = cosmosTopologyLens(cosmos);

    expect(assertTopologyLensProjection(lens)).toEqual([]);
    expect(lens.nodes).toHaveLength(countCosmos(cosmos.universe));
  });

  it("projects only declared Cosmos constellation relationships", () => {
    const cosmos = buildCosmos();
    const lens = cosmosTopologyLens(cosmos);
    const subscriptions = lens.relations.filter(
      (relation) => relation.kind === "subscribes",
    );

    expect(subscriptions).toHaveLength(cosmos.constellations.length);
    for (const relation of subscriptions) {
      expect(
        cosmos.constellations.some(
          (constellation) =>
            constellation.fromGalaxyId === relation.fromId &&
            constellation.toGalaxyId === relation.toId,
        ),
      ).toBe(true);
    }
  });

  it("preserves each lens's native standing semantics", () => {
    const atlasProjection = projectPublicAtlas(buildAtlasHome());
    const atlasLens = atlasHomeTopologyLens(atlasProjection);
    const cosmos = buildCosmos();
    const cosmosLens = cosmosTopologyLens(cosmos);

    const atlasById = new Map(atlasProjection.nodes.map((node) => [node.id, node]));
    for (const node of atlasLens.nodes) {
      expect(node.standing).toBe(atlasById.get(node.id)?.standing);
      expect(node.standingBasis).toContain("Atlas Home");
    }

    const cosmosRoot = cosmosLens.nodes.find((node) => node.id === cosmos.universe.id);
    expect(cosmosRoot?.standing).toBe(cosmos.universe.luminosity);
    expect(cosmosRoot?.standingBasis).toContain("Cosmos");
  });

  it("reconciles shared domain identities by exact id, never by label guessing", () => {
    const atlasLens = atlasHomeTopologyLens(projectPublicAtlas(buildAtlasHome()));
    const cosmosLens = cosmosTopologyLens(buildCosmos());
    const reconciliation = reconcileTopologyLensIdentities(atlasLens, cosmosLens);

    const sharedDomains = reconciliation.shared.filter((identity) =>
      identity.id.startsWith("domain:"),
    );

    expect(sharedDomains.length).toBeGreaterThan(0);
    expect(sharedDomains.every((identity) => identity.labelsAgree)).toBe(true);
    expect(reconciliation.labelConflicts).toEqual([]);
  });

  it("does not infer aliases for lens-specific identities", () => {
    const atlasLens = atlasHomeTopologyLens(projectPublicAtlas(buildAtlasHome()));
    const cosmosLens = cosmosTopologyLens(buildCosmos());
    const reconciliation = reconcileTopologyLensIdentities(atlasLens, cosmosLens);

    expect(reconciliation.leftOnly.every((id) => !reconciliation.rightOnly.includes(id))).toBe(true);
    expect(reconciliation.rightOnly.every((id) => !reconciliation.leftOnly.includes(id))).toBe(true);
  });

  it("rejects malformed parent cycles and duplicate relation ids", () => {
    const atlasLens = atlasHomeTopologyLens(projectPublicAtlas(buildAtlasHome()));
    const child = atlasLens.nodes.find((node) => node.id !== atlasLens.rootId)!;
    const malformed = {
      ...atlasLens,
      nodes: atlasLens.nodes.map((node) =>
        node.id === child.id ? { ...node, parentId: child.id } : node,
      ),
      relations: [
        ...atlasLens.relations,
        ...(atlasLens.relations[0] ? [atlasLens.relations[0]] : []),
      ],
    };

    const violations = assertTopologyLensProjection(malformed);

    expect(violations).toContain(`self parent: ${child.id}`);
    expect(violations.some((violation) => violation.startsWith("parent cycle"))).toBe(true);
    if (atlasLens.relations[0]) {
      expect(violations).toContain(
        `duplicate relation identity: ${atlasLens.relations[0].id}`,
      );
    }
  });

  it("refuses a parented root identity", () => {
    const atlasLens = atlasHomeTopologyLens(projectPublicAtlas(buildAtlasHome()));
    const child = atlasLens.nodes.find((node) => node.id !== atlasLens.rootId)!;
    const malformed = {
      ...atlasLens,
      nodes: atlasLens.nodes.map((node) =>
        node.id === atlasLens.rootId ? { ...node, parentId: child.id } : node,
      ),
    };

    expect(assertTopologyLensProjection(malformed)).toContain(
      `root identity has parent: ${atlasLens.rootId} -> ${child.id}`,
    );
  });

  it("keeps both lenses explicitly read-only projections", () => {
    const atlasLens = atlasHomeTopologyLens(projectPublicAtlas(buildAtlasHome()));
    const cosmosLens = cosmosTopologyLens(buildCosmos());

    expect(atlasLens.boundary.toLowerCase()).toContain("read-only");
    expect(cosmosLens.boundary.toLowerCase()).toContain("read-only");
    expect(atlasLens.contract).toBe("TopologyLensProjection/v1");
    expect(cosmosLens.contract).toBe("TopologyLensProjection/v1");
  });
});
