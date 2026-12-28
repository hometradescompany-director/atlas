// Software Hub — repository / product ancestry projection.
//
// This is a VIEW over existing repository observations, federation declarations,
// campaign identity and source-near lineage evidence. It is not a repository
// registry and it does not create Git branches.
//
// WHAT THIS OWNS
//   Nothing authoritative. It owns only the derived tree shape rendered from
//   already-owned identities and explicit lineage edges.
//
// WHAT THIS KNOWS
//   Repository custody observations, campaign grouping, source/import lineage
//   and typed uncertainty.
//
// WHAT IT EMITS
//   Nothing.
//
// WHAT RELATIONSHIPS IT MAINTAINS
//   References only: parent -> child with a typed relationship and standing.
//
// INVARIANT: Git branches are mutable development pointers. They are never used
// as the durable source of product/repository ancestry.

import { CORE_CONSTELLATION } from "./core-constellation";

export const REPOSITORY_ANCESTRY_LENS = "RepositoryAncestryLens/v0" as const;

export type AncestryNodeKind =
  | "ecosystem_root"
  | "repository"
  | "application_surface";

export type AncestryStanding = "observed" | "declared" | "unresolved";

export type AncestryRelation =
  | "ecosystem_member"
  | "source_extracted_from"
  | "developed_inside"
  | "campaign_branch"
  | "application_surface";

export interface AncestryNode {
  id: string;
  label: string;
  kind: AncestryNodeKind;
  softwareId?: string;
  repositoryFullName?: string;
  note: string;
}

export interface AncestryEdge {
  id: string;
  parentId: string;
  childId: string;
  relation: AncestryRelation;
  standing: AncestryStanding;
  evidence: readonly string[];
  note: string;
}

const repositoryFor = (softwareId: string): string | undefined =>
  CORE_CONSTELLATION.find((star) => star.softwareId === softwareId)?.repositoryFullName;

export const REPOSITORY_ANCESTRY_NODES: readonly AncestryNode[] = [
  {
    id: "ecosystem:endless-technologies",
    label: "Endless Technologies",
    kind: "ecosystem_root",
    note:
      "Stewardship / ecosystem root only. This node does not imply legal ownership, source-code parentage or runtime authority.",
  },
  {
    id: "repo:atlas",
    label: "Atlas",
    kind: "repository",
    softwareId: "atlas",
    repositoryFullName: repositoryFor("atlas"),
    note: "Federation host and constitutional/orchestration trunk.",
  },
  {
    id: "repo:diamond-security-suite",
    label: "Diamond Security Suite",
    kind: "repository",
    softwareId: "diamond-security-suite",
    repositoryFullName: repositoryFor("diamond-security-suite"),
    note: "Independent repository with directly documented Atlas import lineage.",
  },
  {
    id: "repo:cropzero",
    label: "CropZero",
    kind: "repository",
    softwareId: "cropzero",
    repositoryFullName: repositoryFor("cropzero"),
    note:
      "Standalone repository observed; federation declaration remains absent. Atlas source records say CropZero was developed inside Atlas while remaining platform-neutral.",
  },
  {
    id: "repo:trade-hubs",
    label: "Trade Hubs",
    kind: "repository",
    softwareId: "trade-hubs",
    repositoryFullName: repositoryFor("trade-hubs"),
    note:
      "ATLAS campaign branch / trade-domain product boundary. Campaign parentage is declared; source-code fork ancestry is not inferred.",
  },
  {
    id: "repo:property-hubs",
    label: "Property Hubs",
    kind: "repository",
    softwareId: "property-hubs",
    repositoryFullName: repositoryFor("property-hubs"),
    note:
      "ATLAS campaign branch. Repository custody exists; implementation depth remains deliberately separate from ancestry.",
  },
  {
    id: "repo:homeflow",
    label: "HomeFlow",
    kind: "repository",
    softwareId: "homeflow",
    repositoryFullName: repositoryFor("homeflow"),
    note:
      "ATLAS campaign member with independent product truth and repository custody; not treated as an Atlas source-code child.",
  },
  {
    id: "repo:media-forge",
    label: "Media Forge",
    kind: "repository",
    softwareId: "world-weaver",
    repositoryFullName: repositoryFor("world-weaver"),
    note:
      "Independent root product. Its own README explicitly says the Forge codebase was never part of Atlas.",
  },
  {
    id: "surface:world-weaver",
    label: "World Weaver",
    kind: "application_surface",
    softwareId: "world-weaver",
    repositoryFullName: repositoryFor("world-weaver"),
    note: "First application/interface surface of Media Forge, not a second repository truth.",
  },
  {
    id: "repo:skills-foundry",
    label: "Skills Foundry",
    kind: "repository",
    softwareId: "skills-foundry",
    repositoryFullName: repositoryFor("skills-foundry"),
    note: "Independent research/procedure programme in the Endless Technologies ecosystem.",
  },
  {
    id: "repo:swarm-home-hub",
    label: "Swarm Home Hub",
    kind: "repository",
    softwareId: "swarm-home-hub",
    repositoryFullName: repositoryFor("swarm-home-hub"),
    note:
      "Standalone operator/product boundary. No source-code parent is asserted by this lens.",
  },
] as const;

