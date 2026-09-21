import { describe, expect, it } from "vitest";
import {
  acceptedTransfers,
  proposedTargets,
  transferCandidatesForPattern,
  validatePatternTransfers,
  type PatternTransferAssessment,
} from "../pattern-transfer";
import { LIBRARY_PATTERNS } from "../library";

const patternId = LIBRARY_PATTERNS[0]!.id;

const base = (
  overrides: Partial<PatternTransferAssessment> = {},
): PatternTransferAssessment => ({
  id: "transfer.example",
  patternId,
  sourceSoftwareId: "software.source",
  sourceRepositoryRef: "repo/source",
  targetScope: "upstream",
  targetSoftwareIds: ["software.platform"],
  rationale: "A proven local invariant appears reusable at the platform layer.",
  evidenceRefs: ["evidence:source-run"],
  verificationRefs: [],
  provenance: [{ source: "repo/source#commit", confidence: "observed" }],
  standing: "candidate",
  ...overrides,
});

describe("corporate pattern transfer", () => {
  it("keeps a candidate as a proposal rather than automatic promotion", () => {
    const t = base();
    expect(validatePatternTransfers([t], LIBRARY_PATTERNS)).toEqual([]);
    expect(acceptedTransfers([t])).toEqual([]);
  });

  it("requires review and verification before accepted transfer", () => {
    const t = base({ standing: "accepted" });
    const violations = validatePatternTransfers([t], LIBRARY_PATTERNS);
    expect(violations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rule: "verification" }),
        expect.objectContaining({ rule: "authority" }),
      ]),
    );
  });

  it("accepts a verified and steward-reviewed transfer", () => {
    const t = base({
      standing: "accepted",
      verificationRefs: ["ci://source/green", "ci://target/green"],
      reviewedByRole: "software-steward",
      reviewedAt: "2026-09-21T00:00:00Z",
    });
    expect(validatePatternTransfers([t], LIBRARY_PATTERNS)).toEqual([]);
    expect(acceptedTransfers([t]).map((x) => x.id)).toEqual([t.id]);
  });

  it("keeps local lessons local when no external target is justified", () => {
    const t = base({
      targetScope: "local",
      targetSoftwareIds: [],
    });
    expect(validatePatternTransfers([t], LIBRARY_PATTERNS)).toEqual([]);
    expect(proposedTargets(t)).toEqual([]);
  });

  it("requires explicit targets for upstream, lateral, or organization transfer", () => {
    const t = base({ targetScope: "organization", targetSoftwareIds: [] });
    expect(validatePatternTransfers([t], LIBRARY_PATTERNS)).toContainEqual(
      expect.objectContaining({ rule: "scope" }),
    );
  });

  it("preserves explicit supersession rather than deleting earlier transfer history", () => {
    const old = base({
      id: "transfer.old",
      standing: "superseded",
      supersedes: "transfer.initial",
    });
    const initial = base({ id: "transfer.initial" });
    expect(validatePatternTransfers([initial, old], LIBRARY_PATTERNS)).toEqual([]);
  });

  it("resolves all transfer candidates for one pattern", () => {
    const transfers = [
      base({ id: "transfer.one" }),
      base({ id: "transfer.two", targetScope: "lateral", targetSoftwareIds: ["software.peer"] }),
    ];
    expect(transferCandidatesForPattern(patternId, transfers)).toHaveLength(2);
  });
});
