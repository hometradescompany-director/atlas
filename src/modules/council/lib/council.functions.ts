// Council/v0 — server functions.
//
// The browser never talks to a provider. It sends a topic, a message and the
// seats it wants at the table; the server resolves bindings, refuses anything
// unbound, builds the bounded fan-out, and returns turns with their evidence.

import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

import { currentSeatStatuses, invokeSeat } from "../council.server";
import {
  appendTurn,
  buildFanOut,
  createSession,
  renderFanOut,
  seatTurn,
  stewardTurn,
} from "../transcript";
import { isCouncilSeatId } from "../types";
import type {
  CouncilSeatId,
  CouncilSession,
  CouncilTurn,
  FanOutContext,
  SeatStatus,
} from "../types";

export interface CouncilRoundInput {
  sessionId: string;
  topic: string;
  round: number;
  seatIds: string[];
  /** The steward's message for this round. Required for round 1. */
  message: string;
  /** Optional durable human seed that originated this round. */
  sourceSeedId?: string;
  /** Turns already recorded in this session, in order. */
  priorTurns: CouncilTurn[];
}

export interface CouncilRoundResult {
  turns: CouncilTurn[];
  fanOut: FanOutContext[];
  statuses: SeatStatus[];
}

async function requireStaff(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("is_staff", { _user_id: userId });
  if (error) throw error;
  if (data !== true) throw new Error("Forbidden — staff role required");
}

/** Seat bindings resolved from configuration presence. Names only, no values. */
export const getCouncilSeatStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SeatStatus[]> => {
    await requireStaff(context.supabase, context.userId);
    return currentSeatStatuses();
  });

export const runCouncilRound = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: CouncilRoundInput) => {
    if (!data || typeof data !== "object") throw new Error("Invalid input");
    if (typeof data.topic !== "string" || data.topic.trim().length === 0) {
      throw new Error("A council session needs a topic.");
    }
    if (typeof data.message !== "string" || data.message.trim().length === 0) {
      throw new Error("A council round needs a message.");
    }
    if (!Array.isArray(data.seatIds) || data.seatIds.length === 0) {
      throw new Error("Choose at least one seat.");
    }
    const seatIds = data.seatIds.filter(isCouncilSeatId);
    if (seatIds.length === 0) throw new Error("No recognised seat was chosen.");
    const round = Number(data.round);
    if (!Number.isInteger(round) || round < 1 || round > 2) {
      throw new Error("Council/v0 supports rounds 1 and 2 only.");
    }
    const sourceSeedId = typeof data.sourceSeedId === "string" && data.sourceSeedId.trim()
      ? data.sourceSeedId.trim().slice(0, 80)
      : undefined;
    return {
      sessionId: String(data.sessionId).slice(0, 80),
      topic: data.topic.slice(0, 2_000),
      message: data.message.slice(0, 8_000),
      round,
      seatIds,
      ...(sourceSeedId ? { sourceSeedId } : {}),
      priorTurns: Array.isArray(data.priorTurns) ? (data.priorTurns as CouncilTurn[]) : [],
    } satisfies CouncilRoundInput;
  })
  .handler(async ({ data, context }): Promise<CouncilRoundResult> => {
    await requireStaff(context.supabase, context.userId);
    const statuses = currentSeatStatuses();
    const byId = new Map(statuses.map((s) => [s.seat.id, s]));

    let session: CouncilSession = {
      ...createSession({
        id: data.sessionId,
        topic: data.topic,
        seatIds: data.seatIds as CouncilSeatId[],
        createdAt: new Date().toISOString(),
      }),
      turns: data.priorTurns,
    };

    const now = () => new Date().toISOString();
    const steward = stewardTurn(session, {
      id: `${data.sessionId}:r${data.round}:steward`,
      round: data.round,
      text: data.message,
      at: now(),
      ...(data.sourceSeedId ? { sourceSeedId: data.sourceSeedId } : {}),
    });
    session = appendTurn(session, steward);

    const produced: CouncilTurn[] = [steward];
    const fanOut: FanOutContext[] = [];

    // Sequential: one seat's failure must never discard another's answer.
    for (const seatId of data.seatIds as CouncilSeatId[]) {
      const status = byId.get(seatId);
      if (!status) continue;

      const ctx = buildFanOut(session, seatId, data.round);
      fanOut.push(ctx);

      const result =
        status.state === "connected"
          ? await invokeSeat(status, renderFanOut(ctx))
          : { outcome: "failed" as const, text: "", evidence: [], latencyMs: 0 };

      const turn = seatTurn(session, {
        id: `${data.sessionId}:r${data.round}:${seatId}`,
        round: data.round,
        seatId,
        parentTurnId: steward.id,
        at: now(),
        status,
        text: result.text,
        outcome: result.outcome,
        evidence: result.evidence,
        latencyMs: result.latencyMs,
      });

      session = appendTurn(session, turn);
      produced.push(turn);
    }

    return { turns: produced, fanOut, statuses };
  });
