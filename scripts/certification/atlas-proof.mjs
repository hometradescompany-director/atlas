#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const CONTRACT = "AtlasPortableCertification/v1";
const DEFAULT_OUTPUT = ".atlas/proof/portable-certification.json";

const now = () => new Date().toISOString();

function run(command, args = [], options = {}) {
  const startedAt = now();
  const started = Date.now();
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: options.capture ? "pipe" : "inherit",
    env: process.env,
  });
  const completedAt = now();

  if (result.error) {
    return {
      status: result.error.code === "ENOENT" ? "unavailable" : "failed",
      startedAt,
      completedAt,
      durationMs: Date.now() - started,
      exitCode: null,
      reason: result.error.message,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
    };
  }

  return {
    status: result.status === 0 ? "passed" : "failed",
    startedAt,
    completedAt,
    durationMs: Date.now() - started,
    exitCode: result.status,
    reason:
      result.status === 0
        ? null
        : `${command} ${args.join(" ")} exited with code ${result.status}`,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function gitValue(args) {
  const result = run("git", args, { capture: true });
  return result.status === "passed" ? result.stdout.trim() : null;
}

function sha256File(path) {
  try {
    return createHash("sha256").update(readFileSync(path)).digest("hex");
  } catch {
    return null;
  }
}

function phase(id, command, args, result) {
  return {
    id,
    status: result.status,
    command: [command, ...args].join(" "),
    startedAt: result.startedAt,
    completedAt: result.completedAt,
    durationMs: result.durationMs,
    exitCode: result.exitCode,
    reason: result.reason,
  };
}

const startedAt = now();
const sourceCommit = gitValue(["rev-parse", "HEAD"]);
const sourceTree = gitValue(["rev-parse", "HEAD^{tree}"]);
const branch = gitValue(["rev-parse", "--abbrev-ref", "HEAD"]);
const dirty = gitValue(["status", "--porcelain"]);
const cleanResult = {
  status:
    sourceCommit && sourceTree && dirty !== null
      ? dirty.length === 0
        ? "passed"
        : "failed"
      : "unavailable",
  startedAt,
  completedAt: now(),
  durationMs: 0,
  exitCode: dirty === "" ? 0 : dirty === null ? null : 1,
  reason:
    dirty === ""
      ? null
      : dirty === null
        ? "Git source identity or worktree status unavailable."
        : "Worktree is not clean; certification remains attributable but is not a clean-checkout proof.",
};

const phases = [
  phase("clean_checkout", "git", ["status", "--porcelain"], cleanResult),
];

const install = run("bun", ["install", "--frozen-lockfile"]);
phases.push(
  phase("locked_dependencies", "bun", ["install", "--frozen-lockfile"], install),
);

const proofCommands = [
  ["witnessed_transition", "bun", ["run", "test:witnessed-transition"]],
  ["htc_boundary", "bun", ["run", "test:htc-boundary"]],
  ["v2_readiness", "bun", ["run", "test:v2-readiness"]],
  [
    "metropolis_gate",
    "bun",
    [
      "x",
      "vitest",
      "run",
      "src/contracts/product-federation/__tests__/metropolis-gate.test.ts",
    ],
  ],
  ["diamond", "bun", ["x", "vitest", "run", "src/modules/diamond"]],
  ["federation", "bun", ["run", "test:federation"]],
  ["protected_migrations", "bun", ["run", "check:protected-migrations"]],
  ["full_suite", "bun", ["run", "test"]],
  ["production_build", "bun", ["run", "build"]],
];

if (install.status !== "passed") {
  for (const [id, command, args] of proofCommands) {
    phases.push({
      id,
      status: install.status === "unavailable" ? "unavailable" : "skipped",
      command: [command, ...args].join(" "),
      startedAt: null,
      completedAt: null,
      durationMs: null,
      exitCode: null,
      reason:
        install.status === "unavailable"
          ? "Bun/dependency execution unavailable."
          : "Locked dependency restore did not pass; downstream execution withheld.",
    });
  }
} else {
  for (const [id, command, args] of proofCommands) {
    const result = run(command, args);
    phases.push(phase(id, command, args, result));
  }
}

const failed = phases.filter((item) => item.status === "failed");
const unavailable = phases.filter((item) => item.status === "unavailable");
const skipped = phases.filter((item) => item.status === "skipped");

const standing =
  failed.length > 0
    ? "failed"
    : unavailable.length > 0
      ? "unavailable"
      : skipped.length > 0
        ? "incomplete"
        : "passed";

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
    commit: sourceCommit,
    tree: sourceTree,
    branch,
    cleanCheckoutObserved: cleanResult.status === "passed",
    lockfileSha256: sha256File("bun.lock"),
  },
  environment: {
    platform: process.platform,
    architecture: process.arch,
    node: process.version,
    bun:
      run("bun", ["--version"], { capture: true }).stdout.trim() || null,
    provider: process.env.GITHUB_ACTIONS === "true" ? "github-actions" : "local-or-other",
    runner:
      process.env.RUNNER_NAME ??
      process.env.HOSTNAME ??
      null,
  },
  phases,
  summary: {
    passed: phases.filter((item) => item.status === "passed").length,
    failed: failed.map((item) => item.id),
    unavailable: unavailable.map((item) => item.id),
    skipped: skipped.map((item) => item.id),
  },
  claims: {
    systemProofExecuted: phases.some(
      (item) => item.status === "passed" || item.status === "failed",
    ),
    adoptionProofClaimed: false,
    productionProofClaimed: false,
    independentCustodyClaimed: false,
  },
};

const canonical = JSON.stringify(receiptWithoutDigest);
const receipt = {
  ...receiptWithoutDigest,
  receiptSha256: createHash("sha256").update(canonical).digest("hex"),
};

const output = resolve(process.env.ATLAS_PROOF_OUTPUT ?? DEFAULT_OUTPUT);
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(receipt, null, 2) + "\n");

console.log(
  `\nAtlas portable certification: ${standing}\nreceipt: ${output}\nsha256: ${receipt.receiptSha256}\n`,
);

process.exitCode = standing === "passed" ? 0 : standing === "unavailable" ? 2 : 1;
