import type {
  PublicAtlasEdge,
  PublicAtlasNode,
  PublicAtlasProjection,
} from "./public-projection";

export type PublicAtlasProjectionDeltaKind =
  | "node-appeared"
  | "node-disappeared"
  | "standing-changed"
  | "signal-changed"
  | "surface-changed"
  | "absence-changed"
  | "edge-appeared"
  | "edge-disappeared"
  | "edge-strain-changed";

export interface PublicAtlasProjectionDelta {
  id: string;
  kind: PublicAtlasProjectionDeltaKind;
  subjectId: string;
  label: string;
  before: string | null;
  after: string | null;
}

function signalDigest(node: PublicAtlasNode): string {
  return node.signals
    .map((signal) =>
      [
        signal.id,
        signal.tone,
        signal.label,
        signal.detail,
        signal.basis,
      ].join(":"),
    )
    .sort()
    .join("|");
}

function nodeMap(projection: PublicAtlasProjection) {
  return new Map(projection.nodes.map((node) => [node.id, node]));
}

function edgeMap(projection: PublicAtlasProjection) {
  return new Map(projection.edges.map((edge) => [edge.id, edge]));
}

function nodeDelta(
  kind: PublicAtlasProjectionDeltaKind,
  node: PublicAtlasNode,
  before: string | null,
  after: string | null,
): PublicAtlasProjectionDelta {
  return {
    id: `${kind}:${node.id}:${before ?? "-"}->${after ?? "-"}`,
    kind,
    subjectId: node.id,
    label: node.label,
    before,
    after,
  };
}

function edgeLabel(edge: PublicAtlasEdge, nodes: Map<string, PublicAtlasNode>) {
  const from = nodes.get(edge.fromId)?.label ?? edge.fromId;
  const to = nodes.get(edge.toId)?.label ?? edge.toId;
  return `${from} → ${to}`;
}

function edgeDelta(
  kind: PublicAtlasProjectionDeltaKind,
  edge: PublicAtlasEdge,
  nodes: Map<string, PublicAtlasNode>,
  before: string | null,
  after: string | null,
): PublicAtlasProjectionDelta {
  return {
    id: `${kind}:${edge.id}:${before ?? "-"}->${after ?? "-"}`,
    kind,
    subjectId: edge.id,
    label: edgeLabel(edge, nodes),
    before,
    after,
  };
}

/**
 * Compare two already-derived Atlas public projections.
 *
 * This function is deliberately view-only. It does not infer causality, assign
 * event identity, persist history, or emit anything onto the Atlas event
 * spine. It describes only a projection delta between two observations.
 *
 * A delta is strictly weaker than WitnessedTransition/v1. Renderers may make a
 * delta legible, but only an evidence-bearing source contract may establish an
 * attributable transition.
 */
export function diffPublicAtlasProjection(
  before: PublicAtlasProjection,
  after: PublicAtlasProjection,
): PublicAtlasProjectionDelta[] {
  const out: PublicAtlasProjectionDelta[] = [];
  const beforeNodes = nodeMap(before);
  const afterNodes = nodeMap(after);
  const beforeEdges = edgeMap(before);
  const afterEdges = edgeMap(after);

  for (const node of after.nodes) {
    const prior = beforeNodes.get(node.id);
    if (!prior) {
      out.push(nodeDelta("node-appeared", node, null, node.standing));
      continue;
    }

    if (prior.standing !== node.standing) {
      out.push(
        nodeDelta("standing-changed", node, prior.standing, node.standing),
      );
    }

    const beforeSignal = signalDigest(prior);
    const afterSignal = signalDigest(node);
    if (beforeSignal !== afterSignal) {
      out.push(
        nodeDelta(
          "signal-changed",
          node,
          prior.tone ?? (prior.signals.length ? "signals" : "none"),
          node.tone ?? (node.signals.length ? "signals" : "none"),
        ),
      );
    }

    if ((prior.to ?? null) !== (node.to ?? null)) {
      out.push(
        nodeDelta(
          "surface-changed",
          node,
          prior.to ?? null,
          node.to ?? null,
        ),
      );
    }

    if ((prior.absence ?? null) !== (node.absence ?? null)) {
      out.push(
        nodeDelta(
          "absence-changed",
          node,
          prior.absence ?? null,
          node.absence ?? null,
        ),
      );
    }
  }

  for (const node of before.nodes) {
    if (!afterNodes.has(node.id)) {
      out.push(nodeDelta("node-disappeared", node, node.standing, null));
    }
  }

  for (const edge of after.edges) {
    const prior = beforeEdges.get(edge.id);
    if (!prior) {
      out.push(
        edgeDelta(
          "edge-appeared",
          edge,
          afterNodes,
          null,
          edge.kind,
        ),
      );
      continue;
    }

    if (prior.strained !== edge.strained) {
      out.push(
        edgeDelta(
          "edge-strain-changed",
          edge,
          afterNodes,
          prior.strained ? "strained" : "steady",
          edge.strained ? "strained" : "steady",
        ),
      );
    }
  }

  for (const edge of before.edges) {
    if (!afterEdges.has(edge.id)) {
      out.push(
        edgeDelta(
          "edge-disappeared",
          edge,
          beforeNodes,
          edge.kind,
          null,
        ),
      );
    }
  }

  return out.sort(
    (a, b) =>
      a.subjectId.localeCompare(b.subjectId) ||
      a.kind.localeCompare(b.kind) ||
      a.id.localeCompare(b.id),
  );
}

export function projectionDeltaNodeIds(
  deltas: readonly PublicAtlasProjectionDelta[],
): Set<string> {
  return new Set(
    deltas
      .filter((delta) => !delta.kind.startsWith("edge-"))
      .map((delta) => delta.subjectId),
  );
}


export function projectionDeltaEdgeIds(
  deltas: readonly PublicAtlasProjectionDelta[],
): Set<string> {
  return new Set(
    deltas
      .filter((delta) => delta.kind.startsWith("edge-"))
      .map((delta) => delta.subjectId),
  );
}
