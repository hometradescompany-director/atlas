import { afterEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { canonicalControlEvidence } from "./contract.mjs";
import { generateAtlasControlEvidence } from "./generate.mjs";

const repoRoot = resolve(import.meta.dirname, "../..");
const validator = resolve(import.meta.dirname, "validate.mjs");
const temporary: string[] = [];
const fixedEnvironment = {
  ...process.env,
  CONTROL_EVIDENCE_GENERATED_AT: "2026-12-21T00:00:00.000Z",
  CONTROL_EVIDENCE_COMMIT: spawnSync("git", ["rev-parse", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout.trim(),
  GITHUB_REPOSITORY: "hometradescompany-director/atlas",
};

function runValidator(path: string) {
  return spawnSync(process.execPath, [validator, path], {
    cwd: repoRoot,
    encoding: "utf8",
    env: fixedEnvironment,
  });
}

afterEach(() => {
  while (temporary.length) rmSync(temporary.pop()!, { recursive: true, force: true });
});

describe("control-evidence CLI", () => {
  it("validates canonical evidence with exit zero", async () => {
    const directory = mkdtempSync(join(tmpdir(), "control-evidence-cli-"));
    temporary.push(directory);
    const path = join(directory, "valid.json");
    const manifest = await generateAtlasControlEvidence({
      root: repoRoot,
      repository: "hometradescompany-director/atlas",
      commit: "1".repeat(40),
      generatedAt: "2026-12-21T00:00:00.000Z",
    });
    writeFileSync(path, canonicalControlEvidence(manifest));

    const result = runValidator(path);

    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/^valid AtlasControlEvidence\/v0\.1\n$/);
    expect(result.stderr).toBe("");
  });

  it("rejects unknown secret-bearing fields without echoing their values", async () => {
    const directory = mkdtempSync(join(tmpdir(), "control-evidence-cli-"));
    temporary.push(directory);
    const path = join(directory, "invalid.json");
    const manifest: any = await generateAtlasControlEvidence({
      root: repoRoot,
      repository: "hometradescompany-director/atlas",
      commit: "1".repeat(40),
      generatedAt: "2026-12-21T00:00:00.000Z",
    });
    manifest.secretPayload = "sentinel-secret-value";
    writeFileSync(path, JSON.stringify(manifest));

    const result = runValidator(path);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("schema.unknown_key $.secretPayload");
    expect(result.stderr).not.toContain("sentinel-secret-value");
    expect(result.stderr.length).toBeLessThan(1000);
  });

  it("exposes repository scripts and generates byte-identical output for fixed inputs", () => {
    const packageJson = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));
    expect(packageJson.scripts).toMatchObject({
      "control-evidence:generate": "node scripts/control-evidence/generate.mjs",
      "control-evidence:validate": "node scripts/control-evidence/validate.mjs test-results/control-evidence/atlas-control-evidence.json",
      "test:control-evidence": "vitest run scripts/control-evidence",
    });

    const first = spawnSync("npm", ["run", "control-evidence:generate"], { cwd: repoRoot, encoding: "utf8", env: fixedEnvironment });
    expect(first.status).toBe(0);
    const path = join(repoRoot, "test-results/control-evidence/atlas-control-evidence.json");
    const firstBytes = readFileSync(path, "utf8");
    const second = spawnSync("npm", ["run", "control-evidence:generate"], { cwd: repoRoot, encoding: "utf8", env: fixedEnvironment });
    expect(second.status).toBe(0);
    expect(readFileSync(path, "utf8")).toBe(firstBytes);
  });

  it("refuses to attribute working-tree evidence to a different commit", () => {
    const result = spawnSync("npm", ["run", "control-evidence:generate"], {
      cwd: repoRoot,
      encoding: "utf8",
      env: { ...fixedEnvironment, CONTROL_EVIDENCE_COMMIT: "1".repeat(40) },
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("does not match checked-out HEAD");
  });

  it("keeps the retained-evidence workflow read-only, ordered and bounded", () => {
    const workflowPath = join(repoRoot, ".github/workflows/control-evidence.yml");
    const workflow = readFileSync(workflowPath, "utf8");

    expect(workflow).toMatch(/pull_request:/);
    expect(workflow).toMatch(/push:\s*\n\s+branches:\s*\[main\]/);
    expect(workflow).toMatch(/workflow_dispatch:/);
    expect(workflow).not.toMatch(/^\s+schedule:/m);
    expect(workflow).toMatch(/permissions:\s*\n\s+contents: read/);
    expect(workflow).not.toMatch(/contents: write|actions: write|id-token: write|secrets\./);
    expect(workflow).toContain("bun install --frozen-lockfile");
    expect(workflow.indexOf("bun run control-evidence:generate")).toBeLessThan(
      workflow.indexOf("bun run control-evidence:validate"),
    );
    expect(workflow.indexOf("bun run control-evidence:validate")).toBeLessThan(
      workflow.indexOf("actions/upload-artifact@v7"),
    );
    expect(workflow).toContain('name: atlas-control-evidence-${{ github.run_id }}');
    expect(workflow).toContain("path: test-results/control-evidence/atlas-control-evidence.json");
    expect(workflow).toContain("retention-days: 90");
    expect(workflow).toContain("CONTROL_EVIDENCE_COMMIT: ${{ github.sha }}");
    expect(workflow).toContain("GITHUB_HEAD_SHA: ${{ github.event.pull_request.head.sha || '' }}");
    expect(workflow).toContain("GITHUB_BASE_SHA: ${{ github.event.pull_request.base.sha || '' }}");
    expect(workflow).not.toMatch(/curl |wget |Invoke-WebRequest|az |wrangler |lovable/i);
  });
});
