import { describe, expect, it } from "vitest";
import { assessHandoffContinuity, assessProceduralBurden } from "../index";

describe("procedural burden continuity", () => {
  it("separates machine-compatible latency from irreducible human gates", () => {
    const a = assessProceduralBurden({
      process: "institutional intake",
      machineCanWait: true,
      machineCanPoll: true,
      machineCanCarryState: true,
      requiresHumanIdentity: true,
      requiresHumanConsent: true,
      humanWaitMinutes: 75,
    });

    expect(a.machineDelegable).toBe(true);
    expect(a.delegableOperations).toEqual(["wait", "poll", "carry_state"]);
    expect(a.humanPresenceRequired).toBe(true);
    expect(a.humanGates).toEqual(["identity_verification", "consent"]);
    expect(a.humanTimeAtRiskMinutes).toBe(75);
  });

  it("surfaces administrative category mismatch instead of flattening reality", () => {
    const a = assessProceduralBurden({
      process: "eligibility workflow",
      administrativeCategoryMatchesReality: false,
      nextOwnerKnown: true,
    });

    expect(a.projectionMismatch).toBe(true);
    expect(a.requiresFollowUp).toBe(true);
    expect(a.burdenFlags).toContain("administrative_projection_mismatch");
  });

  it("treats an overdue expected callback as an open causal chain", () => {
    const a = assessProceduralBurden({
      process: "intake callback",
      expectedCallbackOverdue: true,
      nextOwnerKnown: false,
    });

    expect(a.orphanedExpectedEvent).toBe(true);
    expect(a.requiresFollowUp).toBe(true);
    expect(a.burdenFlags).toContain("expected_event_overdue");
    expect(a.burdenFlags).toContain("next_owner_unknown");
  });
});

describe("handoff continuity", () => {
  it("does not treat sender completion as end-to-end closure", () => {
    const a = assessHandoffContinuity({
      handoff: "clinical note transfer",
      sent: true,
      senderMarkedComplete: true,
      received: false,
      expectedByPassed: true,
    });

    expect(a.handoffClosed).toBe(false);
    expect(a.objectiveClosed).toBe(false);
    expect(a.localCompletionOnly).toBe(true);
    expect(a.status).toBe("stalled");
    expect(a.flags).toContain("sent_not_received");
  });

  it("keeps accepted work open until action and outcome are observed", () => {
    const accepted = assessHandoffContinuity({
      handoff: "case transfer",
      sent: true,
      received: true,
      acknowledged: true,
      disposition: "accepted",
      actionCompleted: false,
    });
    expect(accepted.responsibilityTransferred).toBe(true);
    expect(accepted.status).toBe("accepted_pending_action");
    expect(accepted.objectiveClosed).toBe(false);

    const acted = assessHandoffContinuity({
      handoff: "case transfer",
      sent: true,
      received: true,
      acknowledged: true,
      disposition: "accepted",
      actionCompleted: true,
      outcomeObserved: false,
    });
    expect(acted.handoffClosed).toBe(true);
    expect(acted.status).toBe("handoff_resolved_objective_open");
    expect(acted.objectiveClosed).toBe(false);
  });

  it("requires a named owner before a redirect can close the handoff", () => {
    const a = assessHandoffContinuity({
      handoff: "referral",
      sent: true,
      received: true,
      acknowledged: true,
      disposition: "redirected",
      nextOwnerKnown: false,
    });

    expect(a.handoffClosed).toBe(false);
    expect(a.status).toBe("redirected_pending_owner");
    expect(a.flags).toContain("redirect_without_named_owner");
  });

  it("closes only when the handoff and observable objective are closed", () => {
    const a = assessHandoffContinuity({
      handoff: "completed transfer",
      sent: true,
      received: true,
      acknowledged: true,
      disposition: "accepted",
      actionCompleted: true,
      outcomeObserved: true,
    });

    expect(a.handoffClosed).toBe(true);
    expect(a.objectiveClosed).toBe(true);
    expect(a.status).toBe("closed");
    expect(a.requiresFollowUp).toBe(false);
  });
});
