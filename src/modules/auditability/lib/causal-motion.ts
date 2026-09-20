// Causal motion geometry — pure derivation over existing audit history.
//
// This module does not create a second event stream and does not treat temporal
// adjacency as causality. It projects remembered recurrence into progressively
// richer geometry:
//
// loop -> chain -> swirl -> swell -> twell
//
// A loop is only a repeated signature. Remembering each traversal unrolls that
// recurrence into a chain. A swirl is the same chain with turn depth retained.
// A swell requires an explicit numeric metric. A twell requires explicit,
// evidenced junctions between independent strands.

import {
  unobserved,
  type AuditEventEntry,
  type AuditableBody,
  type AuditableLevel,
  type Observed,
} from "../types";

export type CausalForm = "loop" | "chain" | "swirl" | "swell" | "twell";

export type CausalStanding =
  | "sequence_only"
  | "candidate"
  | "supported"
  | "observed";

export interface MotionVisit {
  eventId: string;
  eventName: string;
  occurredAt: string;
  signature: string;
  index: number;
  /**
   * Zero-based recurrence depth for this signature.
   * A later turn is a later remembered visit, never proof of causal influence.
   */
  turn: number;
  previousOccurrenceEventId: string | null;
}

export interface RecurrenceLoop {
  form: "loop";
  signature: string;
  eventIds: readonly string[];
  /** Number of returns after the first visit. */
  returns: number;
  standing: "sequence_only";
}

export interface CausalChainProjection {
  form: "chain";
  level: AuditableLevel;
  visits: readonly MotionVisit[];
  standing: "sequence_only";
}

export interface CausalSwirlProjection {
  form: "swirl";
  level: AuditableLevel;
  loops: readonly RecurrenceLoop[];
  visits: readonly MotionVisit[];
  maxTurn: number;
  standing: "sequence_only";
}

export type SwellDirection =
  | "expanding"
  | "contracting"
  | "flat"
  | "mixed"
  | "insufficient";

export interface SwellMetric {
  name: string;
  valueFor(event: AuditEventEntry): number | null;
}

export interface SwellSample {
  eventId: string;
  occurredAt: string;
  value: number;
}

export interface CausalSwellProjection {
  form: "swell";
  level: AuditableLevel;
  metric: string;
  samples: readonly SwellSample[];
  direction: SwellDirection;
  /**
   * Measuring change does not establish why it changed. The standing remains
   * sequence_only until separate evidence supports a causal relation.
   */
  standing: "sequence_only";
}

export interface CausalMotionProjection {
  level: AuditableLevel;
  chain: CausalChainProjection;
  loops: readonly RecurrenceLoop[];
  swirl: CausalSwirlProjection | null;
  swell: CausalSwellProjection | null;
}

export interface CausalMotionOptions {
  /**
   * Recurrence identity. Defaults to event name. Supply a narrower signature
   * when two same-named events are not meaningfully the same state transition.
   */
  signatureFor?: (event: AuditEventEntry) => string;
  /**
   * Optional explicit metric for swell. No metric means no swell is invented.
   */
  swellMetric?: SwellMetric;
}

function orderedEvents(events: readonly AuditEventEntry[]): AuditEventEntry[] {
  return [...events].sort((a, b) => {
    const dt = Date.parse(a.occurredAt) - Date.parse(b.occurredAt);
    return dt !== 0 ? dt : a.id.localeCompare(b.id);
  });
}

function directionOf(samples: readonly SwellSample[]): SwellDirection {
  if (samples.length < 2) return "insufficient";

  let rose = false;
  let fell = false;
  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1]!.value;
    const next = samples[i]!.value;
    if (next > prev) rose = true;
    if (next < prev) fell = true;
  }

  if (rose && fell) return "mixed";
  if (rose) return "expanding";
  if (fell) return "contracting";
  return "flat";
}

/**
 * Derive recurrence geometry from one auditable body at any Atlas level.
 *
 * The result is a projection over the existing event timeline. It owns no
 * storage and emits no event. If the timeline is unavailable, the projection
 * is explicitly unobserved rather than fabricated.
 */
