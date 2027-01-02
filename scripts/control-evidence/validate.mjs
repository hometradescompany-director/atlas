import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { canonicalControlEvidence, validateControlEvidence } from "./contract.mjs";

function fail(lines) {
  for (const line of lines.slice(0, 20)) process.stderr.write(`${line}\n`);
  process.exitCode = 1;
}

function main() {
  const inputPath = process.argv[2];
  if (!inputPath || process.argv.length !== 3) {
    fail(["usage.invalid $ expected exactly one manifest path"]);
    return;
  }

  let raw;
  let parsed;
  try {
    raw = readFileSync(resolve(inputPath), "utf8");
  } catch {
    fail(["input.unreadable $ unable to read manifest"]);
    return;
  }
  try {
    parsed = JSON.parse(raw);
  } catch {
    fail(["input.json $ manifest is not valid JSON"]);
    return;
  }

  const result = validateControlEvidence(parsed);
  if (!result.valid) {
    fail(result.errors.map((error) => `${error.code} ${error.path}`));
    return;
  }
  if (raw !== canonicalControlEvidence(parsed)) {
    fail(["canonical.required $ manifest bytes are not canonical"]);
    return;
  }
  process.stdout.write("valid AtlasControlEvidence/v0.1\n");
}

main();
