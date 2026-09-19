// Atlas provenance intake — evidence-backed source bridge pulse read model.
// SERVER ONLY. Read-only projection over existing Gateway audit + event spine.
//
// This does not own bridge state, create evidence, mutate custody, or infer source
// success. It reports only what Atlas itself can presently observe.

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  projectSourceBridgePulse,
  type SourceBridgePulse,
} from "./bridge-pulse";
import type { ChatTurnCaptureReceipt } from "./chat-turn";

const PROVENANCE_HOOK_PATH = "/api/public/hooks/chatgpt-provenance";
const CHAT_TURN_EVENT = "self_provenance.chat_turn_captured";

interface GatewayRequestObservation {
  client_id: string | null;
  allowed: boolean;
  status_code: number;
  created_at: string;
}

interface EventObservation {
  payload: Record<string, unknown> | null;
  occurred_at: string;
}

function receiptFromPayload(payload: Record<string, unknown> | null): ChatTurnCaptureReceipt | null {
  const candidate = payload?.["capture_receipt"];
  return candidate && typeof candidate === "object"
    ? candidate as ChatTurnCaptureReceipt
    : null;
}

export async function readSourceBridgePulse(
  now: () => Date = () => new Date(),
): Promise<SourceBridgePulse> {
  const [requestResult, eventResult] = await Promise.all([
    supabaseAdmin
      .from("gateway_requests")
      .select("client_id, allowed, status_code, created_at")
      .eq("path", PROVENANCE_HOOK_PATH)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabaseAdmin
      .from("system_events")
      .select("payload, occurred_at")
      .eq("name", CHAT_TURN_EVENT)
      .order("occurred_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (requestResult.error) throw new Error(requestResult.error.message);
  if (eventResult.error) throw new Error(eventResult.error.message);

  const request = requestResult.data as GatewayRequestObservation | null;
  const event = eventResult.data as EventObservation | null;
  const latestReceipt = event ? receiptFromPayload(event.payload) : null;

  const sourceReportedSuccess =
    request?.allowed === true && request.status_code >= 200 && request.status_code < 300
      ? request.created_at
      : null;
  const sourceReportedFailure =
    request && (!request.allowed || request.status_code >= 400)
      ? request.created_at
      : null;

  return projectSourceBridgePulse({
    bridgeRef: "bridge:chatgpt-provenance",
    gatewayClientRef: request?.client_id ?? null,
    observedAt: now().toISOString(),
    // Atlas cannot see the source-side queue from this repository.
    backlogCount: null,
    lastAttemptAt: request?.created_at ?? null,
    // These are Gateway-side transport observations, not claims from an external queue.
    lastSourceReportedSuccessAt: sourceReportedSuccess,
    lastSourceReportedFailureAt: sourceReportedFailure,
    latestAtlasReceipt: latestReceipt,
  });
}
