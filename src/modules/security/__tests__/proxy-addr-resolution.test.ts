import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const repositoryFile = (path: string) => new URL(`../../../../${path}`, import.meta.url);

describe("proxy-addr advisory remediation", () => {
  it("pins the fixed version in both package-manager lockfiles", () => {
    const manifest = JSON.parse(readFileSync(repositoryFile("package.json"), "utf8")) as {
      overrides: Record<string, string>;
    };
    const npmLock = JSON.parse(readFileSync(repositoryFile("package-lock.json"), "utf8")) as {
      packages: Record<string, { version: string }>;
    };
    const bunLock = readFileSync(repositoryFile("bun.lock"), "utf8");

    expect(manifest.overrides["proxy-addr"]).toBe("2.0.8");
    expect(npmLock.packages["node_modules/proxy-addr"].version).toBe("2.0.8");
    expect(bunLock).toMatch(/"proxy-addr": \["proxy-addr@2\.0\.8",/);
  });
});
