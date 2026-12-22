import { afterEach, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { canonicalControlEvidence, validateControlEvidence } from "./contract.mjs";
import { generateAtlasControlEvidence } from "./generate.mjs";

const roots: string[] = [];
const commit = "1".repeat(40);
const generatedAt = "2026-12-21T00:00:00.000Z";

function write(root: string, path: string, content: string) {
  const target = join(root, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function fixture(profile: Record<string, unknown> = {}) {
  const root = mkdtempSync(join(tmpdir(), "atlas-control-evidence-"));
  roots.push(root);
  write(root, ".github/workflows/z-last.yml", "name: Z\non:\n  workflow_dispatch:\n");
  write(root, ".github/workflows/a-first.yml", "name: A\non:\n  pull_request:\n  push:\n    branches: [main]\n");
  write(root, "docs/evidence/local.md", "bounded evidence\n");
  write(
    root,
    "control-evidence/atlas-profile.v0.1.json",
    JSON.stringify({
      schema: "AtlasControlEvidenceProfile/v0.1",
      repository: "hometradescompany-director/atlas",
      controls: [
        {
          id: "atlas.tsc.security.workflow-configuration",
          category: "security",
          description: "Workflow configuration is retained as repository evidence.",
          evidencePaths: ["docs/evidence/local.md"],
        },
      ],
      gaps: [
        {
          id: "gap.mtp.paused",
          reason: "paused_integration",
          controlId: "atlas.tsc.security.workflow-configuration",
          requiredEvidence: "Separate human authorization and runtime evidence before MTP activation.",
          ownerClass: "management",
        },
        {
          id: "gap.wsl.missing",
          reason: "missing_evidence",
          controlId: "atlas.tsc.security.workflow-configuration",
          requiredEvidence: "Import a current WSL capability receipt.",
          ownerClass: "operator",
        },
        {
          id: "gap.external.unverified",
          reason: "unverified_external_owner",
          controlId: "atlas.tsc.security.workflow-configuration",
          requiredEvidence: "Verify DNS, Lovable and Azure owners before importing observations.",
          ownerClass: "external_provider",
        },
      ],
      observations: [],
      ...profile,
    }, null, 2),
  );
  return root;
}

afterEach(() => {
  while (roots.length) rmSync(roots.pop()!, { recursive: true, force: true });
  delete process.env.CONTROL_EVIDENCE_SENTINEL_SECRET;
});

describe("Atlas control-evidence generator", () => {
  it("produces stable, valid output with sorted configured workflows and hashed local evidence", async () => {
    const root = fixture();

    const manifest = await generateAtlasControlEvidence({
      root,
      repository: "hometradescompany-director/atlas",
      commit,
      generatedAt,
    });

    expect(validateControlEvidence(manifest).valid).toBe(true);
    expect(manifest.workflows.map((workflow: any) => workflow.path)).toEqual([
      ".github/workflows/a-first.yml",
      ".github/workflows/z-last.yml",
    ]);
    expect(manifest.workflows.every((workflow: any) => workflow.standing === "configured")).toBe(true);
    expect(manifest.workflows[0].triggers).toEqual(["pull_request", "push_main"]);
    expect(manifest.evidence.find((item: any) => item.locator === "docs/evidence/local.md")?.sha256).toBe(
      createHash("sha256").update("bounded evidence\n").digest("hex"),
    );
    expect(manifest.gaps.map((gap: any) => gap.id)).toEqual(expect.arrayContaining([
      "gap.mtp.paused",
      "gap.wsl.missing",
      "gap.external.unverified",
    ]));
    expect(canonicalControlEvidence(manifest)).toBe(canonicalControlEvidence(await generateAtlasControlEvidence({
      root,
      repository: "hometradescompany-director/atlas",
      commit,
      generatedAt,
    })));
  });

  it("keeps tested checkout separate from pull-request head and base identities", async () => {
    const root = fixture();
    const sourceContext = { event: "pull_request", headCommit: "2".repeat(40), baseCommit: "3".repeat(40) };

    const manifest = await generateAtlasControlEvidence({ root, repository: "hometradescompany-director/atlas", commit, generatedAt, sourceContext });

    expect(manifest.commit).toBe(commit);
    expect(manifest.sourceContext).toEqual(sourceContext);
  });

  it("never enumerates or serialises unrelated environment values", async () => {
    process.env.CONTROL_EVIDENCE_SENTINEL_SECRET = "do-not-serialise-this";
    const root = fixture();

    const manifest = await generateAtlasControlEvidence({ root, repository: "hometradescompany-director/atlas", commit, generatedAt });

    expect(canonicalControlEvidence(manifest)).not.toContain("do-not-serialise-this");
    expect(canonicalControlEvidence(manifest)).not.toContain("CONTROL_EVIDENCE_SENTINEL_SECRET");
  });

  it("hashes repository evidence as bytes without UTF-8 transformation", async () => {
    const root = fixture();
    const bytes = Buffer.from([0xff, 0xfe, 0x00, 0x61]);
    writeFileSync(join(root, "docs/evidence/local.md"), bytes);

    const manifest = await generateAtlasControlEvidence({ root, repository: "hometradescompany-director/atlas", commit, generatedAt });

    expect(manifest.evidence.find((item: any) => item.locator === "docs/evidence/local.md")?.sha256).toBe(
      createHash("sha256").update(bytes).digest("hex"),
    );
  });

  it("retains expired observations and emits a typed expiry gap", async () => {
    const root = fixture({
      observations: [
        {
          id: "evidence.external.old",
          type: "external_observation",
          standing: "observed_pass",
          locator: "https://github.com/example/repo/actions/runs/1",
          sha256: null,
          observedAt: "2026-12-01T00:00:00.000Z",
          expiresAt: "2026-12-20T00:00:00.000Z",
          collectionMethod: "imported_receipt",
          controlId: "atlas.tsc.security.workflow-configuration",
        },
      ],
    });

    const manifest = await generateAtlasControlEvidence({ root, repository: "hometradescompany-director/atlas", commit, generatedAt });

    expect(manifest.evidence.find((item: any) => item.id === "evidence.external.old")?.standing).toBe("expired");
    expect(manifest.gaps.some((gap: any) => gap.reason === "expired_evidence")).toBe(true);
    expect(validateControlEvidence(manifest).valid).toBe(true);
  });

  it("refuses profile traversal and symlink escapes", async () => {
    const traversalRoot = fixture({
      controls: [{
        id: "atlas.tsc.security.workflow-configuration",
        category: "security",
        description: "Unsafe fixture",
        evidencePaths: ["../outside"],
      }],
    });
    await expect(generateAtlasControlEvidence({ root: traversalRoot, repository: "hometradescompany-director/atlas", commit, generatedAt })).rejects.toThrow(/unsafe evidence path/i);

    const symlinkRoot = fixture();
    writeFileSync(join(dirname(symlinkRoot), "outside-evidence"), "outside");
    symlinkSync(join(dirname(symlinkRoot), "outside-evidence"), join(symlinkRoot, "docs/evidence/escape.md"));
    const profilePath = join(symlinkRoot, "control-evidence/atlas-profile.v0.1.json");
    const profile = JSON.parse(readFileSync(profilePath, "utf8"));
    profile.controls[0].evidencePaths = ["docs/evidence/escape.md"];
    writeFileSync(profilePath, JSON.stringify(profile));

    await expect(generateAtlasControlEvidence({ root: symlinkRoot, repository: "hometradescompany-director/atlas", commit, generatedAt })).rejects.toThrow(/outside repository root/i);
  });
});