export const REPOSITORY_ANCESTRY_EDGES: readonly AncestryEdge[] = [
  {
    id: "edge.endless.atlas",
    parentId: "ecosystem:endless-technologies",
    childId: "repo:atlas",
    relation: "ecosystem_member",
    standing: "declared",
    evidence: ["src/modules/software/campaign-identity.ts"],
    note: "Endless Technologies is the declared stewardship root; Atlas is the kernel/trunk beneath that lens.",
  },
  {
    id: "edge.atlas.diamond",
    parentId: "repo:atlas",
    childId: "repo:diamond-security-suite",
    relation: "source_extracted_from",
    standing: "observed",
    evidence: [
      "hometradescompany-director/diamond-security-suite README.md",
      "Atlas commit 5a1c032e815b9a461cea79d0148fc37d863e2ad0",
    ],
    note:
      "Diamond README records that bounded Diamond modules were imported from Atlas and independently versioned afterward.",
  },
  {
    id: "edge.atlas.cropzero",
    parentId: "repo:atlas",
    childId: "repo:cropzero",
    relation: "developed_inside",
    standing: "observed",
    evidence: [
      "src/cropzero/README.md",
      "hometradescompany-director/CropZero commit f0ea68e949df26b17e2b592b7c59935c4942236f",
    ],
    note:
      "Atlas records CropZero as developed inside Atlas but not of Atlas. The standalone repo exists; an exact extraction/source commit is not asserted here.",
  },
  {
    id: "edge.atlas.trade-hubs",
    parentId: "repo:atlas",
    childId: "repo:trade-hubs",
    relation: "campaign_branch",
    standing: "declared",
    evidence: [
      "src/modules/software/campaign-identity.ts",
      "steward declaration 2026-09-21",
      "hometradescompany-director/trade-hubs README.md",
    ],
    note:
      "Trade Hubs belongs on the ATLAS outward/campaign branch. This is conceptual/product lineage, not a claim that Git history forked from Atlas.",
  },
  {
    id: "edge.atlas.property-hubs",
    parentId: "repo:atlas",
    childId: "repo:property-hubs",
    relation: "campaign_branch",
    standing: "declared",
    evidence: ["src/modules/software/campaign-identity.ts"],
    note: "Property Hubs is grouped under the ATLAS outward identity.",
  },
  {
    id: "edge.atlas.homeflow",
    parentId: "repo:atlas",
    childId: "repo:homeflow",
    relation: "campaign_branch",
    standing: "declared",
    evidence: [
      "src/modules/software/campaign-identity.ts",
      "src/modules/software/federation.ts",
    ],
    note:
      "HomeFlow is an ATLAS campaign member while retaining independent product truth and repository custody.",
  },
  {
    id: "edge.endless.media-forge",
    parentId: "ecosystem:endless-technologies",
    childId: "repo:media-forge",
    relation: "ecosystem_member",
    standing: "declared",
    evidence: [
      "src/modules/software/campaign-identity.ts",
      "hometradescompany-director/media-forge README.md",
    ],
    note:
      "Media Forge sits in the wider ecosystem rather than under Atlas source ancestry. Its README explicitly says no Atlas extraction occurred.",
  },
  {
    id: "edge.media-forge.world-weaver",
    parentId: "repo:media-forge",
    childId: "surface:world-weaver",
    relation: "application_surface",
    standing: "observed",
    evidence: ["hometradescompany-director/media-forge README.md"],
    note: "World Weaver is Media Forge's first application/interface surface.",
  },
  {
    id: "edge.endless.skills-foundry",
    parentId: "ecosystem:endless-technologies",
    childId: "repo:skills-foundry",
    relation: "ecosystem_member",
    standing: "declared",
    evidence: ["src/modules/software/federation-repository-declarations.ts"],
    note: "Independent research/procedure programme; no Atlas source-code parent asserted.",
  },
  {
    id: "edge.endless.swarm",
    parentId: "ecosystem:endless-technologies",
    childId: "repo:swarm-home-hub",
    relation: "ecosystem_member",
    standing: "declared",
    evidence: ["src/modules/software/federation-repository-declarations.ts"],
    note: "Standalone product boundary; source parent remains intentionally unclaimed.",
  },
] as const;

