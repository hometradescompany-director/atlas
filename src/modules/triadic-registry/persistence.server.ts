import "@tanstack/react-start/server-only";
import { createClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";
import { replayHistory, validateRequest, type HistoryEvent } from "./history";
import { canonicalPath } from "./registry";

type Request = Readonly<{
  requestId: string;
  evidenceRefs: readonly string[];
}>;
type Allocation = Request & Readonly<{ parentId: string; segment: number }>;

/**
 * Trusted server-only opt-in. No route, createServerFn, automatic initialization,
 * or best-effort emitter. SQL checks the authenticated actor's staff membership
 * again. system_events is the sole durable lineage state.
 */
export const persistentRegistry = {
  async history() {
    const { data, error } = await supabaseAdmin.rpc("triadic_registry_history");
    if (error) throw error;
    return replayHistory(data);
  },
  async initialize(request: Request) {
    return write("initialize", request);
  },
  async allocate(request: Allocation) {
    canonicalPath([request.segment]);
    if (
      typeof request.parentId !== "string" ||
      !/^atlas:(0|[1-9]\d*(?:\.[1-9]\d*)*)$/.test(request.parentId)
    ) {
      throw new Error("Invalid parent identity");
    }
    return write("allocate", request);
  },
};

async function write(
  operation: "initialize" | "allocate",
  request: Request | Allocation,
): Promise<HistoryEvent> {
  const actorUserId = await authenticatedActorId();
  validateRequest(request.requestId, actorUserId, request.evidenceRefs);
  const allocation = "parentId" in request ? request : undefined;
  const { data, error } = await supabaseAdmin.rpc("triadic_registry_write", {
    _operation: operation,
    _request_id: request.requestId,
    _actor_user_id: actorUserId,
    _evidence_refs: [...request.evidenceRefs],
    _parent_id: allocation?.parentId ?? null,
    _segment: allocation?.segment ?? null,
  });
  if (error) throw error;
  // RPC returns complete committed history, including an idempotently replayed receipt.
  const history = replayHistory(data);
  const receipt = history.events.find((event) => event.payload.requestId === request.requestId);
  if (
    !receipt ||
    receipt.actorUserId !== actorUserId ||
    receipt.name !==
      (operation === "initialize"
        ? "triadic_registry.initialized"
        : "triadic_registry.child_allocated") ||
    JSON.stringify(receipt.payload.evidenceRefs) !== JSON.stringify(request.evidenceRefs) ||
    (allocation &&
      (receipt.payload.node?.parentId !== allocation.parentId ||
        receipt.payload.node.path.at(-1) !== allocation.segment))
  )
    throw new Error("Persistence receipt mismatch");
  return receipt;
}

async function authenticatedActorId(): Promise<string> {
  const authorization = getRequest()?.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !key) throw new Error("Authenticated principal is required");

  const authClient = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await authClient.auth.getClaims(token);
  if (error || typeof data?.claims?.sub !== "string")
    throw new Error("Authenticated principal could not be verified");
  return data.claims.sub;
}
