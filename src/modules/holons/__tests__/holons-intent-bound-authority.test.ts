import { describe, expect, it } from "vitest";
import { evaluateEffectiveAuthority } from "@/modules/holons";

const delegation = {
  purpose: "bounded quote action",
  scope: ["quote.send"],
  expiresAt: "2026-09-20T00:00:00Z",
  reversibility: "void quote and restore prior state",
  auditTrail: "system_events",
  humanEscalation: "steward",
};

describe("intent-bound authority evaluator", () => {
  it("allows action only when CAN, MAY and NOW intersect inside the consequence envelope", () => {
    const result = evaluateEffectiveAuthority({
      stage: "delegated_bounded_agent",
      capability: {
        capabilityRef: "cap.quote.send",
        available: true,
        evidenceRef: "e.cap.quote.send",
      },
      delegation,
      intent: {
        eventRef: "event.user.quote-send-1",
        authorisedActions: ["quote.send"],
      },
      requestedAction: "quote.send",
      observedAt: "2026-09-19T10:00:00Z",
      consequence: {
        withinBoundary: true,
        reversible: true,
      },
    });

    expect(result.allowed).toBe(true);
    expect(result.missing).toEqual([]);
    expect(result.fallback).toBeNull();
  });

  it("does not turn technical capability plus standing delegation into present intent", () => {
    const result = evaluateEffectiveAuthority({
      stage: "delegated_bounded_agent",
      capability: {
        capabilityRef: "cap.quote.send",
        available: true,
        evidenceRef: "e.cap.quote.send",
      },
      delegation,
      intent: null,
      requestedAction: "quote.send",
      observedAt: "2026-09-19T10:00:00Z",
      consequence: {
        withinBoundary: true,
        reversible: true,
      },
    });

    expect(result.allowed).toBe(false);
    expect(result.missing).toEqual(
      expect.arrayContaining(["intent.event_ref", "intent.action_match"]),
    );
    expect(result.fallback).toBe("inspect_propose");
  });

  it("fails closed when the current instruction authorises a different action", () => {
    const result = evaluateEffectiveAuthority({
      stage: "delegated_bounded_agent",
      capability: {
        capabilityRef: "cap.quote.send",
        available: true,
        evidenceRef: "e.cap.quote.send",
      },
      delegation,
      intent: {
        eventRef: "event.user.quote-review-1",
        authorisedActions: ["quote.review"],
      },
      requestedAction: "quote.send",
      observedAt: "2026-09-19T10:00:00Z",
      consequence: {
        withinBoundary: true,
        reversible: true,
      },
    });

    expect(result.allowed).toBe(false);
    expect(result.missing).toContain("intent.action_match");
  });

  it("refuses expired, out-of-scope or non-reversible threshold crossings", () => {
    const result = evaluateEffectiveAuthority({
      stage: "delegated_bounded_agent",
      capability: {
        capabilityRef: "cap.invoice.send",
        available: true,
        evidenceRef: "e.cap.invoice.send",
      },
      delegation,
      intent: {
        eventRef: "event.user.invoice-send-1",
        authorisedActions: ["invoice.send"],
      },
      requestedAction: "invoice.send",
      observedAt: "2026-09-21T10:00:00Z",
      consequence: {
        withinBoundary: false,
        reversible: false,
      },
    });

    expect(result.allowed).toBe(false);
    expect(result.missing).toEqual(
      expect.arrayContaining([
        "delegation.scope_match",
        "delegation.unexpired",
        "consequence.boundary",
        "consequence.reversibility",
      ]),
    );
  });

  it("cannot promote an advisory entity into action authority by satisfying the envelope", () => {
    const result = evaluateEffectiveAuthority({
      stage: "advisory_entity",
      capability: {
        capabilityRef: "cap.quote.send",
        available: true,
        evidenceRef: "e.cap.quote.send",
      },
      delegation,
      intent: {
        eventRef: "event.user.quote-send-2",
        authorisedActions: ["quote.send"],
      },
      requestedAction: "quote.send",
      observedAt: "2026-09-19T10:00:00Z",
      consequence: {
        withinBoundary: true,
        reversible: true,
      },
    });

    expect(result.allowed).toBe(false);
    expect(result.missing).toContain("acting_stage");
  });
});
