// Select registered communication events without mislabelling email as SMS.
// Preserve legacy routing for other channels until their event contract is reconciled.
export function communicationEventName(channel: string, direction: string) {
  if (channel === "email") {
    return direction === "outbound" ? "communication.email.sent" : "communication.email.received";
  }
  return direction === "outbound" ? "communication.sms.sent" : "communication.sms.received";
}
