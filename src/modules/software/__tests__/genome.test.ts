import { describe, expect, it } from "vitest";
import { FEDERATION_REGISTRY } from "@/modules/software/federation";
import { CAMPAIGN_IDENTITIES } from "@/modules/software/campaign-identity";
import { HOLON_TEMPLATES } from "@/modules/holons/taxonomy";
import { HOLON_STAGES } from "@/modules/holons/stages";
import { buildCosmos, findNode } from "@/modules/cosmos/build";
import { buildAtlasGenome } from "@/modules/software/genome";

describe("Atlas genome projection", () => {
  const genome = buildAtlasGenome();

  it("joins every canonical product without becoming a second registry", () => {
    for (const product of FEDERATION_REGISTRY) {
      expect(genome.nodes.some((node) => node.id === "software:" + product.softwareId)).toBe(true);
    }
    expect(genome.summary.products).toBe(FEDERATION_REGISTRY.length);
    expect(genome.summary.campaigns).toBe(CAMPAIGN_IDENTITIES.length);
  });

  it("carries every founding Holon as a template, not a live agent", () => {
    expect(genome.summary.holonTemplates).toBe(HOLON_TEMPLATES.length);
    expect(HOLON_TEMPLATES).toHaveLength(187);
    const templates = genome.nodes.filter((node) => node.kind === "holon-template");
    expect(templates).toHaveLength(187);
    expect(templates.every((node) => node.standing === "template")).toBe(true);
  });

  it("grants no authority through topology", () => {
    expect(genome.nodes.every((node) => node.grantsAuthority === false)).toBe(true);
  });

  it("uses stable unique ids and only resolvable edges", () => {
    const ids = genome.nodes.map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    const known = new Set(ids);
    for (const edge of genome.edges) {
      expect(known.has(edge.from), edge.from).toBe(true);
      expect(known.has(edge.to), edge.to).toBe(true);
    }
  });

  it("resolves real Cosmos bodies and separates lifecycle vocabulary from absences", () => {
    const cosmos = buildCosmos();
    for (const campaign of CAMPAIGN_IDENTITIES) {
      const refs = genome.edges.filter(
        (edge) => edge.from === "campaign:" + campaign.id && edge.relationship === "references",
      );
      expect(refs).toHaveLength(campaign.members.length);
      for (const member of campaign.members) {
        if (member.ref.kind !== "cosmos") continue;
        const body = findNode(cosmos.universe, member.ref.bodyId);
        expect(body).toBeDefined();
        const node = genome.nodes.find((candidate) => candidate.id === "cosmos:" + body!.id);
        expect(node).toMatchObject({ kind: "cosmos-body", label: body!.label, grantsAuthority: false });
        expect(refs.some((edge) => edge.to === node?.id)).toBe(true);
      }
    }
    for (const stage of HOLON_STAGES) {
      expect(genome.nodes.find((node) => node.id === "stage:" + stage)).toMatchObject({
        kind: "holon-stage",
        standing: "declared",
        grantsAuthority: false,
      });
    }
  });

  it("retains unresolved software and Cosmos references instead of silently dropping edges", () => {
    const campaign = CAMPAIGN_IDENTITIES[0]!;
    const fixture = {
      ...campaign,
      members: [
        ...campaign.members,
        { label: "Missing software", blurb: "Synthetic fixture", ref: { kind: "software" as const, softwareId: "missing-fixture" } },
        { label: "Missing Cosmos", blurb: "Synthetic fixture", ref: { kind: "cosmos" as const, bodyId: "domain:missing-fixture" } },
      ],
    };
    const projection = buildAtlasGenome([fixture]);
    const refs = projection.edges.filter(
      (edge) => edge.from === "campaign:" + campaign.id && edge.relationship === "references",
    );
    expect(refs).toHaveLength(fixture.members.length);
    for (const id of ["typed-absence:software:missing-fixture", "typed-absence:cosmos:domain:missing-fixture"]) {
      expect(projection.nodes.find((node) => node.id === id)).toMatchObject({
        kind: "typed-absence", standing: "unknown", grantsAuthority: false,
      });
      expect(refs.some((edge) => edge.to === id)).toBe(true);
    }
  });

  it("keeps missing campaign members visible", () => {
    expect(genome.summary.typedAbsences).toBeGreaterThan(0);
    expect(genome.nodes.some((node) => node.kind === "typed-absence" && node.standing === "unknown")).toBe(true);
  });
});
