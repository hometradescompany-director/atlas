// C18 source-boundary evaluator.
// Pure policy over caller-supplied evidence metadata. No storage, no events.
//
// A provider may be authoritative about its own bounded system state without
// becoming an oracle for external reality. Authority never transfers merely
// because a source is prestigious, connected, or operationally important.

export type EvidenceSourceClaimKind =
  | "source_self_state"
  | "external_reality"
  | "derived_projection";

export interface EvidenceSourceBoundaryInput {
  /** Opaque or human-readable source identity. Identity itself carries no weight. */
  readonly sourceRef: string;
  /** What kind of claim this source is being asked to support. */
  readonly claimKind: EvidenceSourceClaimKind;
  /** Distinct sources that corroborate the same bounded claim. */
  readonly independentSourceRefs?: readonly string[];
  /** Whether the captured material has a content-addressed digest. */
  readonly contentHashPresent?: boolean;
  /** Whether the observation was preserved independently of the live provider view. */
  readonly capturePreserved?: boolean;
  /** Contradictions linked to this claim. Presence is preserved, never averaged away. */
  readonly contradictionRefs?: readonly string[];
  /** Typed absences linked to this claim. */
  readonly typedAbsenceRefs?: readonly string[];
}

export interface EvidenceSourceBoundaryAssessment {
  readonly sourceRef: string;
  readonly claimKind: EvidenceSourceClaimKind;
  /** True only for the source's own bounded state. Never implies external truth. */
  readonly sourceMayGovernOwnState: boolean;
  /** Authority is never inherited by another claim, actor, or action. */
  readonly authorityTransfers: false;
  /** External and derived claims require at least one independent corroborating source. */
  readonly independentCorroborationRequired: boolean;
  readonly independentCorroborationCount: number;
  readonly independentCorroborationSufficient: boolean;
  /** Provider prestige, popularity, market power, or institutional status contributes nothing. */
  readonly sourcePrestigeWeight: 0;
  /** Strong preservation requires both a digest and a capture independent of the live view. */
  readonly preservationReady: boolean;
  readonly contradictionCount: number;
  readonly typedAbsenceCount: number;
  readonly reason: string;
}

function uniqueRefs(refs: readonly string[] | undefined, sourceRef: string): string[] {
  if (!refs) return [];
  return [...new Set(refs.map((ref) => ref.trim()).filter((ref) => ref && ref !== sourceRef))];
}

export function assessEvidenceSourceBoundary(
  input: EvidenceSourceBoundaryInput,
): EvidenceSourceBoundaryAssessment {
  const sourceRef = input.sourceRef.trim();
  if (!sourceRef) throw new Error("evidence source boundary requires a non-empty sourceRef");

  const independentRefs = uniqueRefs(input.independentSourceRefs, sourceRef);
  const contradictionRefs = uniqueRefs(input.contradictionRefs, "");
  const typedAbsenceRefs = uniqueRefs(input.typedAbsenceRefs, "");

  const sourceMayGovernOwnState = input.claimKind === "source_self_state";
  const independentCorroborationRequired = !sourceMayGovernOwnState;
  const independentCorroborationSufficient =
    !independentCorroborationRequired || independentRefs.length > 0;
  const preservationReady =
    input.contentHashPresent === true && input.capturePreserved === true;

  const reason = sourceMayGovernOwnState
    ? "The provider may govern its own bounded live state, but that authority does not transfer beyond that scope."
    : independentCorroborationSufficient
      ? "The claim extends beyond the provider's own state and has at least one independent corroborating source; source prestige contributes no evidentiary weight."
      : "The claim extends beyond the provider's own state and still requires independent corroboration; source prestige contributes no evidentiary weight.";

  return {
    sourceRef,
    claimKind: input.claimKind,
    sourceMayGovernOwnState,
    authorityTransfers: false,
    independentCorroborationRequired,
    independentCorroborationCount: independentRefs.length,
    independentCorroborationSufficient,
    sourcePrestigeWeight: 0,
    preservationReady,
    contradictionCount: contradictionRefs.length,
    typedAbsenceCount: typedAbsenceRefs.length,
    reason,
  };
}
