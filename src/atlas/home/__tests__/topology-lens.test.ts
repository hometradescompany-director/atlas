import { describe, expect, it } from "vitest";
import { assertTopologyLensProjection } from "@/atlas/topology/lens";
import { buildAtlasHome } from "../model";
import { projectPublicAtlas } from "../public-projection";
import { atlasHomeTopologyLens } from "../topology-lens";
import { buildCosmos, cosmosTopologyLens } from "@/modules/cosmos";
import type { CosmosNode } from "@/modules/cosmos";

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

  it("keeps both lenses explicitly read-only projections", () => {
    const atlasLens = atlasHomeTopologyLens(projectPublicAtlas(buildAtlasHome()));
    const cosmosLens = cosmosTopologyLens(buildCosmos());

    expect(atlasLens.boundary.toLowerCase()).toContain("read-only");
    expect(cosmosLens.boundary.toLowerCase()).toContain("read-only");
    expect(atlasLens.contract).toBe("TopologyLensProjection/v1");
    expect(cosmosLens.contract).toBe("TopologyLensProjection/v1");
  });
});
