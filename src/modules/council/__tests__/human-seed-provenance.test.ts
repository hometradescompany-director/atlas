import { describe, expect, it } from "vitest";

import { buildFanOut, createSession, stewardTurn } from "../index";

describe("Council human seed provenance bridge", () => {
  it("carries a typed seed id without changing the steward's words", () => {
    const session = createSession({
      id: "seed-session",
      topic: "Sleep display friction",
      seatIds: ["gemini"],
      createdAt: "2026-09-18T00:00:00.000Z",
    });
    const turn = stewardTurn(session, {
      id: "turn-1",
      round: 1,
      text: "Investigate this constraint.",
      at: "2026-09-18T00:00:01.000Z",
      sourceSeedId: "seed-123",
    });
    const withTurn = { ...session, turns: [turn] };

    expect(turn.text).toBe("Investigate this constraint.");
    expect(turn.sourceSeedId).toBe("seed-123");
    expect(turn.evidence).toContain("human seed:seed-123");

    const fanOut = buildFanOut(withTurn, "gemini", 1);
    expect(fanOut.blocks).toContainEqual({ label: "Human seed reference", text: "seed-123" });
  });
});
