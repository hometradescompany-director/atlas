// Voice-to-text integrity layer.
//
// Speech/audio is source evidence. Provider STT is a fallible derivative.
// Corrections are append-only interpretation events over that derivative.
// The raw provider transcript is never mutated.

export type TranscriptCorrectionReason =
  | "speaker_correction"
  | "provider_revision"
  | "confirmed_lexicon"
  | "contextual_candidate";

export type TranscriptCorrectionStanding = "accepted" | "candidate";

export interface TranscriptSource {
  readonly transcriptId: string;
  readonly provider: string;
  readonly rawText: string;
  readonly producedAt: string;
  readonly audioArtifactId?: string | null;
  readonly providerConfidence?: number | null;
}

export interface TranscriptCorrection {
  readonly correctionId: string;
  readonly transcriptId: string;
  /** Exact fragment currently expected in the projection. */
  readonly observedText: string;
  readonly intendedText: string;
  /** Zero-based occurrence when observedText appears more than once. */
  readonly occurrence?: number;
  readonly reason: TranscriptCorrectionReason;
  readonly standing: TranscriptCorrectionStanding;
  readonly assertedBy: string;
  readonly assertedAt: string;
}

export const TRANSCRIPT_FINDING_CODES = [
  "TRANSCRIPT_ID_MISMATCH",
  "EMPTY_OBSERVED_TEXT",
  "AMBIGUOUS_OCCURRENCE",
  "OCCURRENCE_NOT_FOUND",
  "NO_CHANGE",
] as const;

export type TranscriptFindingCode = (typeof TRANSCRIPT_FINDING_CODES)[number];

export interface TranscriptFinding {
  readonly correctionId: string;
  readonly code: TranscriptFindingCode;
  readonly message: string;
}

export interface TranscriptProjection {
  /** Immutable provider output. */
  readonly rawText: string;
  /** Current accepted interpretation after correction events are projected. */
  readonly governingText: string;
  readonly appliedCorrectionIds: readonly string[];
  readonly candidateCorrectionIds: readonly string[];
  readonly findings: readonly TranscriptFinding[];
}

export interface SpeechLexiconEntry {
  readonly entryId: string;
  /** Provider-observed form, never treated as source truth. */
  readonly heard: string;
  /** Speaker-confirmed intended form. */
  readonly intended: string;
  /** Limits reuse so a local correction does not become a global rewrite rule. */
  readonly scope: "speaker" | "project" | "global";
  readonly scopeId?: string;
  readonly confirmedBySpeaker: boolean;
}

export interface LexiconCandidate {
  readonly entryId: string;
  readonly heard: string;
  readonly intended: string;
  readonly occurrences: readonly number[];
}

function occurrenceOffsets(text: string, needle: string): number[] {
  if (!needle) return [];
  const offsets: number[] = [];
  let from = 0;
  while (from <= text.length - needle.length) {
    const at = text.indexOf(needle, from);
    if (at === -1) break;
    offsets.push(at);
    from = at + Math.max(needle.length, 1);
  }
  return offsets;
}

/**
 * Builds the current transcript view without ever overwriting provider output.
 * Candidate corrections are surfaced but never applied.
 *
 * Accepted corrections fail closed when the source fragment is ambiguous.
 */
export function projectTranscript(
  source: TranscriptSource,
  corrections: readonly TranscriptCorrection[],
): TranscriptProjection {
  let governingText = source.rawText;
  const appliedCorrectionIds: string[] = [];
  const candidateCorrectionIds: string[] = [];
  const findings: TranscriptFinding[] = [];

  for (const correction of corrections) {
    if (correction.transcriptId !== source.transcriptId) {
      findings.push({
        correctionId: correction.correctionId,
        code: "TRANSCRIPT_ID_MISMATCH",
        message: "Correction belongs to another transcript.",
      });
      continue;
    }

    if (correction.standing === "candidate") {
      candidateCorrectionIds.push(correction.correctionId);
      continue;
    }

    if (!correction.observedText) {
      findings.push({
        correctionId: correction.correctionId,
        code: "EMPTY_OBSERVED_TEXT",
        message: "Accepted correction must name the exact observed fragment.",
      });
      continue;
    }

    if (correction.observedText === correction.intendedText) {
      findings.push({
        correctionId: correction.correctionId,
        code: "NO_CHANGE",
        message: "Correction would not change the transcript.",
      });
      continue;
    }

    const offsets = occurrenceOffsets(governingText, correction.observedText);
    const selectedOccurrence = correction.occurrence;

    if (selectedOccurrence == null && offsets.length > 1) {
      findings.push({
        correctionId: correction.correctionId,
        code: "AMBIGUOUS_OCCURRENCE",
        message: "Observed fragment occurs more than once; correction was not guessed.",
      });
      continue;
    }

    const occurrence = selectedOccurrence ?? 0;
    const start = offsets[occurrence];
    if (start == null) {
      findings.push({
        correctionId: correction.correctionId,
        code: "OCCURRENCE_NOT_FOUND",
        message: "Observed fragment was not present at the requested occurrence.",
      });
      continue;
    }

    governingText =
      governingText.slice(0, start) +
      correction.intendedText +
      governingText.slice(start + correction.observedText.length);
    appliedCorrectionIds.push(correction.correctionId);
  }

  return {
    rawText: source.rawText,
    governingText,
    appliedCorrectionIds,
    candidateCorrectionIds,
    findings,
  };
}

/**
 * Finds reusable speaker-confirmed vocabulary matches.
 * It deliberately returns candidates only. Promotion to an accepted correction
 * is a separate attributable event.
 */
export function findLexiconCandidates(
  text: string,
  lexicon: readonly SpeechLexiconEntry[],
  activeScopes: ReadonlySet<string> = new Set(),
): readonly LexiconCandidate[] {
  const candidates: LexiconCandidate[] = [];

  for (const entry of lexicon) {
    if (!entry.confirmedBySpeaker) continue;
    if (entry.scope !== "global" && (!entry.scopeId || !activeScopes.has(entry.scopeId))) {
      continue;
    }

    const occurrences = occurrenceOffsets(text, entry.heard);
    if (!occurrences.length) continue;

    candidates.push({
      entryId: entry.entryId,
      heard: entry.heard,
      intended: entry.intended,
      occurrences,
    });
  }

  return candidates;
}
