// Cosmos — public visualization / graph interop projections.
//
// These are projections only. Atlas remains the source of truth.
// No external renderer, database, or provider gains authority by consuming them.

export interface InteropNode {
  id: string;
  kind: string;
  label: string;
  occurredAt?: string;
  [key: string]: string | number | boolean | null | undefined;
}

export interface InteropEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
  [key: string]: string | number | boolean | null | undefined;
}

export interface InteropGraph {
  nodes: readonly InteropNode[];
  edges: readonly InteropEdge[];
}

export interface CosmographNode {
  id: string;
  atlas_kind: string;
  atlas_label: string;
  occurred_at?: string;
}

export interface CosmographLink {
  id: string;
  source: string;
  target: string;
  relation: string;
}

export interface CosmographProjection {
  points: CosmographNode[];
  links: CosmographLink[];
  derivative: true;
  grantsAuthority: false;
}

/**
 * Shape Atlas graph data for Cosmograph without importing or bundling
 * Cosmograph itself. This keeps the commercial-license decision explicit.
 */
export function toCosmographProjection(graph: InteropGraph): CosmographProjection {
  return {
    points: graph.nodes.map((node) => ({
      id: node.id,
      atlas_kind: node.kind,
      atlas_label: node.label,
      ...(node.occurredAt ? { occurred_at: node.occurredAt } : {}),
    })),
    links: graph.edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      relation: edge.relation,
    })),
    derivative: true,
    grantsAuthority: false,
  };
}

export interface Neo4jNodeRow {
  id: string;
  labels: string[];
  properties: Record<string, string | number | boolean | null>;
}

export interface Neo4jRelationshipRow {
  id: string;
  startId: string;
  endId: string;
  type: string;
  properties: Record<string, string | number | boolean | null>;
}

export interface Neo4jProjection {
  nodes: Neo4jNodeRow[];
  relationships: Neo4jRelationshipRow[];
  derivative: true;
  grantsAuthority: false;
}

function safeNeo4jType(input: string): string {
  const normalized = input
    .trim()
    .replace(/[^A-Za-z0-9_]/g, "_")
    .replace(/^([0-9])/, "_$1")
    .toUpperCase();
  return normalized || "RELATED_TO";
}

/**
 * Produce a driver-neutral Neo4j import shape.
 *
 * This intentionally does not connect to a database or carry credentials.
 * A future bounded transport can hand these rows to the official driver.
 */
export function toNeo4jProjection(graph: InteropGraph): Neo4jProjection {
  return {
    nodes: graph.nodes.map((node) => ({
      id: node.id,
      labels: ["AtlasProjection", safeNeo4jType(node.kind)],
      properties: {
        atlas_id: node.id,
        atlas_kind: node.kind,
        label: node.label,
        ...(node.occurredAt ? { occurred_at: node.occurredAt } : {}),
        derivative: true,
      },
    })),
    relationships: graph.edges.map((edge) => ({
      id: edge.id,
      startId: edge.source,
      endId: edge.target,
      type: safeNeo4jType(edge.relation),
      properties: {
        atlas_edge_id: edge.id,
        relation: edge.relation,
        derivative: true,
      },
    })),
    derivative: true,
    grantsAuthority: false,
  };
}
