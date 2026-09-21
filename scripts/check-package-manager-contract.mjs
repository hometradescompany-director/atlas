import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

let failed = false;
function fail(message) {
  failed = true;
  console.error(`package-manager-contract: ${message}`);
}

if (!existsSync("bun.lock")) {
  fail("bun.lock is required as the canonical dependency lockfile");
}

for (const path of ["package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock"]) {
  if (existsSync(path)) {
    fail(`${path} creates a second package-manager authority; Atlas is Bun-canonical`);
  }
}

const dependabotPath = ".github/dependabot.yml";
if (!existsSync(dependabotPath)) {
  fail("Dependabot policy is required");
} else {
  const config = readFileSync(dependabotPath, "utf8");
  if (!config.includes("package-ecosystem: bun")) {
    fail("Dependabot must update the Bun ecosystem");
  }
  if (/package-ecosystem:\s*npm\b/.test(config)) {
    fail("npm Dependabot is forbidden while bun.lock is canonical");
  }
}

const workflowsDir = ".github/workflows";
if (existsSync(workflowsDir)) {
  for (const name of readdirSync(workflowsDir)) {
    if (!/\.ya?ml$/.test(name)) continue;

    // Historical replay: this workflow deliberately checks out a pinned old
    // commit and reproduces the package-manager state that existed there.
    if (name === "campaign1-retained-baseline.yml") continue;

    const path = join(workflowsDir, name);
    const source = readFileSync(path, "utf8");

    if (/\bnpm\s+(ci|install)\b/.test(source)) {
      fail(`${path} installs with npm instead of the canonical Bun lockfile`);
    }
    if (/\b(?:yarn|pnpm)\s+(?:install|i)\b/.test(source)) {
      fail(`${path} installs with a non-canonical package manager`);
    }

    for (const line of source.split("\n")) {
      if (/\bbun\s+install\b/.test(line) && !line.includes("--frozen-lockfile")) {
        fail(`${path} contains a non-frozen Bun install: ${line.trim()}`);
      }
    }
  }
}

if (failed) process.exit(1);
console.log("package-manager-contract: Bun authority is singular and frozen");
