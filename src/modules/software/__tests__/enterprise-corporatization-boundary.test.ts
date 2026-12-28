import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(process.cwd(), "src");

const LEGACY_FOUNDER_RUNTIME_ALLOWLIST = new Set([
  "modules/software/ontology-audit.ts",
  "modules/software/identity-ontology.ts",
  "modules/software/relation-evidence.ts",
  "modules/software/stewardship-lifecycle.ts",
  "modules/software/event-identity.ts",
  "modules/software/campaign-identity.ts",
  "modules/software/registry.ts",
  "modules/holonarchy/seeds/promotions.ts",
  "modules/holonarchy/seeds/transitions.ts",
  "modules/holonarchy/bounded-identity/ratification.ts",
  "modules/customer-portal/lib/portal-audit.ts",
]);

const PERSON_LITERAL = new RegExp(
  [
    "Jarr" + "od\\s+Cobb",
    "Jar" + "ed\\s+Cobb",
    "person\\." + "jarrod-cobb",
    "stw\\.atlas\\." + "jarrod",
  ].join("|"),
  "i",
);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(?:ts|tsx|js|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("enterprise corporatization boundary", () => {
  it("prevents founder-specific identity from spreading into new runtime files", () => {
    const offenders: string[] = [];
    for (const file of walk(SRC)) {
      const rel = path.relative(SRC, file).replaceAll("\\", "/");
      if (rel.includes("/__tests__/") || rel.endsWith(".test.ts") || rel.endsWith(".test.tsx")) continue;
      if (LEGACY_FOUNDER_RUNTIME_ALLOWLIST.has(rel)) continue;
      const text = fs.readFileSync(file, "utf8");
      if (PERSON_LITERAL.test(text)) offenders.push(rel);
    }
    expect(
      offenders,
      "Founder-specific identity belongs in private/corporate provenance, not reusable enterprise runtime. Add no new exceptions; migrate an existing allowlisted file instead.",
    ).toEqual([]);
  });

  it("keeps the remaining legacy runtime surface explicit and finite", () => {
    expect(LEGACY_FOUNDER_RUNTIME_ALLOWLIST.size).toBeLessThanOrEqual(11);
  });
});
