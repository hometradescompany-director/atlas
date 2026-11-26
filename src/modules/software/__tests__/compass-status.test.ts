// Compass maturity mapping — derivation is one-way.
import { describe, expect, it } from "vitest";
import {
  COMPASS_STATUS_MEANING,
  COMPASS_STATUS_ORDER,
  compassClaimOverstates,
  compassStatusFor,
  edgeStateForCompassClaim,
} from "@/modules/software/compass-status";
import { FEDERATION_REGISTRY, getFederationDeclaration } from "@/modules/software/federation";

describe("compass status mapping", () => {
  it("gives every rung a written meaning, including the typed-absence rung", () => {
    for (const s of COMPASS_STATUS_ORDER) expect(COMPASS_STATUS_MEANING[s]).toBeTruthy();
    expect(COMPASS_STATUS_MEANING.UNKNOWN).toContain("Not assessed");
  });

  it("derives a status for every declaration without throwing", () => {
    for (const d of FEDERATION_REGISTRY) {
      expect(COMPASS_STATUS_ORDER).toContain(compassStatusFor(d));
    }
  });

  // `alice-compass-legacy` was asserted before the Compass-era declarations were
  // superseded by the repository-evidenced registry; the historical/tooling rule is
  // preserved here against the identities that still exist.
  it("never lets a historical or tooling identity present as live", () => {
    for (const id of ["mythic-companions", "atlas-harmony-hub", "hub-architect-helper"]) {
      expect(compassStatusFor(getFederationDeclaration(id)!)).not.toBe("LIVE");
    }
  });

  it("keeps published implementations at BUILT without runtime observation", () => {
    expect(compassStatusFor(getFederationDeclaration("alice-chess")!)).toBe("BUILT");
    expect(compassStatusFor(getFederationDeclaration("atlas")!)).toBe("BUILT");
  });

  it("caps an unevidenced embodiment at PLANNED or below", () => {
    // diamond-security-suite now carries repository evidence and is no longer the
    // unevidenced case; diamond-academia still is.
    expect(compassStatusFor(getFederationDeclaration("diamond-academia")!)).toBe("PLANNED");
  });

  it("never upgrades unknown or unavailable prototype edges to demonstrated", () => {
    const d = getFederationDeclaration("alice-chess")!;
    for (const state of ["unknown", "unavailable"] as const) {
      const edge = { ...d.standalone, state, evidence: [] };
      expect(compassStatusFor({ ...d, embodimentState: "prototype", standalone: edge, atlasMount: edge })).toBe("UNKNOWN");
    }
  });

  it("caps evidenced prototype and planned embodiments without inflating declared edges", () => {
    const d = getFederationDeclaration("alice-chess")!;
    const declared = { ...d.standalone, state: "declared" as const };
    expect(compassStatusFor({ ...d, embodimentState: "prototype" })).toBe("DEMONSTRATED");
    expect(compassStatusFor({ ...d, embodimentState: "declared_planned" })).toBe("PLANNED");
    expect(compassStatusFor({ ...d, embodimentState: "prototype", standalone: declared, atlasMount: declared })).toBe("PLANNED");
  });

  it("keeps unknown planned or research embodiments unknown", () => {
    const d = getFederationDeclaration("alice-chess")!;
    const edge = { ...d.standalone, state: "unknown" as const, evidence: [] };
    expect(compassStatusFor({ ...d, embodimentState: "declared_planned", standalone: edge, atlasMount: edge })).toBe("UNKNOWN");
    expect(compassStatusFor({ ...d, classification: "research_programme", standalone: edge, atlasMount: edge })).toBe("UNKNOWN");
  });

  it("does not accept unevidenced implementation, test or degraded declarations", () => {
    const d = getFederationDeclaration("alice-chess")!;
    for (const state of ["implemented", "tested", "degraded"] as const) {
      const edge = { ...d.standalone, state, evidence: [] };
      expect(compassStatusFor({ ...d, standalone: edge, atlasMount: edge })).toBe("UNKNOWN");
      expect(compassStatusFor({ ...d, standalone: edge, atlasMount: { ...edge, state: "declared" } })).toBe("PLANNED");
    }
  });

  it("never derives LIVE even from a runtime-labelled declaration", () => {
    const d = getFederationDeclaration("alice-chess")!;
    const edge = { ...d.standalone, state: "tested" as const, evidence: [{ kind: "runtime" as const, source: "example:unverified-runtime" }] };
    expect(compassStatusFor({ ...d, standalone: edge })).toBe("BUILT");
  });

  it("treats a hand-authored Compass claim as declared, never as evidence", () => {
    expect(edgeStateForCompassClaim("LIVE")).toBe("declared");
    expect(edgeStateForCompassClaim("BUILT")).toBe("declared");
    expect(edgeStateForCompassClaim("UNKNOWN")).toBe("unknown");
  });

  it("flags an outward claim that outruns the registry", () => {
    const academia = getFederationDeclaration("diamond-academia")!;
    expect(compassClaimOverstates("BUILT", academia)).toBe(true);
    expect(compassClaimOverstates("PLANNED", academia)).toBe(false);
    expect(compassClaimOverstates("VISION", academia)).toBe(false);
  });
});
