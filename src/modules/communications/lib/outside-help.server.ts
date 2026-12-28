import {
  placeVoiceCall,
  sendSms,
  type TwilioDispatchReceipt,
} from "../../../features/integrations/twilio";

export type OutsideHelpChannel = "sms" | "voice";
export type OutsideHelpUrgency = "routine" | "urgent" | "emergency";
export type OutsideHelpDestinationKind =
  | "trusted_contact"
  | "care_provider"
  | "legal_contact"
  | "other"
  | "emergency_service";

export interface OutsideHelpRequest {
  readonly channel: OutsideHelpChannel;
  readonly destination: string;
  readonly destinationKind: OutsideHelpDestinationKind;
  readonly message: string;
  readonly purpose: string;
  readonly urgency: OutsideHelpUrgency;
  readonly authorityRef: string;
  readonly confirmedExternalDispatch: boolean;
}

export interface OutsideHelpDispatchReceipt extends TwilioDispatchReceipt {
  readonly destinationKind: Exclude<OutsideHelpDestinationKind, "emergency_service">;
  readonly urgency: OutsideHelpUrgency;
  readonly purpose: string;
  readonly authorityRef: string;
  readonly dispatchedAt: string;
}

export interface OutsideHelpDispatchOptions {
  readonly sendSmsImpl?: typeof sendSms;
  readonly placeVoiceCallImpl?: typeof placeVoiceCall;
  readonly now?: () => Date;
}

export type OutsideHelpRefusalCode =
  | "authority_not_confirmed"
  | "authority_ref_missing"
  | "destination_invalid"
  | "emergency_bridge_not_configured"
  | "message_empty"
  | "purpose_missing";

export class OutsideHelpRefusal extends Error {
  constructor(
    readonly code: OutsideHelpRefusalCode,
    message: string,
  ) {
    super(message);
    this.name = "OutsideHelpRefusal";
  }
}

function validateRequest(input: OutsideHelpRequest): void {
  if (!input.confirmedExternalDispatch) {
    throw new OutsideHelpRefusal(
      "authority_not_confirmed",
      "External dispatch requires explicit confirmation for this invocation.",
    );
  }
  if (!input.authorityRef.trim()) {
    throw new OutsideHelpRefusal(
      "authority_ref_missing",
      "External dispatch requires a current authority reference.",
    );
  }
  if (!input.purpose.trim()) {
    throw new OutsideHelpRefusal("purpose_missing", "External dispatch requires a stated purpose.");
  }
  if (!input.message.trim()) {
    throw new OutsideHelpRefusal("message_empty", "External dispatch message must not be empty.");
  }
  if (input.destinationKind === "emergency_service") {
    throw new OutsideHelpRefusal(
      "emergency_bridge_not_configured",
      "Direct emergency-service calling is not enabled. A future bridge must preserve live operator interaction, caller location, callback semantics and jurisdiction-specific provider requirements.",
    );
  }
  if (!/^\+[1-9]\d{7,14}$/.test(input.destination)) {
    throw new OutsideHelpRefusal(
      "destination_invalid",
      "Outside-help destinations must be E.164 phone numbers. Short codes and emergency numbers are deliberately refused.",
    );
  }
}

export async function dispatchOutsideHelp(
  input: OutsideHelpRequest,
  options: OutsideHelpDispatchOptions = {},
): Promise<OutsideHelpDispatchReceipt> {
  validateRequest(input);

  const providerReceipt = input.channel === "sms"
    ? await (options.sendSmsImpl ?? sendSms)(input.destination, input.message)
    : await (options.placeVoiceCallImpl ?? placeVoiceCall)(input.destination, input.message);

  return {
    ...providerReceipt,
    destinationKind: input.destinationKind as Exclude<OutsideHelpDestinationKind, "emergency_service">,
    urgency: input.urgency,
    purpose: input.purpose.trim(),
    authorityRef: input.authorityRef.trim(),
    dispatchedAt: (options.now ?? (() => new Date()))().toISOString(),
  };
}
