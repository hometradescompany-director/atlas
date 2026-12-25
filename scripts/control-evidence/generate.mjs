import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  CONTROL_EVIDENCE_SCHEMA,
  canonicalControlEvidence,
  sha256Bytes,
  sha256Text,
  validateControlEvidence,
} from "./contract.mjs";

const PROFILE_PATH = "control-evidence/atlas-profile.v0.1.json";
const OUTPUT_PATH = "test-results/control-evidence/atlas-control-evidence.json";

function safeRelativePath(value) {
  return typeof value === "string" && value.length > 0 && !isAbsolute(value) &&
    !value.includes("\\") && !/[\u0000-\u001f\u007f]/.test(value) &&
    !value.split("/").some((part) => part === "" || part === "..");
}

function readInsideRoot(root, path) {
  if (!safeRelativePath(path)) throw new Error(`Unsafe evidence path: ${String(path)}`);
  const rootReal = realpathSync(root);
  const target = resolve(rootReal, path);
  if (!existsSync(target)) return null;
  const targetReal = realpathSync(target);
  if (targetReal !== rootReal && !targetReal.startsWith(`${rootReal}${sep}`))
    throw new Error(`Evidence path resolves outside repository root: ${path}`);
  return readFileSync(targetReal);
}

function stablePathId(prefix, path) {
  return `${prefix}.${sha256Text(path).slice(0, 16)}`;
}

function workflowTriggers(text) {
  const triggers = [];
  if (/^\s*pull_request\s*:/m.test(text)) triggers.push("pull_request");
  if (/^\s*workflow_dispatch\s*:/m.test(text)) triggers.push("workflow_dispatch");
  if (/^\s*schedule\s*:/m.test(text)) triggers.push("schedule");
  if (/^\s*push\s*:/m.test(text) && /branches\s*:\s*(?:\[\s*main\s*\]|[\s\S]*?^\s*-\s*main\s*$)/m.test(text)) triggers.push("push_main");
  return triggers.length ? triggers.sort() : ["unknown"];
}

function evidenceType(path) {
  if (path.startsWith(".github/workflows/")) return "workflow_configuration";
  if (path.includes("migration")) return "migration_check";
  if (path.includes("security") || path.includes("secret")) return "security_scan";
  return "provenance_record";
}

function loadProfile(root) {
  const bytes = readInsideRoot(root, PROFILE_PATH);
  if (!bytes) throw new Error(`Missing control-evidence profile: ${PROFILE_PATH}`);
  const profile = JSON.parse(bytes.toString("utf8"));
  if (profile.schema !== "AtlasControlEvidenceProfile/v0.1" || !Array.isArray(profile.controls) || !Array.isArray(profile.gaps) || !Array.isArray(profile.observations))
    throw new Error("Invalid Atlas control-evidence profile.");
  return profile;
}

function scanWorkflows(root, generatedAt) {
  const directory = join(root, ".github/workflows");
  if (!existsSync(directory)) return { workflows: [], evidence: [] };
  const paths = readdirSync(directory)
    .filter((name) => /\.ya?ml$/i.test(name))
    .map((name) => `.github/workflows/${name}`)
    .sort();
  const workflows = [];
  const evidence = [];
  for (const path of paths) {
    const bytes = readInsideRoot(root, path);
    if (!bytes) continue;
    const text = bytes.toString("utf8");
    workflows.push({
      id: `workflow.${basename(path).replace(/\.ya?ml$/i, "")}`,
      path,
      triggers: workflowTriggers(text),
      standing: "configured",
    });
    evidence.push({
      id: stablePathId("evidence.workflow", path),
      type: "workflow_configuration",
      standing: "configured",
      locator: path,
      sha256: sha256Bytes(bytes),
      observedAt: generatedAt,
      expiresAt: null,
      collectionMethod: "repository_scan",
    });
  }
  return { workflows, evidence };
}

