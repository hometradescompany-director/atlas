// Council/v0 — declarative types.
//
// A Council is a bounded, advisory, multi-seat conversation surface. A SEAT is
// an identity at the table; it is deliberately NOT a provider, a model or a
// transport. A seat may exist with no binding at all, and an unbound seat can
// never speak.
//
// Nothing in this module grants authority. Membership of the council does not
// authorise repository writes, deployments, security actions, data mutation or
// impersonation of any human. That is an invariant, asserted structurally
// below and tested, not merely documented.

import type { EvidenceRef } from "@/modules/holonarchy/types";
import type { Field } from "@/modules/software/types";

export const COUNCIL_NAME = "Council" as const;
export const COUNCIL_VERSION = "v0" as const;
export const COUNCIL_CONTRACT = `${COUNCIL_NAME}/${COUNCIL_VERSION}` as const;

export const COUNCIL_SEAT_IDS = [
  "gemini",
  "sol",
  "astra",
  "sam",
  "codex",
  "copilot",
  "luna",
  "terra",
  "victor",
  "lovable",
] as const;

export type CouncilSeatId = (typeof COUNCIL_SEAT_IDS)[number];

export function isCouncilSeatId(v: string): v is CouncilSeatId {
  return (COUNCIL_SEAT_IDS as readonly string[]).includes(v);
}

export type SeatBindingState = "connected" | "declared" | "unavailable";
export type SeatCapability = "respond_text";

export interface SeatProviderBinding {
  provider: Field<string>;
  model: Field<string>;
  transport: Field<string>;
}

export interface SeatAuthority {
  grantsAuthority: false;
  withheld: readonly string[];
}

export interface CouncilSeat {
  id: CouncilSeatId;
  label: string;
  character: string;
  binding: SeatProviderBinding;
  capabilities: readonly SeatCapability[];
  requiredEnvNames: readonly string[];
  evidence: readonly EvidenceRef[];
  authority: SeatAuthority;
  notes: string;
}

export interface SeatStatus {
  seat: CouncilSeat;
  state: SeatBindingState;
  blockers: readonly string[];
}

export type TurnOutcome = "spoken" | "refused" | "failed";

export interface CouncilTurn {
  id: string;
  sessionId: string;
  round: number;
  order: number;
  role: "steward" | "seat";
  seatId: CouncilSeatId | null;
  parentTurnId: string | null;
  /** Optional durable human seed identity that originated this steward turn. */
  sourceSeedId?: string;
  at: string;
  text: string;
  outcome: TurnOutcome;
  bindingAtTime: SeatBindingState;
  providerAtTime: Field<string>;
  modelAtTime: Field<string>;
  evidence: readonly string[];
  latencyMs?: number;
}

export interface CouncilSession {
  id: string;
  contract: typeof COUNCIL_CONTRACT;
  topic: string;
  createdAt: string;
  seatIds: readonly CouncilSeatId[];
  turns: readonly CouncilTurn[];
}

export interface FanOutBlock {
  label: string;
  text: string;
}

export interface FanOutContext {
  seatId: CouncilSeatId;
  round: number;
  blocks: readonly FanOutBlock[];
  totalChars: number;
  truncated: boolean;
  limitChars: number;
}
