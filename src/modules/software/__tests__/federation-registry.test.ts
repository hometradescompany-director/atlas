// Product Federation Registry — account-level topology invariants.
import { describe, expect, it } from "vitest";
import {
  FEDERATION_REGISTRY,
  federationFrontDoorUrl,
  federationProjects,
  federationViolations,
  getFederationDeclaration,
} from "@/modules/software/federation";
import { PRODUCT_FEDERATION_CONTRACT } from "@/contracts/product-federation/v0";

const LOVABLE_PROJECT_IDS: Record<string, string> = {
  atlas: "d387b620-9214-499c-9e87-1890a12131ad",
  homeflow: "bf557339-512f-4d4a-bd60-035578465ed6",
  "alice-chess": "f25ea24a-abe5-4aa1-8f38-e6e9718dbda6",
  "world-weaver": "995593f6-bb03-4373-a951-10f637970a0d",
  "founders-compass": "2429f7fa-3f0f-40b1-89d1-365074876afa",
  "reaction-canvas": "c649fc5e-deaf-457e-9240-ab0f3befe210",
  "mythic-companions": "3bf0067a-15dc-4a8e-b246-935d307bcbc6",
  "atlas-harmony-hub": "9daa321e-f5ed-4dfc-a51e-7ca72ae5680c",
  "hub-architect-helper": "7560b936-c217-4100-bfe3-c0492b41c5fe",
  "diamond-defend-fortify": "bec95c8f-0369-45c6-80bb-9dfb0fea11ba",
};

