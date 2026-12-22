import { describe, expect, it } from "vitest";
import {
  OutsideHelpRefusal,
  dispatchOutsideHelp,
  type OutsideHelpRequest,
} from "./outside-help.server";

const base: OutsideHelpRequest = {
  channel: "sms",
  destination: "+61411111111",
  destinationKind: "trusted_contact",
  message: "Please call me. I need help getting medical care.",
  purpose: "user-requested welfare escalation",
  urgency: "urgent",
  authorityRef: "authority:current-user:explicit",
  confirmedExternalDispatch: true,
};

describe("outside-help dispatch", () => {
  it("requires explicit current dispatch authority", async () => {
    await expect(dispatchOutsideHelp(
      { ...base, confirmedExternalDispatch: false },
      {
        sendSmsImpl: async () => ({
          provider: "twilio",
          channel: "sms",
          sid: "SM-never",
          status: "queued",
        }),
      },
    )).rejects.toMatchObject<Partial<OutsideHelpRefusal>>({ code: "authority_not_confirmed" });
  });

  it("refuses reserved emergency-service destinations until a dedicated bridge exists", async () => {
    await expect(dispatchOutsideHelp(
      { ...base, destinationKind: "emergency_service", destination: "+61112" },
    )).rejects.toMatchObject<Partial<OutsideHelpRefusal>>({
      code: "emergency_bridge_not_configured",
    });
  });

  it("dispatches to a trusted contact and returns a PII-minimised receipt", async () => {
    const receipt = await dispatchOutsideHelp(base, {
      sendSmsImpl: async (to, body) => {
        expect(to).toBe("+61411111111");
        expect(body).toContain("medical care");
        return {
          provider: "twilio",
          channel: "sms",
          sid: "SM-help",
          status: "queued",
        };
      },
      now: () => new Date("2026-09-21T12:00:00.000Z"),
    });

    expect(receipt).toMatchObject({
      provider: "twilio",
      channel: "sms",
      sid: "SM-help",
      destinationKind: "trusted_contact",
      urgency: "urgent",
      authorityRef: "authority:current-user:explicit",
      dispatchedAt: "2026-09-21T12:00:00.000Z",
    });
    expect(JSON.stringify(receipt)).not.toContain("+61411111111");
    expect(JSON.stringify(receipt)).not.toContain("medical care");
  });
});
