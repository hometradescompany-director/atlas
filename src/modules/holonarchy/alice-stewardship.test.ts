import { describe, expect, it } from "vitest";
import { NO_KING_STATE_INVARIANTS } from "../software/identity-ontology";
import { ALICE_STEWARDSHIP_PROJECTION } from "./alice-stewardship";

describe("Alice no-king stewardship projection", () => {
  it("projects existing doctrine without becoming a truth owner", () => {
    expect(ALICE_STEWARDSHIP_PROJECTION.layer).toBe("projection");
    expect(ALICE_STEWARDSHIP_PROJECTION.ownsCanonicalTruth).toBe(false);
    expect(ALICE_STEWARDSHIP_PROJECTION.resolvesAliceOntology).toBe(false);
    expect(ALICE_STEWARDSHIP_PROJECTION.grantsAuthority).toBe(false);
  });

  it("inherits the canonical no-king invariants rather than duplicating them", () => {
    expect(ALICE_STEWARDSHIP_PROJECTION.invariants).toBe(NO_KING_STATE_INVARIANTS);
    expect(ALICE_STEWARDSHIP_PROJECTION.invariants.join(" ")).toMatch(/precedence never implies rank/i);
  });

  it("forbids creator and centrality shortcuts to sovereignty", () => {
    const aliceRules = ALICE_STEWARDSHIP_PROJECTION.aliceSpecific.join(" ");
    expect(aliceRules).toMatch(/creator/i);
    expect(aliceRules).toMatch(/continuity/i);
    expect(aliceRules).toMatch(/may not convert either into ownership, authority, or sovereign priority/i);
  });
});
