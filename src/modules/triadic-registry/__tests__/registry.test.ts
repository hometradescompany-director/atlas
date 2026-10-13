import { describe, expect, it } from "vitest";
import { allocateChild, canonicalPath, initialNodes, validateRegistry } from "../registry";

describe("triadic registry pure lineage", () => {
  it("seeds three distinct experimental hypotheses", () => {
    const nodes = initialNodes();
    expect(nodes.map(node => canonicalPath(node.path))).toEqual(["0", "1", "2", "3"]);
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
});
