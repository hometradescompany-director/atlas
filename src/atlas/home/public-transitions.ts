import type {
  PublicAtlasEdge,
  PublicAtlasNode,
  PublicAtlasProjection,
} from "./public-projection";

export type PublicAtlasTransitionKind =
  | "node-appeared"
  | "node-disappeared"
  | "standing-changed"
  | "signal-changed"
  | "surface-changed"
  | "absence-changed"
  | "edge-appeared"
  | "edge-disappeared"
  | "edge-strain-changed";

export interface PublicAtlasTransition {
  id: string;
  kind: PublicAtlasTransitionKind;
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

function nodeTransition(
  kind: PublicAtlasTransitionKind,
  node: PublicAtlasNode,
  before: string | null,
  after: string | null,
): PublicAtlasTransition {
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

function edgeTransition(
  kind: PublicAtlasTransitionKind,
  edge: PublicAtlasEdge,
  nodes: Map<string, PublicAtlasNode>,
  before: string | null,
  after: string | null,
): PublicAtlasTransition {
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
 * spine. It merely describes what changed between two observations of the
 * projection so a renderer can make the transition legible.
 */
export function diffPublicAtlas(
  before: PublicAtlasProjection,
  after: PublicAtlasProjection,
): PublicAtlasTransition[] {
  const out: PublicAtlasTransition[] = [];
  const beforeNodes = nodeMap(before);
  const afterNodes = nodeMap(after);
  const beforeEdges = edgeMap(before);
  const afterEdges = edgeMap(after);

  for (const node of after.nodes) {
    const prior = beforeNodes.get(node.id);
    if (!prior) {
      out.push(nodeTransition("node-appeared", node, null, node.standing));
      continue;
    }

    if (prior.standing !== node.standing) {
      out.push(
        nodeTransition("standing-changed", node, prior.standing, node.standing),
      );
    }

    const beforeSignal = signalDigest(prior);
    const afterSignal = signalDigest(node);
    if (beforeSignal !== afterSignal) {
      out.push(
        nodeTransition(
          "signal-changed",
          node,
          prior.tone ?? (prior.signals.length ? "signals" : "none"),
          node.tone ?? (node.signals.length ? "signals" : "none"),
        ),
      );
    }

    if ((prior.to ?? null) !== (node.to ?? null)) {
      out.push(
        nodeTransition(
          "surface-changed",
          node,
          prior.to ?? null,
          node.to ?? null,
        ),
      );
    }

    if ((prior.absence ?? null) !== (node.absence ?? null)) {
      out.push(
        nodeTransition(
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
      out.push(nodeTransition("node-disappeared", node, node.standing, null));
    }
  }

  for (const edge of after.edges) {
    const prior = beforeEdges.get(edge.id);
    if (!prior) {
      out.push(
        edgeTransition(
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
        edgeTransition(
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
        edgeTransition(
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

export function transitionNodeIds(
  transitions: readonly PublicAtlasTransition[],
): Set<string> {
  return new Set(
    transitions
      .filter((transition) => !transition.kind.startsWith("edge-"))
      .map((transition) => transition.subjectId),
  );
}
