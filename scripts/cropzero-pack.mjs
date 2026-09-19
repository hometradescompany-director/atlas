import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, relative, resolve } from "node:path";

const ROOT = process.cwd();
const OUT = resolve(ROOT, "dist/cropzero-evaluation");
const DRY_RUN = process.argv.includes("--dry-run");

function copy(src, dest) {
  if (!existsSync(src)) throw new Error(`missing pack source: ${relative(ROOT, src)}`);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true });
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

copy(resolve(ROOT, "src/cropzero"), join(OUT, "src"));
copy(resolve(ROOT, "cropzero/docs"), join(OUT, "docs"));
copy(resolve(ROOT, "cropzero/README.md"), join(OUT, "README.md"));
copy(resolve(ROOT, "cropzero/LICENSE.md"), join(OUT, "LICENSE.md"));
copy(resolve(ROOT, "cropzero/EVALUATION-LICENSE.md"), join(OUT, "EVALUATION-LICENSE.md"));
copy(resolve(ROOT, "cropzero/package.template.json"), join(OUT, "package.json"));

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(OUT);
const forbiddenPath = /(^|[\\/])(?:\.git|\.github)(?:[\\/]|$)|atlas/i;
const forbiddenContent = /\b(?:atlas|github|lovable)\b/i;
const violations = [];

for (const file of files) {
  const rel = relative(OUT, file);
  if (forbiddenPath.test(rel)) violations.push(`${rel}: forbidden path/token`);
  const text = readFileSync(file, "utf8");
  const match = text.match(forbiddenContent);
  if (match) violations.push(`${rel}: forbidden content token '${match[0]}'`);
}

if (violations.length) {
  console.error("CropZero isolation gate FAILED");
  for (const violation of violations) console.error(` - ${violation}`);
  process.exit(2);
}

const entries = files.map((file) => ({
  path: relative(OUT, file).replaceAll("\\", "/"),
  bytes: statSync(file).size,
  sha256: createHash("sha256").update(readFileSync(file)).digest("hex"),
}));

if (!DRY_RUN) {
  const manifest = {
    format: "cropzero-evaluation-pack/v1",
    generatedAt: new Date().toISOString(),
    directory: "dist/cropzero-evaluation",
    files: entries,
  };
  writeFileSync(join(OUT, "PACK-MANIFEST.json"), JSON.stringify(manifest, null, 2) + "\n");
}

console.log(`CROPZERO_PACK_MODE=${DRY_RUN ? "dry-run" : "live"}`);
console.log(`CROPZERO_PACK_DIRECTORY=${OUT}`);
console.log(`CROPZERO_PACK_FILES=${entries.length + (DRY_RUN ? 0 : 1)}`);
console.log("CROPZERO_ISOLATION=PASS");
