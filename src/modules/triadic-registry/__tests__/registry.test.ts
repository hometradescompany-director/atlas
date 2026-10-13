import { describe, expect, it } from "vitest";
import {
  allocateChild,
  ancestors,
  branch,
  canonicalPath,
  descendants,
  initialNodes,
  siblings,
  validateRegistry,
  type RegistryNode,
} from "../registry";

describe("triadic registry pure lineage", () => {
  it("seeds three distinct experimental hypotheses", () => {
    const nodes = initialNodes();
    expect(nodes.map((node) => canonicalPath(node.path))).toEqual(["0", "1", "2", "3"]);
    expect(() => validateRegistry(nodes)).not.toThrow();
  });
  it("allocates recursive integer segments without decimal ambiguity", () => {
    const nodes = initialNodes();
    const child = allocateChild(nodes, "atlas:1", 11);
    const grandchild = allocateChild([...nodes, child], child.id, 2);
    expect(grandchild.id).toBe("atlas:1.11.2");
    expect(grandchild.root).toBe("infrastructure");
    expect(() => validateRegistry([...nodes, child, grandchild])).not.toThrow();
  });
  it("rejects invalid and duplicate segments", () => {
    const nodes = initialNodes();
    for (const segment of [0, -1, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => allocateChild(nodes, "atlas:1", segment)).toThrow();
    }
    expect(() => allocateChild(nodes, "missing", 4)).toThrow();
    expect(() => allocateChild(nodes, "atlas:0", 1)).toThrow();
  });
  it("rejects additional children of the synthetic root", () => {
    const nodes = initialNodes();
    expect(() => allocateChild(nodes, "atlas:0", 4)).toThrow();
    const extraRoot = {
      id: "atlas:4",
      parentId: "atlas:0",
      path: [4],
      root: null,
      schemaVersion: 1,
    } as const;
    expect(() => validateRegistry([...nodes, extraRoot])).toThrow();
    expect(() =>
      validateRegistry([
        ...nodes,
        extraRoot,
        {
          id: "atlas:4.1",
          parentId: "atlas:4",
          path: [4, 1],
          root: null,
          schemaVersion: 1,
        },
      ]),
    ).toThrow();
  });
  it("rejects duplicate identity, missing parents, mismatched lineage and hypothesis", () => {
    const nodes = initialNodes();
    expect(() => validateRegistry([...nodes, nodes[1]])).toThrow();
    const child = allocateChild(nodes, "atlas:2", 7);
    expect(() => validateRegistry([...nodes, { ...child, parentId: "missing" }])).toThrow();
    expect(() => validateRegistry([...nodes, { ...child, root: "infrastructure" }])).toThrow();
    expect(() => validateRegistry([...nodes, { ...child, path: [3, 7] }])).toThrow();
  });
  it("rejects sparse, noncanonical and out-of-range paths", () => {
    for (const path of [
      Array(2),
      Object.assign(Array(3), { 0: 1, 2: 2 }),
      [0],
      [-1],
      [1.5],
      [NaN],
      [Infinity],
      [2147483648],
      ["1"],
      null,
      {},
    ]) {
      expect(() => canonicalPath(path as number[])).toThrow();
    }
    expect(canonicalPath([2147483647, 10])).toBe("2147483647.10");
    const nodes = initialNodes();
    for (const change of [
      { id: "atlas:01" },
      { id: "atlas:1.0" },
      { schemaVersion: 2 },
      { root: "governing" },
      { parentId: 12 },
      { path: [] },
      { parentId: "atlas:1" },
    ]) {
      expect(() =>
        validateRegistry([nodes[0], { ...nodes[1], ...change }] as RegistryNode[]),
      ).toThrow();
    }
    for (const invalid of [null, {}, [], [null], Array(1)]) {
      expect(() => validateRegistry(invalid as RegistryNode[])).toThrow();
    }
  });
  it("derives root hypotheses and preserves them through descendants", () => {
    const root = initialNodes().slice(0, 1);
    expect([1, 2, 3].map((segment) => allocateChild(root, "atlas:0", segment).root)).toEqual([
      "infrastructure",
      "evolving-system",
      "twin-steward",
    ]);
    const assigned = allocateChild(root, "atlas:0", 3);
    const descendant = allocateChild([...root, assigned], assigned.id, 10);
    expect(descendant.root).toBe("twin-steward");
    expect(branch([...root, assigned, descendant], descendant.id)).toMatchObject({
      status: "experimental-hypothesis",
      hypothesis: "twin-steward",
      activatesAgents: false,
    });
  });
  it("traverses in numeric order independent of input and excludes self", () => {
    let nodes = [...initialNodes()];
    for (const [parent, segment] of [
      ["atlas:1", 10],
      ["atlas:1", 2],
      ["atlas:1.2", 3],
    ] as const) {
      nodes.push(allocateChild(nodes, parent, segment));
    }
    nodes = nodes.reverse();
    expect(ancestors(nodes, "atlas:1.2.3").map((node) => node.id)).toEqual([
      "atlas:0",
      "atlas:1",
      "atlas:1.2",
    ]);
    expect(descendants(nodes, "atlas:1").map((node) => node.id)).toEqual([
      "atlas:1.2",
      "atlas:1.2.3",
      "atlas:1.10",
    ]);
    expect(siblings(nodes, "atlas:1.2").map((node) => node.id)).toEqual(["atlas:1.10"]);
    expect(siblings(nodes, "atlas:0")).toEqual([]);
    expect(branch(nodes, "atlas:1").nodes.map((node) => node.id)).toEqual([
      "atlas:1",
      "atlas:1.2",
      "atlas:1.2.3",
      "atlas:1.10",
    ]);
    for (const query of [ancestors, descendants, siblings, branch]) {
      expect(() => query(nodes, "missing")).toThrow("Unknown node");
      expect(() =>
        query([...nodes, { ...nodes[0], parentId: nodes[0].id }], nodes[0].id),
      ).toThrow();
    }
  });
  it("returns detached immutable projections without mutating supplied nodes", () => {
    const nodes = initialNodes().map((node) => ({ ...node, path: [...node.path] }));
    const before = JSON.stringify(nodes);
    const result = branch(nodes, "atlas:1");
    expect(Object.isFrozen(result.nodes[0].path)).toBe(true);
    expect(result.nodes[0]).not.toBe(nodes[1]);
    expect(() => (result.nodes[0].path as number[]).push(2)).toThrow();
    nodes[1].path[0] = 9;
    expect(result.nodes[0].path).toEqual([1]);
    expect(before).toBe(JSON.stringify(initialNodes()));
  });
});
