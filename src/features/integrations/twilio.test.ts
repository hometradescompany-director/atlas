import { describe, expect, it } from "vitest";
import {
  placeVoiceCall,
  sendSms,
  type TwilioConfig,
} from "./twilio";

const config: TwilioConfig = {
  accountSid: "AC1234567890",
  authToken: "secret-token",
  smsFrom: "+61400000001",
  voiceFrom: "+61400000002",
};

function response(payload: Record<string, unknown>, status = 201): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("Twilio outbound adapter", () => {
  it("sends SMS through the canonical Messages resource without returning destination or body", async () => {
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;
    const receipt = await sendSms("+61411111111", "Need help", {
      config,
      fetchImpl: (async (url, init) => {
        capturedUrl = String(url);
        capturedInit = init;
        return response({ sid: "SM123", status: "queued" });
      }) as typeof fetch,
    });

    expect(capturedUrl).toContain("/Accounts/AC1234567890/Messages.json");
    expect(capturedInit?.method).toBe("POST");
    expect(String((capturedInit?.headers as Record<string, string>).Authorization)).toMatch(/^Basic /);
    const body = new URLSearchParams(String(capturedInit?.body));
    expect(body.get("To")).toBe("+61411111111");
    expect(body.get("From")).toBe("+61400000001");
    expect(body.get("Body")).toBe("Need help");
    expect(receipt).toEqual({
      provider: "twilio",
      channel: "sms",
      sid: "SM123",
      status: "queued",
    });
    expect(JSON.stringify(receipt)).not.toContain("+61411111111");
    expect(JSON.stringify(receipt)).not.toContain("Need help");
  });

  it("places a bounded TTS voice call through the Calls resource", async () => {
    let capturedInit: RequestInit | undefined;
    const receipt = await placeVoiceCall("+61411111111", "Help & call me", {
      config,
      fetchImpl: (async (_url, init) => {
        capturedInit = init;
        return response({ sid: "CA123", status: "queued" });
      }) as typeof fetch,
    });

    const body = new URLSearchParams(String(capturedInit?.body));
    expect(body.get("From")).toBe("+61400000002");
    expect(body.get("Twiml")).toBe("<Response><Say>Help &amp; call me</Say></Response>");
    expect(receipt.channel).toBe("voice");
    expect(receipt.sid).toBe("CA123");
  });

  it("fails closed when Twilio rejects a request", async () => {
    await expect(
      sendSms("+61411111111", "Need help", {
        config,
        fetchImpl: (async () => response({ code: 21211 }, 400)) as typeof fetch,
      }),
    ).rejects.toThrow("Twilio Messages API returned HTTP 400");
  });
});
