import "@tanstack/react-start/server-only";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { replayHistory, validateRequest, type HistoryEvent } from "./history";
import { canonicalPath } from "./registry";

type Request = Readonly<{
  requestId: string;
  actorUserId: string;
  evidenceRefs: readonly string[];
}>;
type Allocation = Request & Readonly<{ parentId: string; segment: number }>;

/**
 * Trusted server-only opt-in. No route, createServerFn, automatic initialization,
 * or best-effort emitter. Callers supply an authenticated staff actor; SQL checks
 * staff membership again. system_events is the sole durable lineage state.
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
  validateRequest(request.requestId, request.actorUserId, request.evidenceRefs);
  const allocation = "parentId" in request ? request : undefined;
  const { data, error } = await supabaseAdmin.rpc("triadic_registry_write", {
    _operation: operation,
    _request_id: request.requestId,
    _actor_user_id: request.actorUserId,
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
    receipt.actorUserId !== request.actorUserId ||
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
