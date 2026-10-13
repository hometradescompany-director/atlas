/** Experimental, pure lineage registry. No persistence, authority or runtime activation. */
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
  if (!Array.isArray(path) || !path.every(validSegment)) throw new Error("Invalid lineage path");
  return path.length === 0 ? "0" : path.join(".");
}
export function initialNodes(): readonly RegistryNode[] {
  return [
    { id: "atlas:0", parentId: null, path: [], root: null, schemaVersion: 1 },
    { id: "atlas:1", parentId: "atlas:0", path: [1], root: "infrastructure", schemaVersion: 1 },
    { id: "atlas:2", parentId: "atlas:0", path: [2], root: "evolving-system", schemaVersion: 1 },
    { id: "atlas:3", parentId: "atlas:0", path: [3], root: "twin-steward", schemaVersion: 1 },
  ];
}
/** Pure candidate allocation. Caller must enforce atomic uniqueness on persistence. */
export function allocateChild(
  nodes: readonly RegistryNode[],
  parentId: string,
  segment: number,
): RegistryNode {
  if (!validSegment(segment)) throw new Error("Invalid child segment");
  const parent = nodes.find(node => node.id === parentId);
  if (!parent) throw new Error("Unknown parent");
  validateRegistry(nodes);
  if (parent.path.length === 0 && ROOT_HYPOTHESES[segment] === undefined) {
    throw new Error("Invalid root hypothesis");
  }
  const path = [...parent.path, segment];
  const key = canonicalPath(path);
  if (nodes.some(node => canonicalPath(node.path) === key)) throw new Error("Duplicate lineage path");
  return { id: `atlas:${key}`, parentId, path, root: parent.root, schemaVersion: 1 };
}
export function validateRegistry(nodes: readonly RegistryNode[]): void {
  const ids = new Set<string>();
  const paths = new Set<string>();
  for (const node of nodes) {
    const key = canonicalPath(node.path);
    if (ids.has(node.id) || paths.has(key)) throw new Error("Duplicate node identity or path");
    ids.add(node.id);
    paths.add(key);
    if (node.schemaVersion !== 1) throw new Error("Unsupported registry schema");
    if (node.id !== `atlas:${key}`) throw new Error("Noncanonical node ID");
  }
  for (const node of nodes) {
    if (node.parentId === null) {
      if (node.path.length !== 0 || node.root !== null) throw new Error("Invalid root");
      continue;
    }
    const parent = nodes.find(item => item.id === node.parentId);
    if (!parent || node.path.length !== parent.path.length + 1 ||
      canonicalPath(node.path.slice(0, -1)) !== canonicalPath(parent.path)) {
      throw new Error("Invalid parent lineage");
    }
    if (parent.path.length > 0 && node.root !== parent.root) throw new Error("Root hypothesis mismatch");
    if (parent.path.length === 0) {
      const hypothesis = ROOT_HYPOTHESES[node.path[0]];
      if (hypothesis === undefined || node.root !== hypothesis) {
        throw new Error("Root hypothesis mismatch");
      }
    }
  }
  if (nodes.filter(node => node.parentId === null).length !== 1) throw new Error("Expected one root");
}
