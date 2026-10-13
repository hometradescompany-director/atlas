/** Class D experiment: candidate lineage only, never authority or agent activation. */
export type LineagePath = readonly number[];
export type RootHypothesis = "infrastructure" | "evolving-system" | "twin-steward";
const ROOT_HYPOTHESES: Partial<Record<number, RootHypothesis>> = {
  1: "infrastructure",
  2: "evolving-system",
  3: "twin-steward",
};
export type RegistryNode = Readonly<{
  id: string;
  parentId: string | null;
  path: LineagePath;
  root: RootHypothesis | null;
  schemaVersion: 1;
}>;

const MAX_SEGMENT = 2147483647;
function validSegment(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0 && value <= MAX_SEGMENT;
}
export function canonicalPath(path: LineagePath): string {
  if (!Array.isArray(path) || !Array.from(path).every(validSegment))
    throw new Error("Invalid lineage path");
  return path.length === 0 ? "0" : path.join(".");
}
export function initialNodes(): readonly RegistryNode[] {
  return Object.freeze(
    [
      { id: "atlas:0", parentId: null, path: [], root: null, schemaVersion: 1 },
      { id: "atlas:1", parentId: "atlas:0", path: [1], root: "infrastructure", schemaVersion: 1 },
      { id: "atlas:2", parentId: "atlas:0", path: [2], root: "evolving-system", schemaVersion: 1 },
      { id: "atlas:3", parentId: "atlas:0", path: [3], root: "twin-steward", schemaVersion: 1 },
    ].map((node) => immutableNode(node as RegistryNode)),
  );
}
function immutableNode(node: RegistryNode): RegistryNode {
  return Object.freeze({
    id: node.id,
    parentId: node.parentId,
    root: node.root,
    schemaVersion: node.schemaVersion,
    path: Object.freeze([...node.path]),
  });
}
function rootHypothesis(segment: number): RootHypothesis | null {
  return ROOT_HYPOTHESES[segment] ?? null;
}
/** Pure candidate allocation. Caller must enforce atomic uniqueness on persistence. */
export function allocateChild(
  nodes: readonly RegistryNode[],
  parentId: string,
  segment: number,
): RegistryNode {
  if (!validSegment(segment)) throw new Error("Invalid child segment");
  validateRegistry(nodes);
  const parent = requireNode(nodes, parentId);
  const child = allocateChildFromValidatedParent(parent, segment);
  const key = canonicalPath(child.path);
  if (nodes.some((node) => canonicalPath(node.path) === key))
    throw new Error("Duplicate lineage path");
  return child;
}
export function allocateChildFromValidatedParent(
  parent: RegistryNode,
  segment: number,
): RegistryNode {
  if (!validSegment(segment)) throw new Error("Invalid child segment");
  if (parent.path.length === 0 && ROOT_HYPOTHESES[segment] === undefined) {
    throw new Error("Invalid root hypothesis");
  }
  const path = [...parent.path, segment];
  const key = canonicalPath(path);
  return immutableNode({
    id: `atlas:${key}`,
    parentId: parent.id,
    path,
    root: parent.path.length === 0 ? rootHypothesis(segment) : parent.root,
    schemaVersion: 1,
  });
}
export function validateRegistry(nodes: readonly RegistryNode[]): void {
  if (!Array.isArray(nodes)) throw new Error("Invalid registry");
  const nodesById = new Map<string, RegistryNode>();
  const paths = new Set<string>();
  let rootCount = 0;
  for (const node of nodes) {
    if (
      !node ||
      typeof node !== "object" ||
      Array.isArray(node) ||
      typeof node.id !== "string" ||
      (node.parentId !== null && typeof node.parentId !== "string") ||
      ![null, "infrastructure", "evolving-system", "twin-steward"].includes(node.root)
    ) {
      throw new Error("Invalid node");
    }
    const key = canonicalPath(node.path);
    if (nodesById.has(node.id) || paths.has(key))
      throw new Error("Duplicate node identity or path");
    nodesById.set(node.id, node);
    paths.add(key);
    if (node.schemaVersion !== 1) throw new Error("Unsupported registry schema");
    if (node.id !== `atlas:${key}`) throw new Error("Noncanonical node ID");
  }

  for (const node of nodes) {
    if (node.parentId === null) {
      rootCount++;
      if (node.path.length !== 0 || node.root !== null) throw new Error("Invalid root");
      continue;
    }
    const parent = nodesById.get(node.parentId);
    if (
      !parent ||
      node.path.length !== parent.path.length + 1 ||
      canonicalPath(node.path.slice(0, -1)) !== canonicalPath(parent.path)
    ) {
      throw new Error("Invalid parent lineage");
    }
    const expected = parent.path.length === 0 ? rootHypothesis(node.path[0]) : parent.root;
    if (expected === null || node.root !== expected) throw new Error("Root hypothesis mismatch");
  }
  if (rootCount !== 1) throw new Error("Expected one root");
}

function requireNode(nodes: readonly RegistryNode[], id: string): RegistryNode {
  const node = nodes.find((item) => item.id === id);
  if (!node) throw new Error("Unknown node");
  return node;
}
function numericOrder(a: RegistryNode, b: RegistryNode): number {
  for (let i = 0; i < Math.min(a.path.length, b.path.length); i++) {
    if (a.path[i] !== b.path[i]) return a.path[i] - b.path[i];
  }
  return a.path.length - b.path.length;
}
function projection(nodes: readonly RegistryNode[]): readonly RegistryNode[] {
  return Object.freeze([...nodes].sort(numericOrder).map(immutableNode));
}
/** Numeric path order, independent of caller ordering; unknown identities fail closed. */
export function ancestors(nodes: readonly RegistryNode[], id: string): readonly RegistryNode[] {
  validateRegistry(nodes);
  const target = requireNode(nodes, id);
  return projection(
    nodes.filter(
      (node) =>
        node.path.length < target.path.length &&
        node.path.every((segment, index) => target.path[index] === segment),
    ),
  );
}
export function descendants(nodes: readonly RegistryNode[], id: string): readonly RegistryNode[] {
  validateRegistry(nodes);
  const target = requireNode(nodes, id);
  return projection(
    nodes.filter(
      (node) =>
        node.path.length > target.path.length &&
        target.path.every((segment, index) => node.path[index] === segment),
    ),
  );
}
export function siblings(nodes: readonly RegistryNode[], id: string): readonly RegistryNode[] {
  validateRegistry(nodes);
  const target = requireNode(nodes, id);
  return projection(nodes.filter((node) => node.id !== id && node.parentId === target.parentId));
}
export const BRANCH_HYPOTHESES = Object.freeze({
  infrastructure: "Hypothesis: lineage can explore supporting infrastructure.",
  "evolving-system": "Hypothesis: lineage can explore adaptation of an evolving system.",
  "twin-steward": "Hypothesis: lineage can explore paired stewardship.",
});
/** A branch is a candidate subtree, not a replacement for canonical pillars. */
export function branch(nodes: readonly RegistryNode[], id: string) {
  validateRegistry(nodes);
  const target = requireNode(nodes, id);
  return Object.freeze({
    status: "experimental-hypothesis" as const,
    hypothesis: target.root,
    description: target.root
      ? BRANCH_HYPOTHESES[target.root]
      : "Unassigned experimental lineage; no governing hypothesis.",
    nodes: projection([target, ...descendants(nodes, id)]),
    activatesAgents: false as const,
  });
}
