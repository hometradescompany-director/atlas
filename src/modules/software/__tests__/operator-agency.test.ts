import { describe, expect, it } from "vitest";
import {
  computeAgencyDelta,
  deriveAgencyStanding,
  toOperatorAgencyEnvelope,
  type ExecutableOption,
  type OperatorAgencyObservation,
} from "../operator-agency";

const provenance = { source: "test", confidence: "observed" } as const;

const option = (id: string, reachable = true): ExecutableOption => ({
  id,
  label: id,
  reachable,
  reversible: true,
  estimatedCostClass: "low",
  provenance,
});

describe("operator agency", () => {
  it("measures reachable executable options", () => {
    expect(computeAgencyDelta([option("a")], [option("a"), option("b")]))
      .toEqual({ before: 1, after: 2, delta: 1 });
  });

  it("keeps unknown separate when evidence is insufficient", () => {
    expect(
      deriveAgencyStanding({
        reachableOptions: 0,
        repeatedDeadEnds: 99,
        irreversibleOnly: true,
        evidenceSufficient: false,
      })
    ).toBe("unknown");
  });

  it("requires preservation when no reachable options remain", () => {
    expect(
      deriveAgencyStanding({
        reachableOptions: 0,
        repeatedDeadEnds: 0,
        irreversibleOnly: false,
        evidenceSufficient: true,
      })
    ).toBe("preservation-required");
  });

  it("marks repeated dead ends as constrained without diagnosing the operator", () => {
    expect(
      deriveAgencyStanding({
        reachableOptions: 3,
        repeatedDeadEnds: 3,
        irreversibleOnly: false,
        evidenceSufficient: true,
      })
    ).toBe("constrained");
  });

  it("projects a bounded envelope for downstream systems", () => {
    const observation: OperatorAgencyObservation = {
      id: "obs:1",
      operatorRef: "operator:opaque:1",
      observedAt: "2026-09-21T03:37:00.000Z",
      standing: "constrained",
      optionRefs: ["option:a"],
      frictionRefs: ["friction:dead-end"],
      evidenceRefs: ["evidence:1"],
      provenance,
    };

    expect(toOperatorAgencyEnvelope(observation)).toEqual({
      operatorRef: "operator:opaque:1",
      standing: "constrained",
      executableOptionRefs: ["option:a"],
      evidenceRefs: ["evidence:1"],
      observedAt: "2026-09-21T03:37:00.000Z",
    });
  });
});
