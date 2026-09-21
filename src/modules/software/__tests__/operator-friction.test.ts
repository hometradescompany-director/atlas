import { describe, expect, it } from "vitest";
import {
  summarizeOperatorFriction,
  type OperatorFrictionObservation,
} from "../operator-friction";

const provenance = { source: "test", confidence: "observed" } as const;

const friction = (
  id: string,
  kind: OperatorFrictionObservation["kind"],
  overrides: Partial<OperatorFrictionObservation> = {},
): OperatorFrictionObservation => ({
  id,
  operatorRef: "operator:opaque:1",
  kind,
  observedAt: "2026-09-21T04:30:00.000Z",
  eventRef: `event:${id}`,
  evidenceRefs: [`evidence:${id}`],
  resolution: "open",
  provenance,
  ...overrides,
});

describe("operator friction projection", () => {
  it("counts only unresolved friction", () => {
    const summary = summarizeOperatorFriction([
      friction("dead-1", "repeated-dead-end"),
      friction("dead-2", "repeated-dead-end", { resolution: "resolved" }),
      friction("handoff-1", "failed-handoff"),
    ]);

    expect(summary.repeatedDeadEnds).toBe(1);
    expect(summary.failedHandoffs).toBe(1);
    expect(summary.openObservationRefs).toEqual(["dead-1", "handoff-1"]);
  });

  it("is idempotent under exact event replay", () => {
    const observation = friction("dead-1", "repeated-dead-end");
    const summary = summarizeOperatorFriction([observation, observation]);

    expect(summary.repeatedDeadEnds).toBe(1);
    expect(summary.observationRefs).toEqual(["dead-1"]);
    expect(summary.conflictingDuplicateIds).toEqual([]);
  });

  it("surfaces conflicting duplicate identities rather than silently merging them", () => {
    const summary = summarizeOperatorFriction([
      friction("same", "failed-handoff"),
      friction("same", "unreachable-owner"),
    ]);

    expect(summary.conflictingDuplicateIds).toEqual(["same"]);
    expect(summary.failedHandoffs).toBe(1);
    expect(summary.unreachableOwners).toBe(0);
  });

  it("preserves evidence refs and the latest measured time to an executable option", () => {
    const summary = summarizeOperatorFriction([
      friction("time-1", "time-to-next-option", {
        observedAt: "2026-09-21T04:00:00.000Z",
        durationMs: 120_000,
      }),
      friction("time-2", "time-to-next-option", {
        observedAt: "2026-09-21T04:10:00.000Z",
        durationMs: 30_000,
      }),
    ]);

    expect(summary.latestTimeToNextOptionMs).toBe(30_000);
    expect(summary.evidenceRefs).toEqual(["evidence:time-1", "evidence:time-2"]);
  });

  it("refuses to collapse multiple operator identities into one summary", () => {
    expect(() =>
      summarizeOperatorFriction([
        friction("a", "failed-handoff"),
        friction("b", "failed-handoff", { operatorRef: "operator:opaque:2" }),
      ]),
    ).toThrow(/cannot mix operator refs/);
  });
});
