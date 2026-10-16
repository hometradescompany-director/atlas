import { describe, expect, it } from "bun:test";
import { classifyEvidence } from "./action-outcome";

const unverified = { kind: "not_verified" } as const;
const verified = { kind: "verified", verifiedAt: "2026-10-16T10:00:00Z", evidenceId: "meal-receipt-1" } as const;

describe("Witness action/outcome standing", () => {
  it("does not invent actions", () => {
    expect(classifyEvidence({ kind: "not_attempted" }, verified)).toBe("not_attempted");
  });
  it("does not turn an attempt into a completion", () => {
    expect(classifyEvidence({ kind: "attempted", attemptedAt: "2026-10-16T09:00:00Z" }, verified)).toBe("attempted");
  });
  it("preserves failure despite contradictory outcome claims", () => {
    expect(classifyEvidence({ kind: "failed", attemptedAt: "2026-10-16T09:00:00Z", reason: "blocked" }, verified)).toBe("failed");
  });
  it("does not equate an external action receipt with material delivery", () => {
    expect(classifyEvidence({ kind: "completed", completedAt: "2026-10-16T09:00:00Z", receiptId: "email-1" }, unverified)).toBe("action_completed");
  });
  it("promotes only when independent outcome evidence exists", () => {
    expect(classifyEvidence({ kind: "completed", completedAt: "2026-10-16T09:00:00Z", receiptId: "action-1" }, verified)).toBe("outcome_verified");
  });
  it("fails closed on blank receipt and evidence identifiers", () => {
    expect(classifyEvidence({ kind: "completed", completedAt: "2026-10-16T09:00:00Z", receiptId: " " }, verified)).toBe("attempted");
    expect(classifyEvidence({ kind: "completed", completedAt: "2026-10-16T09:00:00Z", receiptId: "action-1" }, { kind: "verified", verifiedAt: "2026-10-16T10:00:00Z", evidenceId: "" })).toBe("action_completed");
  });
});
