// Twilio outbound provider adapter.
//
// Server-side only. Credentials are resolved at call time and never returned
// in provider receipts. The adapter exposes the existing SMS seam plus a
// bounded text-to-speech voice-call seam for trusted external contacts.

type RuntimeGlobals = typeof globalThis & {
  Deno?: { env?: { get?: (name: string) => string | undefined } };
  process?: { env?: Record<string, string | undefined> };
};

export interface TwilioConfig {
  readonly accountSid: string;
  readonly authToken: string;
  readonly smsFrom: string;
  readonly voiceFrom: string;
}

export interface TwilioDispatchReceipt {
  readonly provider: "twilio";
  readonly channel: "sms" | "voice";
  readonly sid: string;
  readonly status: string;
}

export interface TwilioDispatchOptions {
  readonly config?: TwilioConfig;
  readonly fetchImpl?: typeof fetch;
}

function runtimeEnv(name: string): string | undefined {
  const runtime = globalThis as RuntimeGlobals;
  return runtime.Deno?.env?.get?.(name) ?? runtime.process?.env?.[name];
}

function requiredEnv(name: string): string {
  const value = runtimeEnv(name)?.trim();
  if (!value) throw new Error(`Twilio is not configured: missing ${name}`);
  return value;
}

export function readTwilioConfig(): TwilioConfig {
  const from = requiredEnv("TWILIO_FROM");
  return {
    accountSid: requiredEnv("TWILIO_ACCOUNT_SID"),
    authToken: requiredEnv("TWILIO_AUTH_TOKEN"),
    smsFrom: from,
    voiceFrom: runtimeEnv("TWILIO_VOICE_FROM")?.trim() || from,
  };
}

function assertE164(value: string, field: string): void {
  if (!/^\+[1-9]\d{7,14}$/.test(value)) {
    throw new Error(`${field} must be an E.164 phone number`);
  }
}

function authHeader(config: TwilioConfig): string {
  const raw = `${config.accountSid}:${config.authToken}`;
  if (typeof btoa === "function") return `Basic ${btoa(raw)}`;
  const BufferCtor = (globalThis as typeof globalThis & {
    Buffer?: { from: (value: string, encoding: string) => { toString: (encoding: string) => string } };
  }).Buffer;
  if (BufferCtor) return `Basic ${BufferCtor.from(raw, "utf8").toString("base64")}`;
  throw new Error("Runtime cannot encode Twilio Basic authentication");
}

function xmlEscape(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

async function postTwilio(
  resource: "Messages" | "Calls",
  form: URLSearchParams,
  channel: TwilioDispatchReceipt["channel"],
  options: TwilioDispatchOptions,
): Promise<TwilioDispatchReceipt> {
  const config = options.config ?? readTwilioConfig();
  const doFetch = options.fetchImpl ?? fetch;
  const response = await doFetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(config.accountSid)}/${resource}.json`,
    {
      method: "POST",
      headers: {
        Authorization: authHeader(config),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
    },
  );

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    // A provider response without JSON is still classified by HTTP status.
  }

  if (!response.ok) {
    const code = typeof payload.code === "number" || typeof payload.code === "string"
      ? ` (provider code ${String(payload.code)})`
      : "";
    throw new Error(`Twilio ${resource} API returned HTTP ${response.status}${code}`);
  }

  const sid = typeof payload.sid === "string" ? payload.sid : "";
  if (!sid) throw new Error(`Twilio ${resource} API returned no provider SID`);

  return {
    provider: "twilio",
    channel,
    sid,
    status: typeof payload.status === "string" ? payload.status : "accepted",
  };
}

export async function sendSms(
  to: string,
  body: string,
  options: TwilioDispatchOptions = {},
): Promise<TwilioDispatchReceipt> {
  const config = options.config ?? readTwilioConfig();
  assertE164(to, "SMS destination");
  assertE164(config.smsFrom, "TWILIO_FROM");
  const message = body.trim();
  if (!message) throw new Error("SMS body must not be empty");
  if (message.length > 4000) throw new Error("SMS body exceeds the 4000 character safety limit");

  return postTwilio(
    "Messages",
    new URLSearchParams({ To: to, From: config.smsFrom, Body: message }),
    "sms",
    { ...options, config },
  );
}

export async function placeVoiceCall(
  to: string,
  message: string,
  options: TwilioDispatchOptions = {},
): Promise<TwilioDispatchReceipt> {
  const config = options.config ?? readTwilioConfig();
  assertE164(to, "Voice destination");
  assertE164(config.voiceFrom, "TWILIO_VOICE_FROM");
  const spoken = message.trim();
  if (!spoken) throw new Error("Voice message must not be empty");
  if (spoken.length > 4000) throw new Error("Voice message exceeds the 4000 character safety limit");

  const twiml = `<Response><Say>${xmlEscape(spoken)}</Say></Response>`;
  return postTwilio(
    "Calls",
    new URLSearchParams({ To: to, From: config.voiceFrom, Twiml: twiml }),
    "voice",
    { ...options, config },
  );
}
