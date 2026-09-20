import { describe, expect, it } from "vitest";
import { buildAtlasHome } from "../model";
import { projectPublicAtlas, type PublicAtlasProjection } from "../public-projection";
import { diffPublicAtlas, transitionNodeIds } from "../public-transitions";

function projection(): PublicAtlasProjection {
  return projectPublicAtlas(buildAtlasHome());
}

describe("public Atlas transition witness", () => {
  it("reports no transition for identical projections", () => {
    const before = projection();
    const after = projection();

    expect(diffPublicAtlas(before, after)).toEqual([]);
  });

  it("reports a standing transition without inventing an event", () => {
    const before = projection();
    const target = before.nodes.find((node) => node.kind !== "atlas")!;

    const after: PublicAtlasProjection = {
      ...before,
      nodes: before.nodes.map((node) =>
        node.id === target.id
          ? { ...node, standing: "unknown", luminosity: "dark" }
          : node,
      ),
    };

    expect(diffPublicAtlas(before, after)).toContainEqual(
      expect.objectContaining({
        kind: "standing-changed",
        subjectId: target.id,
        before: target.standing,
        after: "unknown",
      }),
    );
  });

  it("reports node appearance and disappearance by stable identity", () => {
    const before = projection();
    const removed = before.nodes[before.nodes.length - 1];
    const after: PublicAtlasProjection = {
      ...before,
      nodes: before.nodes.slice(0, -1),
      edges: before.edges.filter(
        (edge) => edge.fromId !== removed.id && edge.toId !== removed.id,
      ),
    };

    const transitions = diffPublicAtlas(before, after);

    expect(transitions).toContainEqual(
      expect.objectContaining({
        kind: "node-disappeared",
        subjectId: removed.id,
      }),
    );
    expect(transitionNodeIds(transitions).has(removed.id)).toBe(true);
  });

  it("reports edge strain changes independently of node standing", () => {
    const before = projection();
    const edge = before.edges[0];
    const after: PublicAtlasProjection = {
      ...before,
      edges: before.edges.map((candidate) =>
        candidate.id === edge.id
          ? { ...candidate, strained: !candidate.strained }
          : candidate,
      ),
    };

    expect(diffPublicAtlas(before, after)).toContainEqual(
      expect.objectContaining({
        kind: "edge-strain-changed",
        subjectId: edge.id,
      }),
    );
  });

  it("reports route and typed-absence changes as representation facts", () => {
    const before = projection();
    const target = before.nodes.find((node) => node.kind !== "atlas")!;
    const after: PublicAtlasProjection = {
      ...before,
      nodes: before.nodes.map((node) =>
        node.id === target.id
          ? {
              ...node,
              to: "/synthetic-test-route",
              absence: "status-unknown",
            }
          : node,
      ),
    };

    const transitions = diffPublicAtlas(before, after);

    expect(transitions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "surface-changed",
          subjectId: target.id,
        }),
        expect.objectContaining({
          kind: "absence-changed",
          subjectId: target.id,
        }),
      ]),
    );
  });
});
