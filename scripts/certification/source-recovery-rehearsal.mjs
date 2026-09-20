#!/usr/bin/env node
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const CONTRACT = "AtlasSourceRecoveryExecution/v1";
const DEFAULT_OUTPUT = ".atlas/proof/source-recovery-execution.json";
const now = () => new Date().toISOString();

function run(command, args = [], { cwd = process.cwd(), capture = false, env = process.env } = {}) {
  const startedAt = now();
  const started = Date.now();
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: capture ? "pipe" : "inherit",
    env,
  });
  return {
    status: result.error
      ? result.error.code === "ENOENT"
        ? "unavailable"
        : "failed"
      : result.status === 0
        ? "passed"
        : "failed",
    startedAt,
    completedAt: now(),
    durationMs: Date.now() - started,
    exitCode: result.error ? null : result.status,
    reason: result.error?.message ?? (result.status === 0 ? null : `${command} exited with code ${result.status}`),
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function git(args, cwd = process.cwd()) {
  const result = run("git", args, { cwd, capture: true });
  return result.status === "passed" ? result.stdout.trim() : null;
}

function stage(name, result, refs = []) {
  return {
    stage: name,
    standing:
      result.status === "passed"
        ? "observed"
        : result.status === "failed"
          ? "failed"
          : "unknown",
    refs,
    note: result.reason ?? `${name} executed successfully.`,
    startedAt: result.startedAt,
    completedAt: result.completedAt,
    durationMs: result.durationMs,
    exitCode: result.exitCode,
  };
}

const sourceDir = process.cwd();
const sourceCommit = git(["rev-parse", "HEAD"]);
const sourceTree = git(["rev-parse", "HEAD^{tree}"]);
const sourceBranch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
const startedAt = now();
const scratch = mkdtempSync(join(tmpdir(), "atlas-recovery-"));
const checkoutDir = join(scratch, "atlas");
const stages = [];
let certification = null;
let cleanup = null;

const clone = run(
  "git",
  ["clone", "--no-local", "--no-hardlinks", sourceDir, checkoutDir],
  { cwd: sourceDir },
);
stages.push(
  stage("isolated_checkout", clone, [
    sourceCommit ? `git:${sourceCommit}` : "git:source-commit-unavailable",
    `scratch:${checkoutDir}`,
  ]),
);

if (clone.status === "passed" && sourceCommit) {
  const checkout = run("git", ["checkout", "--detach", sourceCommit], {
    cwd: checkoutDir,
  });

  if (checkout.status !== "passed") {
    stages.push(stage("source_identity", checkout));
  } else {
    const recoveredCommit = git(["rev-parse", "HEAD"], checkoutDir);
    const recoveredTree = git(["rev-parse", "HEAD^{tree}"], checkoutDir);
    const identityResult = {
      status:
        recoveredCommit === sourceCommit && recoveredTree === sourceTree
          ? "passed"
          : "failed",
      startedAt: checkout.startedAt,
      completedAt: now(),
      durationMs: checkout.durationMs,
      exitCode:
        recoveredCommit === sourceCommit && recoveredTree === sourceTree ? 0 : 1,
      reason:
        recoveredCommit === sourceCommit && recoveredTree === sourceTree
          ? null
          : "Recovered checkout does not match source commit/tree identity.",
    };
    stages.push(
      stage("source_identity", identityResult, [
        `source-commit:${sourceCommit}`,
        `source-tree:${sourceTree}`,
        `recovered-commit:${recoveredCommit ?? "unknown"}`,
        `recovered-tree:${recoveredTree ?? "unknown"}`,
      ]),
    );

    const receiptPath = join(
      checkoutDir,
      ".atlas",
      "proof",
      "portable-certification.json",
    );
    const certify = run("bun", ["run", "proof:certify"], {
      cwd: checkoutDir,
      env: {
        ...process.env,
        ATLAS_PROOF_OUTPUT: receiptPath,
        ATLAS_PROOF_RECOVERY_REHEARSAL: "1",
      },
    });
    stages.push(stage("certification", certify, [receiptPath]));

    if (existsSync(receiptPath)) {
      try {
        certification = JSON.parse(readFileSync(receiptPath, "utf8"));
      } catch {
        certification = null;
      }
    }
  }
}

const cleanupStarted = now();
try {
  rmSync(scratch, { recursive: true, force: true });
  cleanup = {
    status: "passed",
    startedAt: cleanupStarted,
    completedAt: now(),
    durationMs: 0,
    exitCode: 0,
    reason: null,
  };
} catch (error) {
  cleanup = {
    status: "failed",
    startedAt: cleanupStarted,
    completedAt: now(),
    durationMs: 0,
    exitCode: 1,
    reason: error instanceof Error ? error.message : String(error),
  };
}
stages.push(stage("cleanup", cleanup));

const failed = stages.filter((item) => item.standing === "failed");
const unknown = stages.filter((item) => item.standing === "unknown");
const certificationPassed = certification?.standing === "passed";

const standing =
  failed.length > 0
    ? "failed"
    : unknown.length > 0 || !certificationPassed
      ? "partial"
      : "observed";

const completedAt = now();
const receiptWithoutDigest = {
  contract: CONTRACT,
  receiptVersion: 1,
  standing,
  startedAt,
  completedAt,
  source: {
    repository:
      process.env.GITHUB_REPOSITORY ?? "hometradescompany-director/atlas",
    branch: sourceBranch,
    commit: sourceCommit,
    tree: sourceTree,
  },
  isolation: {
    kind: "disposable-local-clone",
    gitNoLocal: true,
    hardlinksDisabled: true,
    scratchRemoved: cleanup.status === "passed",
    independentCustodyProven: false,
  },
  stages,
  portableCertification: certification
    ? {
        contract: certification.contract,
        standing: certification.standing,
        receiptSha256: certification.receiptSha256,
        source: certification.source,
        summary: certification.summary,
      }
    : null,
  claims: {
    sourceRecoveryExecuted: clone.status === "passed",
    independentProviderCustodyClaimed: false,
    fullSystemRecoveryClaimed: false,
    databaseRecoveryClaimed: false,
    secretsRecoveryClaimed: false,
    adoptionProofClaimed: false,
  },
  gaps: [
    "The rehearsal source is the current local repository, so independent custody is not proven.",
    "Database, object storage, secret rebinding and deployed startup recovery are not exercised by this source-only rehearsal.",
  ],
};

const receiptSha256 = createHash("sha256")
  .update(JSON.stringify(receiptWithoutDigest))
  .digest("hex");
const receipt = { ...receiptWithoutDigest, receiptSha256 };

const output = resolve(process.env.ATLAS_RECOVERY_OUTPUT ?? DEFAULT_OUTPUT);
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(receipt, null, 2) + "\n");

console.log(
  `\nAtlas source recovery rehearsal: ${standing}\nreceipt: ${output}\nsha256: ${receiptSha256}\n`,
);

process.exitCode = standing === "observed" ? 0 : standing === "partial" ? 2 : 1;
