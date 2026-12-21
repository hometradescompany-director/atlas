import { describe, expect, it } from "vitest";
import { quantifyHolonarchy } from "../v1";

describe("Holonarchy v1", () => {
  it("treats a whole as contextual rather than globally unique", () => {
    const result = quantifyHolonarchy({
      id: "lotr-narrative",
      name: "The Lord of the Rings",
      perspective: "narrative-cultural",
      observations: [{
        id: "middle-earth",
        name: "Middle-earth",
        context: "fictional narrative world",
        scale: "world",
        substrate: "narrative",
        boundary: { inside: ["characters", "places"], outside: ["external reader"], unresolved: [] },
        spine: [{ stage: "context", ref: "narrative-context:lotr", provenanceRefs: ["source:lotr"] }],
        parentHolonRefs: ["lotr-narrative"],
        childHolonRefs: [],
        peerHolonRefs: [],
        crossScaleRefs: [],
        capabilityRefs: [],
        authorityRefs: [],
        evidenceRefs: ["source:lotr"],
      }],
      substrates: ["narrative"],
    });

    expect(result.id).toBe("lotr-narrative");
    expect(result.observations[0].parentHolonRefs).toContain("lotr-narrative");
    expect(result.crossScaleEdges).toBe(0);
  });
});
