import { describe, expect, it } from "vitest";
import { buildAtlasGenome } from "../genome";
import { bindGenomeCoordinate } from "../genome-topology";

describe("Hyperbolic Pseudo / existing Genome contract", () => {
  it("projects a published Genome node without creating or changing canonical identity", () => {
    const genome = buildAtlasGenome();
    const node = genome.nodes.find((candidate) => candidate.kind === "root")!;
    expect(bindGenomeCoordinate(genome.nodes, {
      path: [{ scale: "universal-alpha", ref: node.id }],
      direction: "dynamis",
    })).toMatchObject({
      standing: "resolved",
      nodeRef: node.id,
      grantsAuthority: false,
    });
    expect(genome.nodes.every((candidate) => candidate.grantsAuthority === false)).toBe(true);
  });

  it("retains a typed absence from the existing projection", () => {
    const genome = buildAtlasGenome();
    const node = genome.nodes.find((candidate) => candidate.kind === "typed-absence")!;
    expect(bindGenomeCoordinate(genome.nodes, {
      path: [{ scale: "universal-alpha", ref: node.id }],
      direction: "episteme",
    })).toMatchObject({ standing: "typed-absence", grantsAuthority: false });
  });
});
