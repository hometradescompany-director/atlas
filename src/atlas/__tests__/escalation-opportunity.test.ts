import { describe, expect, it } from "vitest";

import {
  ESCALATION_OPPORTUNITY_EVENTS,
  evaluateEscalationOpportunity,
} from "../industries/escalation-opportunity";
import { HEALTHCARE_HUB } from "../industries/healthcare";

const base = {
  requiresEscalation: true,
  signalReceivedAt: "2026-09-21T04:00:00Z",
  decisionDeadlineAt: "2026-09-21T04:10:00Z",
  evaluatedAt: "2026-09-21T04:11:00Z",
  routingCapabilityAvailable: true,
  receivingRoleCanRoute: true,
};

describe("escalation opportunity policy", () => {
  it("marks an expired routable signal as an explicit missed opportunity", () => {
    expect(evaluateEscalationOpportunity(base)).toMatchObject({
      status: "opportunity_missed",
      event: "escalation.opportunity_missed",
    });
  });

  it("does not treat absent capability as a moralised missed opportunity", () => {
    expect(
      evaluateEscalationOpportunity({
        ...base,
        routingCapabilityAvailable: false,
      }),
    ).toMatchObject({
      status: "capability_absent",
      event: "escalation.capability_absent",
    });
  });

  it("accepts explicit routing as resolution", () => {
    expect(
      evaluateEscalationOpportunity({
        ...base,
        routedAt: "2026-09-21T04:05:00Z",
      }),
    ).toMatchObject({
      status: "handled",
      event: "escalation.routed",
    });
  });

  it("accepts an explicit reasoned decline as resolution", () => {
    expect(
      evaluateEscalationOpportunity({
        ...base,
        declinedAt: "2026-09-21T04:05:00Z",
        declineReason: "Outside role authority; transferred to clinical lead.",
      }),
    ).toMatchObject({
      status: "declined_with_reason",
      event: "escalation.declined_with_reason",
    });
  });

  it("keeps the opportunity pending while the decision window is open", () => {
    expect(
      evaluateEscalationOpportunity({
        ...base,
        evaluatedAt: "2026-09-21T04:09:00Z",
        acknowledgedAt: "2026-09-21T04:01:00Z",
      }),
    ).toMatchObject({
      status: "pending",
      event: "escalation.acknowledged",
    });
  });

  it("does nothing when upstream classification says escalation is not required", () => {
    expect(
      evaluateEscalationOpportunity({
        ...base,
        requiresEscalation: false,
      }),
    ).toMatchObject({
      status: "not_applicable",
      event: null,
    });
  });

  it("keeps the complete event vocabulary inspectable", () => {
    expect(ESCALATION_OPPORTUNITY_EVENTS).toEqual([
      "escalation.signal_received",
      "escalation.acknowledged",
      "escalation.routed",
      "escalation.declined_with_reason",
      "escalation.capability_absent",
      "escalation.opportunity_missed",
    ]);
  });
});


describe("healthcare projection integration", () => {
  it("wires escalation opportunity events into the decision spine", () => {
    const decision = HEALTHCARE_HUB.spine.find((stage) => stage.id === "decision");
    expect(decision?.emits).toEqual(
      expect.arrayContaining([...ESCALATION_OPPORTUNITY_EVENTS]),
    );
  });

  it("keeps capability absence distinct from a missed opportunity", () => {
    const escalation = HEALTHCARE_HUB.registries.find(
      (registry) => registry.kind === "escalation",
    );
    expect(escalation?.description).toContain("capability absence");
    expect(escalation?.pressure).toContain("opportunity_missed");
    expect(escalation?.pressure).toContain("absent capability");
  });
});
