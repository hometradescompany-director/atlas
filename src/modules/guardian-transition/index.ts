// Guardian transition contract (G-ST-001) — public surface.
// Pure evaluation only. No storage, no I/O, no runtime authority.
// See docs/guardian/DOCTRINE-G-ST-001.md.

export * from "./types";
export {
  approvalRefusals,
  classifyReplay,
  domainForKind,
  evaluateGuardianTransition,
  replayFingerprint,
  type GuardianReplayRecord,
} from "./evaluate";
