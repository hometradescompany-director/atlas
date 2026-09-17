// Council/v0 — public barrel.
// Server-only modules (*.server.ts) are deliberately NOT re-exported here.

export * from "./types";
export {
  COUNCIL_SEATS,
  COUNCIL_INVARIANTS,
  getSeat,
  resolveSeatStatus,
  resolveCouncil,
  seatMaySpeak,
  councilViolations,
  type CouncilViolation,
} from "./seats";
export {
  MODEL_COMMONS_NAME,
  MODEL_COMMONS_METAPHOR,
  MODEL_COMMONS_VERSION,
  MODEL_RESIDENCES,
  MODEL_COMMONS_INVARIANTS,
  modelCommonsSnapshot,
  modelCommonsViolations,
  type ResidenceClass,
  type ModelResidence,
  type ModelCommonsEntry,
  type ModelCommonsViolation,
} from "./model-commons";
export {
  FANOUT_LIMIT_CHARS,
  appendTurn,
  buildFanOut,
  createSession,
  orderedTurns,
  renderFanOut,
  roundOutcome,
  seatTurn,
  stewardTurn,
  turnsBySeat,
  turnsForRound,
  type RoundOutcome,
  type SeatTurnInput,
} from "./transcript";
export {
  getCouncilSeatStatus,
  runCouncilRound,
  type CouncilRoundInput,
  type CouncilRoundResult,
} from "./lib/council.functions";