describe("federation registry", () => {
  it("reports Forge receiver code without promoting an unverified live connection", () => {
    const forge = getFederationDeclaration("world-weaver")!;
    expect(forge.atlasMount.entry).toMatchObject({ kind: "known", value: expect.stringContaining("/api/public/v1/events") });
    expect(forge.atlasMount.state).toBe("declared");
    expect(forge.atlasMount.note).toContain("live authenticated producer/receiver roundtrip remains unverified");
    expect(forge.eventHandoff.idempotency.kind).toBe("known");
    expect(forge.eventHandoff.contracts).toContain("atlas-event/v1");
    expect(forge.health.kind).toBe("unknown");
    expect(forge.authority.grantsAuthority).toBe(false);
    expect(forge.provenance.supersedes.join(" ")).toContain("no Atlas receiving endpoint exists");
  });
  it("satisfies every contract invariant", () => {
    expect(federationViolations()).toEqual([]);
  });

  it("declares the ten current Lovable projects with exact ids", () => {
    const projects = federationProjects();
    expect(projects).toHaveLength(10);
    for (const [softwareId, id] of Object.entries(LOVABLE_PROJECT_IDS)) {
      const d = getFederationDeclaration(softwareId);
      expect(d, softwareId).toBeDefined();
      expect(d!.lovableProjectId).toEqual(expect.objectContaining({ kind: "known", value: id }));
    }
  });

  it("never fabricates a project id for an uncreated embodiment", () => {
    for (const softwareId of ["htc-hub", "diamond", "diamond-academia"]) {
      const d = getFederationDeclaration(softwareId)!;
      expect(d.lovableProjectId.kind).toBe("unknown");
    }
  });

  it("records HTC as fused pending extraction with valid standalone absence", () => {
    const htc = getFederationDeclaration("htc-hub")!;
    expect(htc.embodimentState).toBe("fused_pending_extraction");
    expect(htc.standalone.state).toBe("unavailable");
  });

  it("keeps Diamond's standalone embodiment unavailable rather than implemented", () => {
    const d = getFederationDeclaration("diamond")!;
    expect(d.standalone.state).toBe("unavailable");
  });

  it("reconciles Diamond Security Suite as an implemented standalone product boundary", () => {
    const d = getFederationDeclaration("diamond-security-suite")!;
    expect(d.embodimentState).toBe("standalone_only");
    expect(d.lovableProjectId.kind).toBe("unknown");
    expect(d.standalone.state).toBe("implemented");
    expect(d.atlasMount.state).toBe("unavailable");
    expect(d.canonicalTruthOwner).toBe("product");
    expect(d.compatibility.kind).toBe("known");
    expect(d.releaseStatus).toBe("internal");
    expect(d.authority.grantsAuthority).toBe(false);
    expect(d.eventHandoff.direction).toBe("none");
    expect(d.uncertainty.join(" ")).toContain("runtime-expansion");
    expect(d.lineage).toContain("Diamond bounded interface (seed.diamond-bounded-interface)");
  });

  it("keeps the Diamond app, core, and Atlas-local surfaces as distinct identities", () => {
    const app = getFederationDeclaration("diamond-defend-fortify")!;
    const core = getFederationDeclaration("diamond-security-suite")!;
    const atlas = getFederationDeclaration("diamond")!;

    expect(app.lovableProjectId).toEqual(
      expect.objectContaining({ kind: "known", value: "bec95c8f-0369-45c6-80bb-9dfb0fea11ba" }),
    );
    expect(app.standalone.entry).toEqual(
      expect.objectContaining({
        kind: "known",
        value: expect.stringContaining("diamond-defend-fortify"),
      }),
    );
    expect(new Set([app.softwareId, core.softwareId, atlas.softwareId]).size).toBe(3);
    expect(app.standalone.note).toContain("Distinct from Atlas-local");
    expect(app.atlasMount.state).toBe("unknown");
    expect(core.standalone.entry).toEqual(
      expect.objectContaining({
        kind: "known",
        value: expect.stringContaining("diamond-security-suite"),
      }),
    );
    expect(atlas.atlasMount.state).toBe("implemented");
  });

  it("declares Diamond Academia as planned only", () => {
    const d = getFederationDeclaration("diamond-academia")!;
    expect(d.embodimentState).toBe("declared_planned");
    expect(d.atlasMount.state).toBe("unavailable");
  });

  it("keeps Alice Chess's Atlas mount declared, not tested", () => {
    const d = getFederationDeclaration("alice-chess")!;
    expect(d.atlasMount.state).toBe("declared");
    expect(d.canonicalTruthOwner).toBe("product");
  });

  it("leaves the Mythic Companions source-of-truth review unresolved and visible", () => {
    const d = getFederationDeclaration("mythic-companions")!;
    // Superseded 2026-08-28: closed on in-repo transplant evidence.
    expect(d.canonicalTruthOwner).toBe("atlas");
    expect(d.truthOwnerNote.kind).toBe("known");
    expect(d.uncertainty.length).toBeGreaterThan(0);
  });

  it("never lets Atlas own a deep product's domain truth", () => {
    for (const d of FEDERATION_REGISTRY) {
      if (d.classification === "deep_product_holon") expect(d.canonicalTruthOwner).not.toBe("atlas");
    }
  });

  it("preserves superseded claims instead of deleting them", () => {
    const homeflow = getFederationDeclaration("homeflow")!;
    expect(homeflow.provenance.supersedes.join(" ")).toContain("onsite-hero-app");
    const atlas = getFederationDeclaration("atlas")!;
    expect(atlas.provenance.supersedes.join(" ")).toContain("stale");
  });

  it("ratifies the current repository circumference without inventing runtime seams", () => {
    for (const softwareId of ["skills-foundry", "trade-hubs", "property-hubs", "swarm-home-hub"]) {
      const d = getFederationDeclaration(softwareId);
      expect(d, softwareId).toBeDefined();
      expect(d!.standalone.entry.kind).toBe("known");
      expect(d!.atlasMount.state).toBe("unavailable");
      expect(d!.authority.grantsAuthority).toBe(false);
    }

    expect(getFederationDeclaration("trade-hubs")!.embodimentState).toBe("declared_planned");
    expect(getFederationDeclaration("property-hubs")!.embodimentState).toBe("declared_planned");
    expect(getFederationDeclaration("skills-foundry")!.canonicalTruthOwner).toBe("product");
    const swarm = getFederationDeclaration("swarm-home-hub")!;
    expect(swarm.canonicalTruthOwner).toBe("product");
    expect(swarm.embodimentState).toBe("standalone_only");
    expect(swarm.capabilitiesConsumed.map((cap) => cap.scope)).toContain("authority.swarm.residence");
    expect(swarm.eventHandoff.direction).toBe("outbound");
    expect(swarm.eventHandoff.contracts).toContain("atlas-event/v1");
    expect(swarm.eventHandoff.idempotency.kind).toBe("known");
  });

  it("records existing workbench front doors without inventing owners or Atlas connections", () => {
    const evidence = getFederationDeclaration("evidence-drift-workbench")!;
    const readiness = getFederationDeclaration("readiness-board")!;

    expect(evidence.standalone.entry).toEqual(
      expect.objectContaining({
        kind: "known",
        value: expect.stringContaining("appgprj_6afacab99840819184bd4c132a181375"),
      }),
    );
    expect(evidence.standalone.entry).toEqual(
      expect.objectContaining({
        value: expect.stringContaining(
          "endless-project-evidence-workbench.gracefulalchemist.chatgpt.site",
        ),
      }),
    );
    expect(evidence.canonicalTruthOwner).toBe("unresolved");
    expect(evidence.atlasMount.state).toBe("unknown");
    expect(readiness.standalone.entry).toEqual(
      expect.objectContaining({
        kind: "known",
        value: expect.stringContaining("appgprj_6afb50bcb5c48191863021e1efe71686"),
      }),
    );
    expect(readiness.standalone.entry.kind === "known" &&
      federationFrontDoorUrl(readiness.standalone.entry.value)).toBe(
        "https://atlas-build-release-readiness-board.gracefulalchemist.chatgpt.site/",
      );
    expect(readiness.releaseStatus).toBe("published");
    expect(readiness.atlasMount.state).toBe("unknown");
  });

  it("only exposes credential-free HTTPS front-door links", () => {
    expect(
      federationFrontDoorUrl(
        "Site https://endless-project-evidence-workbench.gracefulalchemist.chatgpt.site",
      ),
    ).toBe("https://endless-project-evidence-workbench.gracefulalchemist.chatgpt.site/");
    expect(federationFrontDoorUrl("saved version 1; no live URL returned")).toBeNull();
    expect(federationFrontDoorUrl("http://example.com")).toBeNull();
    expect(federationFrontDoorUrl("javascript:alert(1)")).toBeNull();
  });

  it("maps the World Weaver app source separately from Media Forge core", () => {
    const d = getFederationDeclaration("world-weaver")!;
    expect(d.standalone.entry.kind).toBe("known");
    if (d.standalone.entry.kind === "known") {
      expect(d.standalone.entry.value).toContain("neural-forge-scape");
    }
    expect(d.standalone.note).toContain("Media Forge is a separate core repository");
    expect(d.lineage).toContain("Media Forge");
  });

  it("records the Swarm Chromium workbench as local-only, not an Atlas integration", () => {
    const d = getFederationDeclaration("swarm-home-hub")!;
    expect(d.standalone.evidence).toContainEqual(
      expect.objectContaining({
        source: "hometradescompany-director/Swarm-Home-Hub PR #509 (merged 2026-11-23)",
        kind: "code",
      }),
    );
    expect(d.standalone.note).toContain("synthetic local workshop");
    expect(d.standalone.note).toContain("hosted Atlas/World Weaver integration is not claimed");
    expect(d.atlasMount.state).toBe("unavailable");
  });

  it("tags every declaration with the v0 contract", () => {
    for (const d of FEDERATION_REGISTRY) expect(d.contract).toBe(PRODUCT_FEDERATION_CONTRACT);
  });

  it("opens the Chromium capability source under Swarm without creating a second product", () => {
    const swarm = getFederationDeclaration("swarm-home-hub")!;
    const browser = swarm.capabilitiesOffered.find((c) => c.scope === "browser_workbench.local");
    expect(browser).toBeDefined();
    expect(browser!.entry?.kind === "known" && federationFrontDoorUrl(browser!.entry.value)).toBe(
      "https://github.com/hometradescompany-director/Swarm-Home-Hub/blob/f7a0b8e3cdfe6e7c4960da5924db78c25263f2a7/docs/BROWSER_WORKBENCH.md",
    );
    expect(browser!.note).toContain("local-only");
    expect(swarm.atlasMount.state).toBe("unavailable");
    expect(getFederationDeclaration("swarm-chromium-workbench")).toBeUndefined();
  });
});

