import { describe, expect, it } from "vitest";
import { communicationEventName } from "../lib/event-name";

describe("communications event routing", () => {
  it.each([
    ["email", "inbound", "communication.email.received"],
    ["email", "outbound", "communication.email.sent"],
    ["sms", "inbound", "communication.sms.received"],
    ["sms", "outbound", "communication.sms.sent"],
  ])("maps %s %s to %s", (channel, direction, expected) => {
    expect(communicationEventName(channel, direction)).toBe(expected);
  });
});
