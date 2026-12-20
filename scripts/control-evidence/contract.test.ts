import { describe, expect, it } from "vitest";
import {
  CONTROL_EVIDENCE_SCHEMA,
  canonicalControlEvidence,
  sha256Text,
  validateControlEvidence,
} from "./contract.mjs";

const digest = "a".repeat(64);

function validManifest() {
  return {
    schema: "AtlasControlEvidence/v0.1",
    repository: "hometradescompany-director/atlas",
    commit: "1".repeat(40),
    generatedAt: "2026-12-21T00:00:00.000Z",
    generator: { name: "atlas-control-evidence", version: "0.1.0" },
    toolchain: { node: "24.24.0", bun: null },
    sourceContext: null,
    controls: [
      {
        id: "atlas.tsc.security.ci",
        category: "security",
        description: "Repository security workflow configuration",
        standing: "configured",
        evidenceRefs: ["evidence.workflow.security"],
      },
    ],
    workflows: [
      {
        id: "workflow.security-regression",
        path: ".github/workflows/security-regression.yml",
        triggers: ["pull_request", "push_main"],
        standing: "configured",
      },
    ],
    evidence: [
      {
        id: "evidence.workflow.security",
        type: "workflow_configuration",
        standing: "configured",
        locator: ".github/workflows/security-regression.yml",
        sha256: digest,
        observedAt: "2026-12-21T00:00:00.000Z",
        expiresAt: null,
        collectionMethod: "repository_scan",
      },
    ],
    gaps: [],
    assertions: {
      certificationClaimed: false,
      auditorOpinionClaimed: false,
      managementAttestationClaimed: false,
    },
  };
}

describe("AtlasControlEvidence/v0.1 contract", () => {
  it("accepts the minimal valid manifest", () => {
    expect(CONTROL_EVIDENCE_SCHEMA).toBe("AtlasControlEvidence/v0.1");
    expect(validateControlEvidence(validManifest())).toEqual({ valid: true, errors: [] });
  });

  it.each([
    ["unknown top-level key", (m: any) => (m.extra = true), "schema.unknown_key"],
    ["non-Atlas control id", (m: any) => (m.controls[0].id = "cc6.1"), "control.id"],
    ["unknown category", (m: any) => (m.controls[0].category = "trust"), "control.category"],
    ["duplicate evidence id", (m: any) => m.evidence.push({ ...m.evidence[0] }), "id.duplicate"],
    ["unsafe repository path", (m: any) => (m.evidence[0].locator = "../secret"), "locator.unsafe"],
    ["HTTP locator", (m: any) => (m.evidence[0].locator = "http://example.com/run"), "locator.unsafe"],
    ["URL userinfo", (m: any) => (m.evidence[0].locator = "https://user@example.com/run"), "locator.unsafe"],
    ["malformed digest", (m: any) => (m.evidence[0].sha256 = "1234"), "evidence.sha256"],
    ["certification claim", (m: any) => (m.assertions.certificationClaimed = true), "assertion.forbidden"],
  ])("rejects %s", (_name, mutate, code) => {
    const manifest = validManifest();
    mutate(manifest);
    const result = validateControlEvidence(manifest);
    expect(result.valid).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain(code);
  });

  it("requires a typed gap for expired evidence", () => {
    const manifest = validManifest();
    manifest.evidence[0].standing = "expired";
    manifest.evidence[0].expiresAt = "2026-12-20T00:00:00.000Z";

    const result = validateControlEvidence(manifest);

    expect(result.valid).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("evidence.expired_gap_missing");
  });

  it("rejects control standings promoted beyond their referenced evidence", () => {
    const manifest = validManifest();
    manifest.controls[0].standing = "observed_pass";

    const result = validateControlEvidence(manifest);

    expect(result.valid).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("control.standing_unsupported");
  });

  it("binds expired evidence gaps to every affected control", () => {
    const manifest = validManifest();
    manifest.evidence[0].standing = "expired";
    manifest.evidence[0].expiresAt = "2026-12-20T00:00:00.000Z";
    manifest.controls.push({
      id: "atlas.tsc.security.other",
      category: "security",
      description: "Unrelated control",
      standing: "manual_attestation_required",
      evidenceRefs: [],
    });
    manifest.gaps.push({
      id: "gap.expired.unrelated",
      reason: "expired_evidence",
      controlId: "atlas.tsc.security.other",
      requiredEvidence: "Refresh unrelated evidence.",
      ownerClass: "external_provider",
    });

    const result = validateControlEvidence(manifest);

    expect(result.valid).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("evidence.expired_gap_missing");
  });

  it("rejects invalid expiry timing and non-instant timestamps", () => {
    const manifest = validManifest();
    manifest.generatedAt = "2026-12-21";
    let result = validateControlEvidence(manifest);
    expect(result.errors.map((error) => error.code)).toContain("timestamp.invalid");

    manifest.generatedAt = "2026-12-21T00:00:00.000Z";
    manifest.evidence[0].standing = "expired";
    manifest.evidence[0].expiresAt = "2026-12-22T00:00:00.000Z";

    result = validateControlEvidence(manifest);

    expect(result.valid).toBe(false);
    expect(result.errors.map((error) => error.code)).toContain("evidence.expiry_in_future");
  });

  it("canonicalises object and collection ordering deterministically", () => {
    const left = validManifest();
    const secondEvidence = {
      ...left.evidence[0],
      id: "evidence.a",
      locator: "docs/evidence/a.md",
      sha256: "b".repeat(64),
    };
    left.evidence.push(secondEvidence);
    const right = {
      ...left,
      evidence: [...left.evidence].reverse(),
      controls: left.controls.map((control) => ({
        evidenceRefs: control.evidenceRefs,
        standing: control.standing,
        description: control.description,
        category: control.category,
        id: control.id,
      })),
    };

    expect(canonicalControlEvidence(left)).toBe(canonicalControlEvidence(right));
    expect(canonicalControlEvidence(left)).toMatch(/\n$/);
    expect(sha256Text(canonicalControlEvidence(left))).toMatch(/^[a-f0-9]{64}$/);
  });
});
