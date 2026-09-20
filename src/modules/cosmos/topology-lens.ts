import type {
  CosmosLuminosity,
  CosmosMap,
  CosmosNode,
} from "./types";
import {
  TOPOLOGY_LENS_CONTRACT,
  type TopologyLensProjection,
  type TopologyLensStanding,
} from "@/atlas/topology/lens";

function standing(luminosity: CosmosLuminosity): TopologyLensStanding {
  switch (luminosity) {
    case "bright":
      return "live";
    case "lit":
      return "partial";
    case "dim":
      return "declared";
    case "dark":
      return "unknown";
  }
}

function flatten(
  node: CosmosNode,
  parentId: string | null,
  depth: number,
  nodes: TopologyLensProjection["nodes"],
  relations: TopologyLensProjection["relations"],
) {
  nodes.push({
    id: node.id,
    kind: node.kind,
    label: node.label,
    blurb: node.blurb,
    source: node.source,
    standing: standing(node.luminosity),
    parentId,
    to: node.to ?? null,
    depth,
  });

  for (const child of node.children) {
    relations.push({
      id: "contains:" + node.id + "->" + child.id,
      fromId: node.id,
      toId: child.id,
      kind: "contains",
      label: "contains",
      source: "Cosmos hierarchy projection",
    });
    flatten(child, node.id, depth + 1, nodes, relations);
  }
}

/** Adapt the canonical Cosmos structure into the shared topology-lens contract. */
export function cosmosTopologyLens(map: CosmosMap): TopologyLensProjection {
  const nodes: TopologyLensProjection["nodes"] = [];
  const relations: TopologyLensProjection["relations"] = [];

  flatten(map.universe, null, 0, nodes, relations);

  for (const constellation of map.constellations) {
    relations.push({
      id:
        "subscribes:" +
        constellation.fromGalaxyId +
        "->" +
        constellation.toGalaxyId +
        ":" +
        (constellation.registryKind ?? constellation.pattern ?? "declared"),
      fromId: constellation.fromGalaxyId,
      toId: constellation.toGalaxyId,
      kind: "subscribes",
      label: constellation.reason,
      source: "Cosmos constellation projection",
    });
  }

  return {
    contract: TOPOLOGY_LENS_CONTRACT,
    lensId: "cosmos",
    label: "Cosmos",
    rootId: map.universe.id,
    nodes,
    relations,
    boundary:
      "Cosmos is a read-only projection of domains, consoles, modules, registries and declared cross-domain subscriptions.",
  };
}
