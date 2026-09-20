import { describe, expect, it } from "vitest";
import { composeAuditableBody } from "../contract";
import {
  braidTwell,
  deriveCausalMotion,
  type CausalMotionProjection,
} from "../lib/causal-motion";

function body(
  kind: string,
  events: Array<{ id: string; name: string; at: string; value?: number }>,
) {
  return composeAuditableBody({
    kind,
    id: kind,
    label: kind,
    observedAt: "2026-09-20T06:00:00.000Z",
    events: events.map((event) => ({
      id: event.id,
      name: event.name,
      pillar: "test",
      occurredAt: event.at,
      actorUserId: null,
    })),
  });
}

function valueOrThrow(result: ReturnType<typeof deriveCausalMotion>): CausalMotionProjection {
  if (!result.observed) throw new Error(result.reason);
  return result.value;
}

describe("causal motion geometry", () => {
  it("unrolls remembered recurrence into a chain with turn depth", () => {
    const projection = valueOrThrow(
      deriveCausalMotion(
        body("registry", [
          { id: "e1", name: "pulse", at: "2026-09-20T00:00:00.000Z" },
          { id: "e2", name: "handoff", at: "2026-09-20T00:01:00.000Z" },
          { id: "e3", name: "pulse", at: "2026-09-20T00:02:00.000Z" },
        ]),
      ),
    );

    expect(projection.chain.visits.map((visit) => visit.eventId)).toEqual(["e1", "e2", "e3"]);
    expect(projection.chain.visits[2]?.turn).toBe(1);
    expect(projection.chain.visits[2]?.previousOccurrenceEventId).toBe("e1");
    expect(projection.loops).toEqual([
      {
        form: "loop",
        signature: "pulse",
        eventIds: ["e1", "e3"],
        returns: 1,
        standing: "sequence_only",
      },
    ]);
    expect(projection.swirl?.maxTurn).toBe(1);
  });

  it("keeps sequence distinct from causality", () => {
    const result = deriveCausalMotion(
      body("entity", [
        { id: "a", name: "alpha", at: "2026-09-20T00:00:00.000Z" },
        { id: "b", name: "beta", at: "2026-09-20T00:01:00.000Z" },
      ]),
    );

    expect(result.observed && result.state).toBe("inferred");
    if (result.observed) {
      expect(result.value.chain.standing).toBe("sequence_only");
      expect(result.value.swirl).toBeNull();
      expect(result.value.swell).toBeNull();
    }
  });

  it("creates a swell only from an explicit metric", () => {
    const source = body("module", [
      { id: "a", name: "cycle", at: "2026-09-20T00:00:00.000Z" },
      { id: "b", name: "cycle", at: "2026-09-20T00:01:00.000Z" },
      { id: "c", name: "cycle", at: "2026-09-20T00:02:00.000Z" },
    ]);

    const values = new Map([
      ["a", 1],
      ["b", 2],
      ["c", 4],
    ]);
    const projection = valueOrThrow(
      deriveCausalMotion(source, {
        swellMetric: {
          name: "declared-gain",
          valueFor: (event) => values.get(event.id) ?? null,
        },
      }),
    );

    expect(projection.swell?.direction).toBe("expanding");
    expect(projection.swell?.samples.map((sample) => sample.value)).toEqual([1, 2, 4]);
    expect(projection.swell?.standing).toBe("sequence_only");
  });

  it("requires explicit evidenced junctions before forming a twell", () => {
    const left = valueOrThrow(
      deriveCausalMotion(
        body("registry", [
          { id: "l1", name: "pulse", at: "2026-09-20T00:00:00.000Z" },
          { id: "l2", name: "pulse", at: "2026-09-20T00:01:00.000Z" },
        ]),
      ),
    );
    const right = valueOrThrow(
      deriveCausalMotion(
        body("registry", [
          { id: "r1", name: "receive", at: "2026-09-20T00:01:30.000Z" },
          { id: "r2", name: "receive", at: "2026-09-20T00:02:00.000Z" },
        ]),
      ),
    );

    expect(
      braidTwell(
        [
          { id: "left", motion: left },
          { id: "right", motion: right },
        ],
        [],
      ),
    ).toBeNull();

    const twell = braidTwell(
      [
        { id: "left", motion: left },
        { id: "right", motion: right },
      ],
      [
        {
          id: "j1",
          leftStrandId: "left",
          leftEventId: "l2",
          rightStrandId: "right",
          rightEventId: "r1",
          relation: "delivered_to",
          evidenceRef: "receipt:handoff-1",
          standing: "observed",
        },
      ],
    );

    expect(twell?.form).toBe("twell");
    expect(twell?.standing).toBe("observed");
  });

  it("uses the same projection at every auditable level", () => {
    const kinds = [
      ["event", "event"],
      ["entity", "entity"],
      ["registry", "registry"],
      ["module", "module"],
      ["console", "console"],
      ["domain", "domain"],
      ["steward", "steward"],
      ["atlas", "atlas"],
    ] as const;

    for (const [kind, expectedLevel] of kinds) {
      const projection = valueOrThrow(
        deriveCausalMotion(
          body(kind, [
            { id: `${kind}-1`, name: "cycle", at: "2026-09-20T00:00:00.000Z" },
            { id: `${kind}-2`, name: "cycle", at: "2026-09-20T00:01:00.000Z" },
          ]),
        ),
      );
      expect(projection.level).toBe(expectedLevel);
      expect(projection.swirl?.maxTurn).toBe(1);
    }
  });

  it("returns typed absence when the event timeline is unavailable", () => {
    const result = deriveCausalMotion(
      composeAuditableBody({
        kind: "registry",
        id: "missing",
        label: "missing",
      }),
    );
    expect(result.observed).toBe(false);
    if (!result.observed) {
      expect(result.absence).toBe("not_locatable");
    }
  });
});
