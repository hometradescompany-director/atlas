import { describe, expect, it } from "vitest";

import {
  AGENT_PLATFORM_SEEDS,
  GATEWAY_SEED_CONTRACT,
  GATEWAY_SEED_INVARIANTS,
  SOVEREIGN_MODEL_PROVIDER_SEEDS,
  gatewaySeedViolations,
} from "../gateway-seeds";

describe("GatewaySeed/v0", () => {
  it("keeps the first reconnaissance pass deliberately bounded to seven providers and seven agent surfaces", () => {
    expect(GATEWAY_SEED_CONTRACT).toBe("GatewaySeed/v0");
    expect(SOVEREIGN_MODEL_PROVIDER_SEEDS).toHaveLength(7);
    expect(AGENT_PLATFORM_SEEDS).toHaveLength(7);
    expect(new Set(SOVEREIGN_MODEL_PROVIDER_SEEDS.map((seed) => seed.owner)).size).toBe(7);
    expect(new Set(AGENT_PLATFORM_SEEDS.map((seed) => seed.owner)).size).toBe(7);
  });

  it("contains no structural seed violations", () => {
    expect(gatewaySeedViolations()).toEqual([]);
  });

  it("does not silently promote research evidence into runtime standing", () => {
    for (const seed of [...SOVEREIGN_MODEL_PROVIDER_SEEDS, ...AGENT_PLATFORM_SEEDS]) {
      expect(["research-only", "docs-verified"]).toContain(seed.standing);
      expect(seed.nextProof.length).toBeGreaterThan(0);
      expect(seed.publicDocs.length).toBeGreaterThan(0);
    }
    expect(GATEWAY_SEED_INVARIANTS.some((x) => x.includes("not a connected Atlas road"))).toBe(true);
    expect(GATEWAY_SEED_INVARIANTS.some((x) => x.includes("separate receipt"))).toBe(true);
  });

  it("stores credential variable names only, never values", () => {
    const names = [...SOVEREIGN_MODEL_PROVIDER_SEEDS, ...AGENT_PLATFORM_SEEDS].flatMap((seed) => seed.authEnvNames);
    for (const name of names) {
      expect(name).not.toContain("=");
      expect(name).not.toContain(" ");
      expect(name).not.toMatch(/^sk-/);
      expect(name).not.toMatch(/^Bearer /);
    }
  });

  it("keeps provider roads and agent-platform roads as distinct semantic populations", () => {
    expect(SOVEREIGN_MODEL_PROVIDER_SEEDS.every((seed) => seed.class === "model-provider")).toBe(true);
    expect(AGENT_PLATFORM_SEEDS.some((seed) => seed.class === "agent-platform")).toBe(true);
    expect(AGENT_PLATFORM_SEEDS.some((seed) => seed.class === "specialist-ai-platform")).toBe(true);
  });
});
