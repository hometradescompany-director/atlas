// Council/v0 — sessions, turns and bounded fan-out. Pure, no I/O.
import { u } from "@/modules/software/types";
import { getSeat, seatMaySpeak } from "./seats";
import {
  COUNCIL_CONTRACT,
  type CouncilSeatId,
  type CouncilSession,
  type CouncilTurn,
  type FanOutBlock,
  type FanOutContext,
  type SeatBindingState,
  type SeatStatus,
} from "./types";

export const FANOUT_LIMIT_CHARS = 6_000;

export function createSession(input: { id: string; topic: string; seatIds: readonly CouncilSeatId[]; createdAt: string }): CouncilSession {
  return { id: input.id, contract: COUNCIL_CONTRACT, topic: input.topic.trim(), createdAt: input.createdAt, seatIds: [...new Set(input.seatIds)], turns: [] };
}

function nextOrder(session: CouncilSession): number {
  return session.turns.length === 0 ? 1 : Math.max(...session.turns.map((t) => t.order)) + 1;
}

export function appendTurn(session: CouncilSession, turn: CouncilTurn): CouncilSession {
  return { ...session, turns: [...session.turns, turn] };
}

export function stewardTurn(
  session: CouncilSession,
  input: { id: string; round: number; text: string; at: string; sourceSeedId?: string },
): CouncilTurn {
  return {
    id: input.id,
    sessionId: session.id,
    round: input.round,
    order: nextOrder(session),
    role: "steward",
    seatId: null,
    parentTurnId: null,
    ...(input.sourceSeedId ? { sourceSeedId: input.sourceSeedId } : {}),
    at: input.at,
    text: input.text,
    outcome: "spoken",
    bindingAtTime: "connected",
    providerAtTime: u<string>("not-yet-declared", "The steward is a human, not a provider."),
    modelAtTime: u<string>("not-yet-declared"),
    evidence: input.sourceSeedId ? ["human steward input", `human seed:${input.sourceSeedId}`] : ["human steward input"],
  };
}

export interface SeatTurnInput {
  id: string;
  round: number;
  seatId: CouncilSeatId;
  parentTurnId: string | null;
  at: string;
  status: SeatStatus;
  text: string;
  outcome: Exclude<import("./types").TurnOutcome, never>;
  evidence: readonly string[];
  latencyMs?: number;
}

export function seatTurn(session: CouncilSession, input: SeatTurnInput): CouncilTurn {
  const seat = getSeat(input.seatId);
  const state: SeatBindingState = input.status.state;
  const allowed = seatMaySpeak(state);
  const refused = !allowed;
  const text = refused ? `No reply. This seat is ${state}: ${input.status.blockers.join("; ") || "no binding recorded"}.` : input.text;
  return {
    id: input.id,
    sessionId: session.id,
    round: input.round,
    order: nextOrder(session),
    role: "seat",
    seatId: input.seatId,
    parentTurnId: input.parentTurnId,
    at: input.at,
    text,
    outcome: refused ? "refused" : input.outcome,
    bindingAtTime: state,
    providerAtTime: seat ? seat.binding.provider : u<string>("cannot-locate"),
    modelAtTime: seat ? seat.binding.model : u<string>("cannot-locate"),
    evidence: refused ? ["refused before transport: seat not connected"] : [...input.evidence],
    ...(input.latencyMs !== undefined && !refused ? { latencyMs: input.latencyMs } : {}),
  };
}

export function orderedTurns(session: CouncilSession): CouncilTurn[] { return [...session.turns].sort((a, b) => a.order - b.order); }
export function turnsForRound(session: CouncilSession, round: number): CouncilTurn[] { return orderedTurns(session).filter((t) => t.round === round); }
export function turnsBySeat(session: CouncilSession): Map<CouncilSeatId, CouncilTurn[]> {
  const map = new Map<CouncilSeatId, CouncilTurn[]>();
  for (const t of orderedTurns(session)) {
    if (t.role !== "seat" || !t.seatId) continue;
    map.set(t.seatId, [...(map.get(t.seatId) ?? []), t]);
  }
  return map;
}

export interface RoundOutcome { round: number; spoken: number; refused: number; failed: number; consensus: null; }
export function roundOutcome(session: CouncilSession, round: number): RoundOutcome {
  const turns = turnsForRound(session, round).filter((t) => t.role === "seat");
  return { round, spoken: turns.filter((t) => t.outcome === "spoken").length, refused: turns.filter((t) => t.outcome === "refused").length, failed: turns.filter((t) => t.outcome === "failed").length, consensus: null };
}

export function buildFanOut(session: CouncilSession, seatId: CouncilSeatId, round: number, limitChars: number = FANOUT_LIMIT_CHARS): FanOutContext {
  const blocks: FanOutBlock[] = [{ label: "Council topic", text: session.topic }];
  const steward = orderedTurns(session).filter((t) => t.role === "steward");
  for (const t of steward) {
    blocks.push({ label: `Steward · round ${t.round}`, text: t.text });
    if (t.sourceSeedId) blocks.push({ label: "Human seed reference", text: t.sourceSeedId });
  }
  if (round > 1) {
    for (const t of orderedTurns(session)) {
      if (t.role !== "seat" || t.round >= round || t.outcome !== "spoken") continue;
      blocks.push({ label: `${t.seatId} · round ${t.round}`, text: t.text });
    }
  }
  let used = 0;
  let truncated = false;
  const kept: FanOutBlock[] = [];
  for (const b of blocks) {
    const cost = b.label.length + b.text.length + 2;
    if (used + cost > limitChars) {
      const room = limitChars - used - b.label.length - 2;
      if (room > 80) { kept.push({ label: b.label, text: `${b.text.slice(0, room)}…` }); used = limitChars; }
      truncated = true;
      break;
    }
    kept.push(b); used += cost;
  }
  return { seatId, round, blocks: kept, totalChars: used, truncated, limitChars };
}

export function renderFanOut(ctx: FanOutContext): string {
  return ctx.blocks.map((b) => `## ${b.label}\n${b.text}`).join("\n\n");
}