export async function generateAtlasControlEvidence({ root, repository, commit, generatedAt, sourceContext = null }) {
  const profile = loadProfile(root);
  if (profile.repository !== repository) throw new Error(`Profile repository ${profile.repository} does not match ${repository}.`);
  const scanned = scanWorkflows(root, generatedAt);
  const evidenceByLocator = new Map(scanned.evidence.map((item) => [item.locator, item]));
  const evidence = [...scanned.evidence];
  const gaps = profile.gaps.map((gap) => ({ ...gap }));
  const controls = profile.controls.map((profileControl) => {
    if (!Array.isArray(profileControl.evidencePaths)) throw new Error(`Control ${profileControl.id} has invalid evidencePaths.`);
    const evidenceRefs = [];
    for (const path of profileControl.evidencePaths) {
      if (!safeRelativePath(path)) throw new Error(`Unsafe evidence path: ${String(path)}`);
      let item = evidenceByLocator.get(path);
      if (!item) {
        const bytes = readInsideRoot(root, path);
        if (!bytes) {
          gaps.push({
            id: stablePathId("gap.missing", `${profileControl.id}:${path}`),
            reason: "missing_evidence",
            controlId: profileControl.id,
            requiredEvidence: `Restore or replace repository evidence at ${path}.`,
            ownerClass: "repository",
          });
          continue;
        }
        item = {
          id: stablePathId("evidence.path", path),
          type: evidenceType(path),
          standing: "configured",
          locator: path,
          sha256: sha256Bytes(bytes),
          observedAt: generatedAt,
          expiresAt: null,
          collectionMethod: "repository_scan",
        };
        evidence.push(item);
        evidenceByLocator.set(path, item);
      }
      evidenceRefs.push(item.id);
    }
    if (profileControl.id === "atlas.tsc.security.workflow-configuration") {
      for (const item of scanned.evidence) if (!evidenceRefs.includes(item.id)) evidenceRefs.push(item.id);
    }
    return {
      id: profileControl.id,
      category: profileControl.category,
      description: profileControl.description,
      standing: evidenceRefs.length ? "configured" : "manual_attestation_required",
      evidenceRefs: evidenceRefs.sort(),
    };
  });

  for (const observation of profile.observations) {
    const { controlId, ...item } = observation;
    if (!controls.some((control) => control.id === controlId)) throw new Error(`Observation ${item.id} names unknown control ${controlId}.`);
    if (item.expiresAt !== null && Date.parse(item.expiresAt) < Date.parse(generatedAt)) {
      item.standing = "expired";
      gaps.push({
        id: stablePathId("gap.expired", item.id),
        reason: "expired_evidence",
        controlId,
        requiredEvidence: `Refresh expired evidence ${item.id} through its owning adapter.`,
        ownerClass: "external_provider",
      });
    }
    evidence.push(item);
    controls.find((control) => control.id === controlId).evidenceRefs.push(item.id);
  }

  const manifest = {
    schema: CONTROL_EVIDENCE_SCHEMA,
    repository,
    commit,
    generatedAt,
    generator: { name: "atlas-control-evidence", version: "0.1.0" },
    toolchain: { node: process.version.replace(/^v/, ""), bun: process.versions.bun ?? null },
    sourceContext,
    controls,
    workflows: scanned.workflows,
    evidence,
    gaps,
    assertions: {
      certificationClaimed: false,
      auditorOpinionClaimed: false,
      managementAttestationClaimed: false,
    },
  };
  const validation = validateControlEvidence(manifest);
  if (!validation.valid) {
    const summary = validation.errors.slice(0, 10).map((error) => `${error.code} ${error.path}`).join(", ");
    throw new Error(`Generated control evidence is invalid: ${summary}`);
  }
  return manifest;
}

function gitHead(root) {
  return execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
}

function assertCommitBinding(root, commit, manifest) {
  const head = gitHead(root);
  if (commit.toLowerCase() !== head.toLowerCase())
    throw new Error(`Declared commit ${commit} does not match checked-out HEAD ${head}.`);
  const paths = [PROFILE_PATH, ...manifest.evidence
    .filter((item) => item.collectionMethod === "repository_scan" && !/^[a-z][a-z0-9+.-]*:/i.test(item.locator))
    .map((item) => item.locator)];
  const status = execFileSync("git", ["status", "--porcelain", "--untracked-files=all", "--", ...new Set(paths)], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  if (status) throw new Error("Repository evidence differs from the declared commit; commit or restore the scanned paths first.");
}

function sourceContextFromEnvironment() {
  const event = process.env.GITHUB_EVENT_NAME;
  if (!event) return null;
  return {
    event,
    headCommit: process.env.GITHUB_HEAD_SHA || null,
    baseCommit: process.env.GITHUB_BASE_SHA || null,
  };
}

async function main() {
  const root = resolve(process.cwd());
  const manifest = await generateAtlasControlEvidence({
    root,
    repository: process.env.GITHUB_REPOSITORY || "hometradescompany-director/atlas",
    commit: process.env.CONTROL_EVIDENCE_COMMIT || gitHead(root),
    generatedAt: process.env.CONTROL_EVIDENCE_GENERATED_AT || new Date().toISOString(),
    sourceContext: sourceContextFromEnvironment(),
  });
  assertCommitBinding(root, manifest.commit, manifest);
  const output = join(root, OUTPUT_PATH);
  mkdirSync(dirname(output), { recursive: true });
  const temporary = `${output}.tmp-${process.pid}`;
  writeFileSync(temporary, canonicalControlEvidence(manifest), "utf8");
  renameSync(temporary, output);
  process.stdout.write(`${relative(root, output)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write(`control-evidence generation failed: ${error instanceof Error ? error.message : "unknown error"}\n`);
    process.exitCode = 1;
  });
}
