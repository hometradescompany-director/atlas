import { describe, expect, it } from "vitest";

import {
  HUMAN_SEED_CONTRACT,
  HUMAN_SEED_INVARIANTS,
  normaliseHumanSeed,
} from "../seed-ingress";

describe("Human Seed Ingress/v0", () => {
  it("preserves human text while normalising only title and tags", () => {
    const seed = normaliseHumanSeed({
      title: "  Sleep display friction  ",
      text: "Why is there no near-black playback mode for sleep-oriented video?",
      tags: ["YouTube", " sleep ", "youtube"],
    });

    expect(seed.contract).toBe(HUMAN_SEED_CONTRACT);
    expect(seed.title).toBe("Sleep display friction");
    expect(seed.text).toBe("Why is there no near-black playback mode for sleep-oriented video?");
    expect(seed.tags).toEqual(["youtube", "sleep"]);
  });

  it("derives a title without inventing new seed content", () => {
    const seed = normaliseHumanSeed({ text: "First line of the thought.\nSecond line adds context." });
    expect(seed.title).toBe("First line of the thought.");
    expect(seed.text).toContain("Second line adds context.");
  });

  it("refuses empty seeds and keeps promotion outside the contract", () => {
    expect(() => normaliseHumanSeed({ text: "   " })).toThrow(/needs some human-authored text/i);
    expect(HUMAN_SEED_INVARIANTS.some((rule) => rule.includes("never authority"))).toBe(true);
    expect(HUMAN_SEED_INVARIANTS.some((rule) => rule.includes("human-reviewed"))).toBe(true);
  });
});
