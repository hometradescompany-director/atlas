// Shared read-only contract for Atlas spatial lenses.
//
// A topology lens is a projection, never a truth owner. It may expose identities
// and relationships that authoritative registries/manifests already declare,
// but it may not persist, mutate, or silently upgrade them.

export const TOPOLOGY_LENS_CONTRACT = "TopologyLensProjection/v1" as const;

export interface TopologyLensNode {
  id: string;
  kind: string;
  label: string;
  blurb: string;
  source: string;
  /** Native standing token from the source lens. Never cross-lens normalized. */
  standing: string;
  /** What the standing token means in this lens. */
  standingBasis: string;
  parentId: string | null;
  to: string | null;
  /** Lens-relative depth, root = 0. */
  depth: number;
}

export type TopologyLensRelationKind =
  | "contains"
  | "subscribes"
  | "projects";

export interface TopologyLensRelation {
  id: string;
  fromId: string;
  toId: string;
  kind: TopologyLensRelationKind;
  label: string;
  source: string;
}

export interface TopologyLensProjection {
  contract: typeof TOPOLOGY_LENS_CONTRACT;
  lensId: string;
  label: string;
  rootId: string;
  nodes: TopologyLensNode[];
  relations: TopologyLensRelation[];
  /** Human-readable boundary statement shown by consumers when useful. */
  boundary: string;
}

export function assertTopologyLensProjection(
  projection: TopologyLensProjection,
): string[] {
  const violations: string[] = [];
  const ids = new Set<string>();

  for (const node of projection.nodes) {
    if (ids.has(node.id)) violations.push(`duplicate node identity: ${node.id}`);
    ids.add(node.id);
  }

  if (!ids.has(projection.rootId)) {
    violations.push(`root identity not present: ${projection.rootId}`);
  }

  for (const node of projection.nodes) {
    if (node.parentId && !ids.has(node.parentId)) {
      violations.push(`missing parent ${node.parentId} for ${node.id}`);
    }
  }

  for (const relation of projection.relations) {
    if (!ids.has(relation.fromId)) {
      violations.push(`relation ${relation.id} missing from identity ${relation.fromId}`);
    }
    if (!ids.has(relation.toId)) {
      violations.push(`relation ${relation.id} missing to identity ${relation.toId}`);
    }
  }

  return violations;
}
