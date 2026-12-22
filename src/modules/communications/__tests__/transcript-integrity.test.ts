import { describe, expect, it } from "vitest";
import {
  findLexiconCandidates,
  projectTranscript,
  type SpeechLexiconEntry,
  type TranscriptCorrection,
  type TranscriptSource,
} from "../lib/transcript-integrity";

const source: TranscriptSource = {
  transcriptId: "tx-1",
  provider: "example-stt",
  rawText: "anger adds speech to text for instance",
  producedAt: "2026-09-21T20:00:00+10:00",
};

function correction(
  overrides: Partial<TranscriptCorrection> = {},
): TranscriptCorrection {
  return {
    correctionId: "c-1",
    transcriptId: "tx-1",
    observedText: "anger",
    intendedText: "anger",
    reason: "speaker_correction",
    standing: "accepted",
    assertedBy: "speaker",
    assertedAt: "2026-09-21T20:01:00+10:00",
    ...overrides,
  };
}

describe("transcript integrity", () => {
  it("preserves provider output while projecting an accepted speaker correction", () => {
    const mangled: TranscriptSource = {
      ...source,
      rawText: "Angus adds speech to text for instance",
    };

    const result = projectTranscript(mangled, [
      correction({ observedText: "Angus", intendedText: "anger" }),
    ]);

    expect(result.rawText).toBe("Angus adds speech to text for instance");
    expect(result.governingText).toBe("anger adds speech to text for instance");
    expect(result.appliedCorrectionIds).toEqual(["c-1"]);
  });

  it("never applies a candidate correction as truth", () => {
    const mangled: TranscriptSource = { ...source, rawText: "Angus arrived" };
    const result = projectTranscript(mangled, [
      correction({
        observedText: "Angus",
        intendedText: "anger",
        standing: "candidate",
        reason: "contextual_candidate",
      }),
    ]);

    expect(result.governingText).toBe("Angus arrived");
    expect(result.candidateCorrectionIds).toEqual(["c-1"]);
  });

  it("fails closed when a correction target is ambiguous", () => {
    const repeated: TranscriptSource = {
      ...source,
      rawText: "Atlas then Atlas",
    };
    const result = projectTranscript(repeated, [
      correction({ observedText: "Atlas", intendedText: "Alice" }),
    ]);

    expect(result.governingText).toBe(repeated.rawText);
    expect(result.findings[0]?.code).toBe("AMBIGUOUS_OCCURRENCE");
  });

  it("can target an explicit occurrence without changing the original", () => {
    const repeated: TranscriptSource = {
      ...source,
      rawText: "Atlas then Atlas",
    };
    const result = projectTranscript(repeated, [
      correction({
        observedText: "Atlas",
        intendedText: "Alice",
        occurrence: 1,
      }),
    ]);

    expect(result.rawText).toBe("Atlas then Atlas");
    expect(result.governingText).toBe("Atlas then Alice");
  });

  it("rejects corrections from another transcript", () => {
    const result = projectTranscript(source, [
      correction({ transcriptId: "tx-other", observedText: "anger", intendedText: "Angus" }),
    ]);

    expect(result.governingText).toBe(source.rawText);
    expect(result.findings[0]?.code).toBe("TRANSCRIPT_ID_MISMATCH");
  });

  it("surfaces confirmed scoped lexicon matches as candidates only", () => {
    const lexicon: SpeechLexiconEntry[] = [
      {
        entryId: "lex-1",
        heard: "hollow narrow",
        intended: "Holonara",
        scope: "project",
        scopeId: "atlas",
        confirmedBySpeaker: true,
      },
      {
        entryId: "lex-2",
        heard: "Alice",
        intended: "Atlas",
        scope: "project",
        scopeId: "other-project",
        confirmedBySpeaker: true,
      },
    ];

    const matches = findLexiconCandidates(
      "hollow narrow is the term",
      lexicon,
      new Set(["atlas"]),
    );

    expect(matches).toEqual([
      {
        entryId: "lex-1",
        heard: "hollow narrow",
        intended: "Holonara",
        occurrences: [0],
      },
    ]);
  });
});