export function deriveCausalMotion(
  body: AuditableBody,
  options: CausalMotionOptions = {},
): Observed<CausalMotionProjection> {
  if (!body.eventTimeline.observed) {
    return unobserved(
      "Causal motion cannot be projected without an observable event timeline.",
      body.eventTimeline.absence,
    );
  }

  const signatureFor = options.signatureFor ?? ((event: AuditEventEntry) => event.name);
  const events = orderedEvents(body.eventTimeline.value);
  const seen = new Map<string, MotionVisit[]>();

  const visits: MotionVisit[] = events.map((event, index) => {
    const signature = signatureFor(event);
    const prior = seen.get(signature) ?? [];
    const visit: MotionVisit = {
      eventId: event.id,
      eventName: event.name,
      occurredAt: event.occurredAt,
      signature,
      index,
      turn: prior.length,
      previousOccurrenceEventId: prior.at(-1)?.eventId ?? null,
    };
    seen.set(signature, [...prior, visit]);
    return visit;
  });

  const loops: RecurrenceLoop[] = [...seen.entries()]
    .filter(([, repeated]) => repeated.length > 1)
    .map(([signature, repeated]) => ({
      form: "loop" as const,
      signature,
      eventIds: repeated.map((visit) => visit.eventId),
      returns: repeated.length - 1,
      standing: "sequence_only" as const,
    }))
    .sort((a, b) => a.signature.localeCompare(b.signature));

  const chain: CausalChainProjection = {
    form: "chain",
    level: body.identity.level,
    visits,
    standing: "sequence_only",
  };

  const swirl: CausalSwirlProjection | null =
    loops.length === 0
      ? null
      : {
          form: "swirl",
          level: body.identity.level,
          loops,
          visits,
          maxTurn: visits.reduce((max, visit) => Math.max(max, visit.turn), 0),
          standing: "sequence_only",
        };

  const samples =
    options.swellMetric === undefined
      ? []
      : events.flatMap((event) => {
          const value = options.swellMetric!.valueFor(event);
          return value === null || !Number.isFinite(value)
            ? []
            : [{ eventId: event.id, occurredAt: event.occurredAt, value }];
        });

  const swell: CausalSwellProjection | null = options.swellMetric
    ? {
        form: "swell",
        level: body.identity.level,
        metric: options.swellMetric.name,
        samples,
        direction: directionOf(samples),
        standing: "sequence_only",
      }
    : null;

  return {
    observed: true,
    state: "inferred",
    reason:
      "Geometry is derived from the remembered event sequence; recurrence and metric change do not by themselves establish causal influence.",
    value: {
      level: body.identity.level,
      chain,
      loops,
      swirl,
      swell,
    },
  };
}

export interface TwellStrand {
  id: string;
  motion: CausalMotionProjection;
}

export interface TwellJunction {
  id: string;
  leftStrandId: string;
  leftEventId: string;
  rightStrandId: string;
  rightEventId: string;
  relation: string;
  evidenceRef: string;
  standing: Exclude<CausalStanding, "sequence_only">;
}

export interface CausalTwellProjection {
  form: "twell";
  strandIds: readonly string[];
  junctions: readonly TwellJunction[];
  standing: Exclude<CausalStanding, "sequence_only">;
}

const STANDING_RANK: Record<Exclude<CausalStanding, "sequence_only">, number> = {
  candidate: 0,
  supported: 1,
  observed: 2,
};

function weakestJunctionStanding(
  junctions: readonly TwellJunction[],
): Exclude<CausalStanding, "sequence_only"> {
  return junctions.reduce<Exclude<CausalStanding, "sequence_only">>(
    (weakest, junction) =>
      STANDING_RANK[junction.standing] < STANDING_RANK[weakest]
        ? junction.standing
        : weakest,
    "observed",
  );
}

/**
 * Braid independent motion strands into a twell.
 *
 * Nothing is braided merely because two strands occur near one another in
 * time. Every junction must be explicit, evidenced and reference real events
 * on both strands. Invalid or absent junctions yield null rather than an
 * invented relationship.
 */
export function braidTwell(
  strands: readonly TwellStrand[],
  junctions: readonly TwellJunction[],
): CausalTwellProjection | null {
  if (strands.length < 2 || junctions.length === 0) return null;

  const byId = new Map(strands.map((strand) => [strand.id, strand]));
  const valid = junctions.every((junction) => {
    const left = byId.get(junction.leftStrandId);
    const right = byId.get(junction.rightStrandId);
    if (!left || !right || left.id === right.id) return false;

    const leftEvents = new Set(left.motion.chain.visits.map((visit) => visit.eventId));
    const rightEvents = new Set(right.motion.chain.visits.map((visit) => visit.eventId));
    return (
      leftEvents.has(junction.leftEventId) &&
      rightEvents.has(junction.rightEventId) &&
      junction.relation.trim().length > 0 &&
      junction.evidenceRef.trim().length > 0
    );
  });

  if (!valid) return null;

  return {
    form: "twell",
    strandIds: strands.map((strand) => strand.id),
    junctions: [...junctions],
    standing: weakestJunctionStanding(junctions),
  };
}
