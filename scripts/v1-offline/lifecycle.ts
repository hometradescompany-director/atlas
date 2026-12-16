// A single, closed scenario. No production event ingestion or credential handling.
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import {
  ATLAS_AUTHORITY_CONTRACT,
  SWARM_RESIDENCE_ENTER_ACTION,
  parseAtlasAuthorityRequest,
  type AtlasAuthorityDecision,
} from "../../src/contracts/atlas-authority/v1/index.ts";

export const scenario = Object.freeze({
  subject: "synthetic:v1:001",
  environment: "synthetic:a1-a1",
  roles: Object.freeze(["Alice", "A1"]),
  receiver: "fixture:swarm",
  correlationId: "fixture:245:001",
  residenceId: "fixture:residence:001",
  mode: "offline-synthetic",
} as const);

const request = Object.freeze(
  parseAtlasAuthorityRequest({
    contract: ATLAS_AUTHORITY_CONTRACT,
    action: SWARM_RESIDENCE_ENTER_ACTION,
    subject_ref: scenario.subject,
  }),
);

function instant(step: number) {
  return new Date(Date.UTC(2026, 0, 1, 0, 0, step)).toISOString();
}

// This constant represents a simulated answer after the caller gate. Matching
// it cannot confer any permission outside this fixture.
const allowed: Readonly<AtlasAuthorityDecision> = Object.freeze({
  ...request,
  allowed: true,
  decided_at: instant(1),
  authority_ref: "fixture:decision:001",
  reason: "synthetic-only",
  atlas_entity_id: null,
});

export interface Conditions {
  readonly actor: string;
  readonly decision: Readonly<AtlasAuthorityDecision> | null;
  readonly receiver: string | null;
}

export const baseline: Conditions = Object.freeze({
  actor: scenario.subject,
  decision: allowed,
  receiver: scenario.receiver,
});

const steps = [
  "identity.declared",
  "authority.evaluated",
  "swarm.residence.requested",
  "swarm.residence.admitted",
  "swarm.residence.rested",
  "swarm.residence.ready",
  "swarm.residence.departed",
  "evidence.recorded",
] as const;

type Kind = (typeof steps)[number];
type Refusal =
  | "unauthorized-actor"
  | "missing-authority"
  | "denied"
  | "invalid-decision"
  | "missing-receiver"
  | "wrong-receiver"
  | "invalid-event"
  | "out-of-order"
  | "conflicting-evidence"
  | "incomplete";

function refuse(reason: Refusal) {
  return Object.freeze({ ok: false, reason } as const);
}

function gate(input: Conditions) {
  if (input.actor !== request.subject_ref) return refuse("unauthorized-actor");
  if (!input.decision) return refuse("missing-authority");
  if (input.decision.allowed !== true) return refuse("denied");
  if (!isDeepStrictEqual(input.decision, allowed))
    return refuse("invalid-decision");
  if (!input.receiver) return refuse("missing-receiver");
  if (input.receiver !== scenario.receiver) return refuse("wrong-receiver");
  return null;
}

function event(type: Kind, index: number) {
  const residence = type.startsWith("swarm.");
  const actorRef =
    index === 1
      ? "fixture:atlas"
      : index === 7
        ? "fixture:observer"
        : index >= 3
          ? scenario.receiver
          : scenario.subject;
  const idAt = (n: number) => scenario.correlationId + ":" + n;
  const id = idAt(index);
  return Object.freeze({
    id,
    type,
    actorRef,
    occurredAt: instant(index),
    observedAt: instant(index),
    source: residence ? scenario.receiver : "fixture:atlas",
    correlationId: scenario.correlationId,
    causationId: index === 0 ? null : idAt(index - 1),
    agentIdentityRef: scenario.subject,
    habitatId: scenario.environment,
    evidenceReceiptIds: Object.freeze([id + ":receipt"]),
    ...(index === 1 ? { request, decision: allowed } : {}),
    ...(residence
      ? {
          residenceId: scenario.residenceId,
          // Swarm's chain begins at requested. Atlas causation spans both systems.
          previousEventId: index === 2 ? null : idAt(index - 1),
          ...(index >= 3 ? { authorityRef: allowed.authority_ref } : {}),
        }
      : {}),
  });
}

const expected = Object.freeze(steps.map(event));
type Entry = (typeof expected)[number];

// Validate against the fixed scenario, never against a digest supplied by
// the caller. Only canonical frozen rows may reach the read-only projection.
export function replay(input: Conditions, history: readonly unknown[]) {
  const failure = gate(input);
  if (failure) return failure;
  const seen = new Map<string, Entry>();
  for (const row of history) {
    if (
      !row ||
      typeof row !== "object" ||
      !("id" in row) ||
      typeof row.id !== "string"
    )
      return refuse("invalid-event");
    const prior = seen.get(row.id);
    if (prior) {
      if (!isDeepStrictEqual(row, prior)) return refuse("conflicting-evidence");
      continue;
    }
    const next = expected[seen.size];
    if (!next || next.id !== row.id) return refuse("out-of-order");
    if (!isDeepStrictEqual(row, next)) return refuse("conflicting-evidence");
    seen.set(next.id, next);
  }
  if (seen.size !== expected.length) return refuse("incomplete");
  const events = Object.freeze([...seen.values()]);
  const digest = createHash("sha256")
    .update(JSON.stringify(events))
    .digest("hex");
  return Object.freeze({
    ok: true,
    scenario,
    events,
    receipt: Object.freeze({
      digest,
      authoritative: false,
      count: events.length,
      correlationId: scenario.correlationId,
      lastEventId: events.at(-1)!.id,
    }),
  } as const);
}

export function run(input: Conditions) {
  return replay(input, expected);
}
