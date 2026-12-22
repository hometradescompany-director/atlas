import { afterEach, describe, expect, it } from "vitest";
import { buildAtlasHome } from "../model";
import { layoutAtlasSpace } from "../spatial";
import { projectPublicAtlas } from "../public-projection";
import { recordAtlasObservation, resetAtlasObservations } from "../observation";

afterEach(() => {
  resetAtlasObservations();
});

describe("public Atlas topology projection", () => {
  it("projects only identities already present in Atlas Home", () => {
    const model = buildAtlasHome();
    const projection = projectPublicAtlas(model);
    const expected = new Set([model.root.id, ...model.objects.map((object) => object.id)]);

    expect(new Set(projection.nodes.map((node) => node.id))).toEqual(expected);
  });

  it("is deterministic for the same model", () => {
    const model = buildAtlasHome();
    const first = projectPublicAtlas(model);
    const second = projectPublicAtlas(model);

    expect(first.nodes.map((node) => [node.id, node.position])).toEqual(
      second.nodes.map((node) => [node.id, node.position]),
    );
  });

  it("never visually upgrades the Atlas root above its standing", () => {
    const model = buildAtlasHome();
    const uncertain = {
      ...model,
      root: { ...model.root, standing: "unknown" as const },
    };

    expect(projectPublicAtlas(uncertain).root.luminosity).toBe("dark");
  });

  it("never invents edges beyond AtlasSpace", () => {
    const model = buildAtlasHome();
    const space = layoutAtlasSpace(model);
    const projection = projectPublicAtlas(model);

    expect(projection.edges).toEqual(
      space.edges.map((edge) => ({
        id: edge.id,
        fromId: edge.fromId,
        toId: edge.toId,
        kind: edge.kind,
        strained: edge.strained,
      })),
    );
  });

  it("repaints an existing declared body from a runtime observation", () => {
    const before = buildAtlasHome();
    const target = before.objects.find((object) => object.kind !== "atlas");
    expect(target).toBeDefined();

    recordAtlasObservation({
      id: "test:public-topology:standing",
      objectId: target!.id,
      standing: "unknown",
      source: "test runtime observation",
    });

    const after = projectPublicAtlas(buildAtlasHome());
    const projected = after.nodes.find((node) => node.id === target!.id);

    expect(projected?.standing).toBe("unknown");
    expect(projected?.source).toContain("test runtime observation");
  });

  it("ignores observations for identities Atlas has not declared", () => {
    const phantom = "not-a-declared-atlas-object";

    recordAtlasObservation({
      id: "test:public-topology:phantom",
      objectId: phantom,
      standing: "live-registered",
      source: "test phantom observation",
    });

    const projection = projectPublicAtlas(buildAtlasHome());
    expect(projection.nodes.some((node) => node.id === phantom)).toBe(false);
  });
});