export interface RepositoryAncestryViolation {
  rule: string;
  detail: string;
}

export function repositoryAncestryViolations(
  nodes: readonly AncestryNode[] = REPOSITORY_ANCESTRY_NODES,
  edges: readonly AncestryEdge[] = REPOSITORY_ANCESTRY_EDGES,
): RepositoryAncestryViolation[] {
  const violations: RepositoryAncestryViolation[] = [];
  const nodeIds = new Set(nodes.map((node) => node.id));
  const edgeIds = new Set<string>();

  for (const edge of edges) {
    if (edgeIds.has(edge.id)) {
      violations.push({ rule: "unique-edge-id", detail: edge.id });
    }
    edgeIds.add(edge.id);
    if (!nodeIds.has(edge.parentId)) {
      violations.push({ rule: "parent-exists", detail: edge.id });
    }
    if (!nodeIds.has(edge.childId)) {
      violations.push({ rule: "child-exists", detail: edge.id });
    }
    if (edge.parentId === edge.childId) {
      violations.push({ rule: "no-self-parent", detail: edge.id });
    }
    if (edge.evidence.length === 0) {
      violations.push({ rule: "edge-has-evidence", detail: edge.id });
    }
  }

  const childrenByParent = new Map<string, string[]>();
  for (const edge of edges) {
    childrenByParent.set(edge.parentId, [
      ...(childrenByParent.get(edge.parentId) ?? []),
      edge.childId,
    ]);
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): void => {
    if (visiting.has(id)) {
      violations.push({ rule: "acyclic", detail: id });
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const child of childrenByParent.get(id) ?? []) visit(child);
    visiting.delete(id);
    visited.add(id);
  };
  for (const node of nodes) visit(node.id);

  return violations;
}

export function ancestryChildren(
  parentId: string,
  edges: readonly AncestryEdge[] = REPOSITORY_ANCESTRY_EDGES,
): readonly AncestryEdge[] {
  return edges.filter((edge) => edge.parentId === parentId);
}

export function ancestryParents(
  childId: string,
  edges: readonly AncestryEdge[] = REPOSITORY_ANCESTRY_EDGES,
): readonly AncestryEdge[] {
  return edges.filter((edge) => edge.childId === childId);
}
