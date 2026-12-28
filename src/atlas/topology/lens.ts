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
  const byId = new Map<string, TopologyLensNode>();

  for (const node of projection.nodes) {
    if (ids.has(node.id)) violations.push(`duplicate node identity: ${node.id}`);
    ids.add(node.id);
    byId.set(node.id, node);
  }

  const root = byId.get(projection.rootId);
  if (!root) {
    violations.push(`root identity not present: ${projection.rootId}`);
  } else if (root.parentId !== null) {
    violations.push(`root identity has parent: ${projection.rootId} -> ${root.parentId}`);
  }

  for (const node of projection.nodes) {
    if (node.parentId && !ids.has(node.parentId)) {
      violations.push(`missing parent ${node.parentId} for ${node.id}`);
    }
    if (node.parentId === node.id) {
      violations.push(`self parent: ${node.id}`);
    }

    const seen = new Set<string>();
    let cursor: string | null = node.id;
    while (cursor) {
      if (seen.has(cursor)) {
        violations.push(`parent cycle from ${node.id} through ${cursor}`);
        break;
      }
      seen.add(cursor);
      cursor = byId.get(cursor)?.parentId ?? null;
    }
  }

  const relationIds = new Set<string>();
  for (const relation of projection.relations) {
    if (relationIds.has(relation.id)) {
      violations.push(`duplicate relation identity: ${relation.id}`);
    }
    relationIds.add(relation.id);

    if (!ids.has(relation.fromId)) {
      violations.push(`relation ${relation.id} missing from identity ${relation.fromId}`);
    }
    if (!ids.has(relation.toId)) {
      violations.push(`relation ${relation.id} missing to identity ${relation.toId}`);
    }
  }

  return [...new Set(violations)];
}


export interface TopologyLensSharedIdentity {
  id: string;
  leftLabel: string;
  rightLabel: string;
  labelsAgree: boolean;
}

export interface TopologyLensIdentityReconciliation {
  leftLensId: string;
  rightLensId: string;
  shared: TopologyLensSharedIdentity[];
  leftOnly: string[];
  rightOnly: string[];
  labelConflicts: TopologyLensSharedIdentity[];
}

/**
 * Reconcile two lenses by exact stable identity only.
 *
 * No fuzzy matching, label matching or alias inference is allowed here. If two
 * projections use different IDs for what a human suspects is the same thing,
 * that remains an unresolved correspondence until an authoritative mapping
 * exists.
 */
export function reconcileTopologyLensIdentities(
  left: TopologyLensProjection,
  right: TopologyLensProjection,
): TopologyLensIdentityReconciliation {
  const leftById = new Map(left.nodes.map((node) => [node.id, node]));
  const rightById = new Map(right.nodes.map((node) => [node.id, node]));

  const shared = [...leftById.keys()]
    .filter((id) => rightById.has(id))
    .sort()
    .map((id) => {
      const leftNode = leftById.get(id)!;
      const rightNode = rightById.get(id)!;
      return {
        id,
        leftLabel: leftNode.label,
        rightLabel: rightNode.label,
        labelsAgree: leftNode.label === rightNode.label,
      };
    });

  return {
    leftLensId: left.lensId,
    rightLensId: right.lensId,
    shared,
    leftOnly: [...leftById.keys()].filter((id) => !rightById.has(id)).sort(),
    rightOnly: [...rightById.keys()].filter((id) => !leftById.has(id)).sort(),
    labelConflicts: shared.filter((identity) => !identity.labelsAgree),
  };
}
