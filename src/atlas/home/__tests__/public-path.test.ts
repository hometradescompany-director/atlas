import { describe, expect, it } from "vitest";
import { buildAtlasHome } from "../model";
import { projectPublicAtlas, type PublicAtlasProjection } from "../public-projection";
import { publicAtlasContainmentPath } from "../public-path";

describe("public Atlas containment path", () => {
  it("returns a complete declared path to every projected body", () => {
    const projection = projectPublicAtlas(buildAtlasHome());

    for (const node of projection.nodes) {
      const path = publicAtlasContainmentPath(projection, node.id);

      expect(path.complete).toBe(true);
      expect(path.nodes[0]?.id).toBe(projection.root.id);
      expect(path.nodes[path.nodes.length - 1]?.id).toBe(node.id);
    }
  });

  it("refuses to invent ancestry when a containment edge is missing", () => {
    const projection = projectPublicAtlas(buildAtlasHome());
    const target = projection.nodes.find((node) => node.id !== projection.root.id)!;
    const broken: PublicAtlasProjection = {
      ...projection,
      edges: projection.edges.filter((edge) => edge.toId !== target.id),
    };

    const path = publicAtlasContainmentPath(broken, target.id);

    expect(path.complete).toBe(false);
    expect(path.breakAt).toBe(target.id);
    expect(path.nodes[path.nodes.length - 1]?.id).toBe(target.id);
  });

  it("returns a typed incomplete result for an unknown identity", () => {
    const path = publicAtlasContainmentPath(
      projectPublicAtlas(buildAtlasHome()),
      "not-a-projected-identity",
    );

    expect(path).toEqual({
      ids: [],
      nodes: [],
      complete: false,
      breakAt: "not-a-projected-identity",
    });
  });

  it("terminates safely if a malformed projection contains a cycle", () => {
    const projection = projectPublicAtlas(buildAtlasHome());
    const target = projection.nodes.find((node) => node.id !== projection.root.id)!;
    const cyclic: PublicAtlasProjection = {
      ...projection,
      edges: projection.edges.map((edge) =>
        edge.toId === target.id
          ? { ...edge, fromId: target.id }
          : edge,
      ),
    };

    const path = publicAtlasContainmentPath(cyclic, target.id);

    expect(path.complete).toBe(false);
    expect(path.breakAt).toBe(target.id);
  });
});
