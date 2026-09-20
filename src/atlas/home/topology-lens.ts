import type { AtlasStanding } from "./model";
import type { PublicAtlasProjection } from "./public-projection";
import {
  TOPOLOGY_LENS_CONTRACT,
  type TopologyLensProjection,
  type TopologyLensStanding,
} from "@/atlas/topology/lens";

function standing(standing: AtlasStanding): TopologyLensStanding {
  switch (standing) {
    case "live-registered":
      return "live";
    case "known-not-registered":
      return "partial";
    case "projected-or-derived":
      return "derived";
    case "unknown":
      return "unknown";
  }
}

/** Adapt Atlas Home's public projection into the shared topology-lens contract. */
export function atlasHomeTopologyLens(
  projection: PublicAtlasProjection,
): TopologyLensProjection {
  return {
    contract: TOPOLOGY_LENS_CONTRACT,
    lensId: "atlas-home",
    label: "Atlas Home",
    rootId: projection.root.id,
    boundary:
      "Atlas Home is a read-only projection over declared Atlas identities, standing, signals and containment.",
    nodes: projection.nodes.map((node) => ({
      id: node.id,
      kind: node.kind,
      label: node.label,
      blurb: node.blurb,
      source: node.source,
      standing: standing(node.standing),
      parentId: node.parentId ?? (node.id === projection.root.id ? null : projection.root.id),
      to: node.to ?? null,
      depth:
        node.kind === "atlas"
          ? 0
          : node.kind === "hub"
            ? 1
            : node.kind === "domain"
              ? 2
              : 3,
    })),
    relations: projection.edges.map((edge) => ({
      id: edge.id,
      fromId: edge.fromId,
      toId: edge.toId,
      kind: "contains",
      label: edge.strained ? "contains · strained" : "contains",
      source: "Atlas Home spatial projection",
    })),
  };
}
