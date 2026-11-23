import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) =>
  readFileSync(new URL(`../../../../${path}`, import.meta.url), "utf8");
const manifest = JSON.parse(read("package.json")) as {
  dependencies: Record<string, string>;
  overrides: Record<string, string>;
};
const lock = JSON.parse(read("package-lock.json")) as {
  packages: Record<string, { version?: string; resolved?: string }>;
};
const bunLock = read("bun.lock");

describe("combined MCP dependency reconciliation", () => {
  it.each([
    ["proxy-addr", "2.0.8"],
    ["@modelcontextprotocol/sdk", "1.32.1"],
    ["shell-quote", "1.11.0"],
  ])("retains the %s pin at every npm resolution and in Bun", (name, version) => {
    expect(manifest.overrides[name]).toBe(version);
    const resolutions = Object.entries(lock.packages).filter(
      ([path]) => path.endsWith(`/node_modules/${name}`) || path === `node_modules/${name}`,
    );
    expect(resolutions.length).toBeGreaterThan(0);
    for (const [, dependency] of resolutions) expect(dependency.version).toBe(version);
    expect(bunLock).toContain(`["${name}@${version}",`);
  });

  it("does not require the Lovable private npm cache for either frozen install", () => {
    expect(bunLock.includes("npm.pkg.dev/lovable-core-prod/")).toBe(false);
    for (const dependency of Object.values(lock.packages)) {
      if (dependency.resolved) {
        expect(dependency.resolved).not.toContain("npm.pkg.dev/lovable-core-prod/");
      }
    }
  });

  it("locks the upstream TanStack server-function security patch", () => {
    expect(manifest.dependencies["@tanstack/react-start"]).toBe("1.168.60");
    expect(lock.packages["node_modules/@tanstack/react-start"].version).toBe("1.168.60");
    expect(lock.packages["node_modules/@tanstack/start-server-core"].version).toBe("1.169.39");
    expect(bunLock.includes('["@tanstack/react-start@1.168.60",')).toBe(true);
    expect(bunLock.includes('["@tanstack/start-server-core@1.169.39",')).toBe(true);
  });
});
