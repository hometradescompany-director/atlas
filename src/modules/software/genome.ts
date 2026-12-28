// Atlas Genome — read-only projection over canonical registries.
import { CAMPAIGN_IDENTITIES, CAMPAIGN_ROOT, type CampaignIdentity } from "./campaign-identity";
import { buildCosmos, findNode } from "@/modules/cosmos/build";
import { FEDERATION_REGISTRY } from "./federation";
import { HOLON_SECTORS, HOLON_TEMPLATES } from "@/modules/holons/taxonomy";
import { HOLON_STAGES } from "@/modules/holons/stages";

export const ATLAS_GENOME_PROJECTION = "AtlasGenomeProjection/v0" as const;
export type GenomeStanding = "declared" | "implemented" | "tested" | "unknown" | "template";

export interface GenomeNode {
  readonly id: string;
  readonly label: string;
  readonly kind: "root" | "campaign" | "software" | "holon-sector" | "holon-template" | "cosmos-body" | "holon-stage" | "typed-absence";
  readonly standing: GenomeStanding;
  readonly grantsAuthority: false;
  readonly truthOwner?: string;
  readonly source: string;
}
export interface GenomeEdge {
  readonly from: string;
  readonly to: string;
  readonly relationship: "stewards" | "groups" | "references" | "contains" | "has-stage";
}
export interface AtlasGenome {
  readonly schema: typeof ATLAS_GENOME_PROJECTION;
  readonly nodes: readonly GenomeNode[];
  readonly edges: readonly GenomeEdge[];
  readonly stages: typeof HOLON_STAGES;
  readonly summary: { readonly products: number; readonly campaigns: number; readonly holonTemplates: number; readonly typedAbsences: number };
}

function edgeStanding(state: string): GenomeStanding {
  if (state === "tested") return "tested";
  if (state === "implemented") return "implemented";
  if (state === "unknown" || state === "unavailable") return "unknown";
  return "declared";
}

export function buildAtlasGenome(
  campaigns: readonly CampaignIdentity[] = CAMPAIGN_IDENTITIES,
): AtlasGenome {
  const nodes: GenomeNode[] = [{
    id: "root:endless-technologies", label: CAMPAIGN_ROOT.label, kind: "root",
    standing: "declared", grantsAuthority: false, source: CAMPAIGN_ROOT.provenance.source,
  }];
  const edges: GenomeEdge[] = [];
  const cosmos = buildCosmos();
  const softwareIds = new Set(FEDERATION_REGISTRY.map((product) => product.softwareId));

  // Multiple references to one canonical body or missing ID share one node;
  // their individual campaign relationships are retained.
  function addReferencedNode(node: GenomeNode) {
    if (!nodes.some((candidate) => candidate.id === node.id)) nodes.push(node);
  }

  for (const campaign of campaigns) {
    const campaignId = "campaign:" + campaign.id;
    nodes.push({ id: campaignId, label: campaign.label, kind: "campaign", standing: "declared", grantsAuthority: false, source: "src/modules/software/campaign-identity.ts" });
    edges.push({ from: "root:endless-technologies", to: campaignId, relationship: "stewards" });
    for (const member of campaign.members) {
      if (member.ref.kind === "software") {
        const softwareId = member.ref.softwareId;
        const id = softwareIds.has(softwareId)
          ? "software:" + softwareId
          : "typed-absence:software:" + softwareId;
        if (!softwareIds.has(softwareId)) {
          addReferencedNode({
            id, label: member.label, kind: "typed-absence", standing: "unknown",
            grantsAuthority: false, source: "src/modules/software/federation.ts",
          });
        }
        edges.push({ from: campaignId, to: id, relationship: "references" });
      } else if (member.ref.kind === "cosmos") {
        const body = findNode(cosmos.universe, member.ref.bodyId);
        const id = body ? "cosmos:" + body.id : "typed-absence:cosmos:" + member.ref.bodyId;
        addReferencedNode({
          id, label: body?.label ?? member.label, kind: body ? "cosmos-body" : "typed-absence",
          standing: body ? "declared" : "unknown", grantsAuthority: false,
          source: body?.source ?? "src/modules/cosmos/build.ts",
        });
        edges.push({ from: campaignId, to: id, relationship: "references" });
      } else {
        const id = "typed-absence:" + campaign.id + ":" + member.label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        nodes.push({ id, label: member.label, kind: "typed-absence", standing: "unknown", grantsAuthority: false, source: "src/modules/software/campaign-identity.ts" });
        edges.push({ from: campaignId, to: id, relationship: "references" });
      }
    }
  }

  for (const product of FEDERATION_REGISTRY) {
    nodes.push({
      id: "software:" + product.softwareId, label: product.displayName, kind: "software",
      standing: edgeStanding(product.atlasMount.state), grantsAuthority: false,
      truthOwner: product.canonicalTruthOwner, source: "src/modules/software/federation.ts",
    });
  }
  for (const sector of HOLON_SECTORS) {
    const sectorId = "holon-sector:" + sector.id;
    nodes.push({ id: sectorId, label: sector.title, kind: "holon-sector", standing: "declared", grantsAuthority: false, source: "src/modules/holons/taxonomy.ts" });
    edges.push({ from: "root:endless-technologies", to: sectorId, relationship: "groups" });
  }
  for (const template of HOLON_TEMPLATES) {
    const templateId = "holon-template:" + template.number;
    nodes.push({ id: templateId, label: template.displayName, kind: "holon-template", standing: "template", grantsAuthority: false, source: "src/modules/holons/taxonomy.ts" });
    edges.push({ from: "holon-sector:" + template.sector, to: templateId, relationship: "contains" });
    edges.push({ from: templateId, to: "stage:" + template.maturityState, relationship: "has-stage" });
  }
  for (const stage of HOLON_STAGES) {
    nodes.push({ id: "stage:" + stage, label: stage.replace(/_/g, " "), kind: "holon-stage", standing: "declared", grantsAuthority: false, source: "src/modules/holons/stages.ts" });
  }

  const ids = new Set(nodes.map((node) => node.id));
  if (ids.size !== nodes.length) throw new Error("Atlas Genome contains duplicate node IDs");
  for (const edge of edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to)) {
      throw new Error("Atlas Genome contains an unresolved edge: " + edge.from + " -> " + edge.to);
    }
  }
  return {
    schema: ATLAS_GENOME_PROJECTION, nodes, edges, stages: HOLON_STAGES,
    summary: {
      products: FEDERATION_REGISTRY.length, campaigns: campaigns.length,
      holonTemplates: HOLON_TEMPLATES.length,
      typedAbsences: nodes.filter((node) => node.kind === "typed-absence").length,
    },
  };
}

export const ATLAS_GENOME_INVARIANTS = [
  "The projection owns no canonical identity or domain truth.",
  "Every node is non-authoritative; only delegated runtime boundaries can grant action.",
  "Holon templates remain templates, never implied live agents.",
  "Unresolved members remain visible as typed absences.",
] as const;
