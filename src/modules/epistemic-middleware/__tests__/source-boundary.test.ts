import { describe, expect, it } from "vitest";
import { assessEvidenceSourceBoundary } from "..";

describe("C18 evidence source boundary", () => {
  it("lets a provider govern only its own bounded state", () => {
    const a = assessEvidenceSourceBoundary({
      sourceRef: "provider:github",
      claimKind: "source_self_state",
    });

    expect(a.sourceMayGovernOwnState).toBe(true);
    expect(a.authorityTransfers).toBe(false);
    expect(a.independentCorroborationRequired).toBe(false);
    expect(a.sourcePrestigeWeight).toBe(0);
  });

  it("requires independent corroboration for claims about external reality", () => {
    const a = assessEvidenceSourceBoundary({
      sourceRef: "provider:example",
      claimKind: "external_reality",
    });

    expect(a.sourceMayGovernOwnState).toBe(false);
    expect(a.independentCorroborationRequired).toBe(true);
    expect(a.independentCorroborationSufficient).toBe(false);
    expect(a.sourcePrestigeWeight).toBe(0);
  });

  it("counts only distinct independent corroborating sources", () => {
    const a = assessEvidenceSourceBoundary({
      sourceRef: "provider:primary",
      claimKind: "external_reality",
      independentSourceRefs: [
        "provider:primary",
        "source:one",
        "source:one",
        " source:two ",
      ],
    });

    expect(a.independentCorroborationCount).toBe(2);
    expect(a.independentCorroborationSufficient).toBe(true);
  });

  it("treats content addressing and independent capture as separate preservation requirements", () => {
    expect(
      assessEvidenceSourceBoundary({
        sourceRef: "provider:one",
        claimKind: "derived_projection",
        contentHashPresent: true,
        capturePreserved: false,
      }).preservationReady,
    ).toBe(false);

    expect(
      assessEvidenceSourceBoundary({
        sourceRef: "provider:one",
        claimKind: "derived_projection",
        contentHashPresent: true,
        capturePreserved: true,
      }).preservationReady,
    ).toBe(true);
  });

  it("preserves contradictions and typed absences as explicit evidence state", () => {
    const a = assessEvidenceSourceBoundary({
      sourceRef: "provider:one",
      claimKind: "external_reality",
      independentSourceRefs: ["source:two"],
      contradictionRefs: ["contradiction:a", "contradiction:b"],
      typedAbsenceRefs: ["absence:deleted", "absence:unknown"],
    });

    expect(a.contradictionCount).toBe(2);
    expect(a.typedAbsenceCount).toBe(2);
  });
});
