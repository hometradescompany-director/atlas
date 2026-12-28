import type {
  PublicAtlasProjection,
  PublicAtlasNode,
} from "./public-projection";

export interface PublicAtlasPath {
  ids: string[];
  nodes: PublicAtlasNode[];
  complete: boolean;
  breakAt: string | null;
}

/**
 * Walk declared containment toward the Atlas root.
 *
 * The path is intentionally conservative: it follows only explicit projected
 * edges. A missing parent edge is returned as an incomplete path rather than
 * reconstructed from labels, kinds or geometry.
 */
export function publicAtlasContainmentPath(
  projection: PublicAtlasProjection,
  subjectId: string,
): PublicAtlasPath {
  const byId = new Map(projection.nodes.map((node) => [node.id, node]));
  const incoming = new Map(
    projection.edges.map((edge) => [edge.toId, edge.fromId]),
  );

  const subject = byId.get(subjectId);
  if (!subject) {
    return {
      ids: [],
      nodes: [],
      complete: false,
      breakAt: subjectId,
    };
  }

  const reversed: PublicAtlasNode[] = [];
  const seen = new Set<string>();
  let cursor: string | null = subject.id;
  let breakAt: string | null = null;

  while (cursor) {
    if (seen.has(cursor)) {
      breakAt = cursor;
      break;
    }
    seen.add(cursor);

    const node = byId.get(cursor);
    if (!node) {
      breakAt = cursor;
      break;
    }
    reversed.push(node);

    if (cursor === projection.root.id) break;

    const parent = incoming.get(cursor);
    if (!parent) {
      breakAt = cursor;
      break;
    }
    cursor = parent;
  }

  const nodes = reversed.reverse();
  return {
    ids: nodes.map((node) => node.id),
    nodes,
    complete:
      breakAt === null &&
      nodes.length > 0 &&
      nodes[0].id === projection.root.id,
    breakAt,
  };
}
