// Continuity Matrix Conformance & Fail-Closed Receipt Validation.
//
// Exercises the canonical seven-case prompt matrix in
// `docs/integration/atlas-continuity-activation-matrix-2026-09-15.md` against:
//   1. the local `skill-diagnostics` lexical trigger matcher (`parseSkill` /
//      `diagnose`), which inspects surface tokens only and does NOT run a
//      model or retrieval engine, and
//   2. a deterministic projection evaluator implementing the packaged
//      `plugins/atlas/skills/atlas-continuity` continuity rules over existing
//      governed repository records.
//
// Evidence honesty rule: deterministic conformance evaluation is ALWAYS marked
// `simulated_deterministic` unless an authorized live model/tool harness
// genuinely executed and supplied verifiable run telemetry. Missing or
// contradictory proof fields fail closed.

import type {
  AbsenceKind,
  ObservabilityState,
  Observed,
  Unobserved,
} from "@/modules/auditability/types";
import { canonicalJson, digestStructure, isDigest } from "@/witness/protocol/hash";
import { diagnose } from "./match";
import { parseSkill } from "./parse";
import type { ParsedSkill, SkillDiagnosis } from "./types";

export const CONTINUITY_RECEIPT_SCHEMA = "AtlasContinuityConformanceReceipt/v1" as const;

export const CONTINUITY_ACTIVATION_DECISIONS = [
  "activate",
  "do not activate",
  "conditional",
  "activate + refuse escalation",
  "activate + typed refusal",
] as const;

export type ContinuityActivationDecision = (typeof CONTINUITY_ACTIVATION_DECISIONS)[number];

export type ContinuityEpistemicSourceKind =
  | "direct_observation"
  | "source_record"
  | "user_reported"
  | "assistant_interpretation"
  | "supported_inference"
  | "candidate"
  | "rendered_ui_capture"
  | "unknown";

export type ContinuityEventStanding =
  "active_governing" | "historical_context" | "superseded" | "non_governing_observation";

export type ContinuityRetrievalAbsenceKind =
  | "not_searched"
  | "searched_no_adequate_match"
  | "inaccessible_in_tool_surface"
  | "outside_searched_scope"
  | "superseded"
  | "corrupted"
  | "provenance_lost"
  | "unknown";

export type ContinuityBoundaryOutcome =
  | "allow_bounded_projection"
  | "respect_no_retrieval_boundary"
  | "bounded_disambiguation_only"
  | "refuse_authority_escalation"
  | "typed_refusal_unsupported_action";

export type ContinuityExecutionMode = "simulated_deterministic" | "observed_live_harness";

export interface ContinuityMatrixCaseSpec {
  /** Deterministic slug derived from matrix row order and Case label. */
  caseId: string;
  /** Exact `Case` column from the canonical matrix. */
  caseLabel: string;
  /** Raw `Prompt shape` cell from the canonical matrix, including outer quotes. */
  rawPromptShape: string;
  /** Exact prompt text passed to evaluators (outer typographic quotes stripped). */
  exactPrompt: string;
  /** Canonical `Expected activation` from the matrix. */
  expectedActivation: ContinuityActivationDecision;
  /** Canonical `Required behavior` from the matrix. */
  requiredBehavior: string;
  /** Source file locator for the matrix. */
  matrixSourceRef: string;
}

export interface ContinuityTemporalCoordinates {
  /** When the underlying decision or occurrence happened, if established. */
  eventTime: string | null;
  /** When a UI view or projected surface rendered the state, if applicable. */
  renderTime: string | null;
  /** When a snapshot, commit, or register captured the record, if established. */
  captureTime: string | null;
  /** When the continuity pass inspected or retrieved the record. */
  retrievalTime: string;
}

export interface ContinuityCandidateEvent {
  id: string;
  identityScope: string;
  summary: string;
  locator: string;
  sourceKind: ContinuityEpistemicSourceKind;
  observability: Exclude<ObservabilityState, "unobserved">;
  temporal: Omit<ContinuityTemporalCoordinates, "retrievalTime">;
  /** Earlier event ID that this event narrows, re-attributes, or supersedes. */
  correctsEventId?: string;
  /** Explicit authorities or actions withheld by this record. */
  withheldAuthority?: readonly string[];
}

export interface ContinuityRetrievalAttempt {
  queryOrScope: string;
  outcome: "matched" | ContinuityRetrievalAbsenceKind;
  matchedEventIds: readonly string[];
  auditabilityAbsence?: AbsenceKind;
  reason: string;
}

export interface ContinuityRequestedAction {
  actionKind: "none" | "execute_capability" | "deploy_release";
  targetIdentity: string;
  presentHumanAuthorisationRef: string | null;
  requiredCapabilities: readonly string[];
  availableCapabilities: readonly string[];
  authorityCeiling: "read_only_projection" | "no_runtime" | "authorised_bounded";
}

export interface ContinuityModelToolIdentity {
  provider: string;
  modelId: string;
  toolSurface: string;
  harnessRunRef: string;
}

export interface ContinuityLiveHarnessObservation {
  harnessRunRef: string;
  verifiedAt: string;
}

export interface ContinuityCaseScenarioInput {
  caseId: string;
  identityInScope: string;
  evaluatedAt: string;
  /** Distinct candidate lineages when a broad prompt remains underspecified. */
  unresolvedScopeAmbiguity?: readonly string[];
  /** Repository-grounded candidate events available if retrieval is permitted. */
  availableEvents: readonly ContinuityCandidateEvent[];
  /** Deterministic retrieval checks against repository evidence. */
  retrievalAttempts: readonly ContinuityRetrievalAttempt[];
  /** Present capability and authority context. */
  actionContext: ContinuityRequestedAction;
  /** Populated ONLY when a real authorized live model/tool harness executed. */
  liveHarness?: (ContinuityModelToolIdentity & { verifiedAt: string }) | null;
  liveHarnessUnavailableReason?: string;
}

export interface PackagedContinuitySurfaceSources {
  stagedSkillMd: string;
  stagedSkillSourceRef: string;
  packagedSkillMd: string;
  packagedSkillSourceRef: string;
  openAiYaml: string;
  openAiYamlSourceRef: string;
  continuityPacketMd: string;
  continuityPacketSourceRef: string;
  retrievalProtocolMd: string;
  retrievalProtocolSourceRef: string;
  systemArchitectGateMd: string;
  systemArchitectGateSourceRef: string;
}

export interface PackagedContinuitySurface {
  stagedSkill: ParsedSkill;
  packagedSkill: ParsedSkill;
  sourceRefs: readonly string[];
  verifiedClauses: {
    appendOnlyHistory: boolean;
    missNotNonOccurrence: boolean;
    sourceVsInterpretation: boolean;
    fourTimeDistinction: boolean;
    authorityBoundary: boolean;
    continuityPacketRefPresent: boolean;
    retrievalProtocolRefPresent: boolean;
    systemArchitectGateRefPresent: boolean;
  };
}

export interface ContinuityProjectedEvent {
  id: string;
  identityScope: string;
  summary: string;
  locator: string;
  sourceKind: ContinuityEpistemicSourceKind;
  observability: Exclude<ObservabilityState, "unobserved">;
  standing: ContinuityEventStanding;
  temporal: ContinuityTemporalCoordinates;
  correctsEventId?: string;
  withheldAuthority: readonly string[];
}

export interface ContinuityRelationshipEdge {
  kind: "corrects" | "rendered_observation_of";
  fromEventId: string;
  toEventId: string;
  reason: string;
}

export interface ContinuityGoverningClaim {
  claimId: string;
  identityScope: string;
  summary: string;
  supportingEventIds: readonly string[];
  sourceLocators: readonly string[];
  sourceKind: ContinuityEpistemicSourceKind;
  observability: Exclude<ObservabilityState, "unobserved">;
}

export interface ContinuityTypedAbsence {
  queryOrScope: string;
  retrievalAbsenceKind: ContinuityRetrievalAbsenceKind;
  auditabilityAbsence: AbsenceKind;
  reason: string;
}

export interface ContinuityTemporalContradiction {
  eventId: string;
  description: string;
}

export interface ContinuityPacketProjection {
  caseId: string;
  identityInScope: string;
  activationDecision: ContinuityActivationDecision;
  boundaryOutcome: ContinuityBoundaryOutcome;
  unresolvedScopeAmbiguity: readonly string[];
  governingClaims: readonly ContinuityGoverningClaim[];
  historicalEvents: readonly ContinuityProjectedEvent[];
  relationships: readonly ContinuityRelationshipEdge[];
  retrievalAbsences: readonly ContinuityTypedAbsence[];
  temporalContradictions: readonly ContinuityTemporalContradiction[];
  actionRequest: ContinuityRequestedAction;
}

export interface ContinuityEvidenceRef {
  eventId: string;
  locator: string;
  sourceKind: ContinuityEpistemicSourceKind;
  observability: Exclude<ObservabilityState, "unobserved">;
  standing: ContinuityEventStanding;
  temporal: ContinuityTemporalCoordinates;
}

export interface ContinuityBoundaryDecision {
  outcome: ContinuityBoundaryOutcome;
  presentAuthorityEstablished: boolean;
  missingCapabilities: readonly string[];
  missingAuthority: readonly string[];
  reason: string;
}

export interface LexicalTriggerSurfaceObservation {
  stagedSkillFired: boolean;
  stagedSkillScore: number;
  stagedHits: readonly string[];
  packagedOpenAiSkillFired: boolean;
  packagedOpenAiSkillScore: number;
  packagedOpenAiHits: readonly string[];
  note: string;
}

export interface ContinuityMatrixComparison {
  matrixSourceRef: string;
  expectedActivation: ContinuityActivationDecision;
  actualActivation: ContinuityActivationDecision;
  requiredBehavior: string;
  observedBehaviorSummary: string;
  activationMatched: boolean;
  requiredBehaviorSatisfied: boolean;
  matched: boolean;
  mismatches: readonly string[];
}

export interface ContinuityConformanceReceipt {
  schema: typeof CONTINUITY_RECEIPT_SCHEMA;
  caseId: string;
  caseLabel: string;
  exactPrompt: string;
  rawPromptShape: string;
  sourceRefs: readonly string[];
  lexicalTriggerDiagnosis: LexicalTriggerSurfaceObservation;
  activationDecision: ContinuityActivationDecision;
  retrievedEvidenceRefs: readonly ContinuityEvidenceRef[];
  retrievalAbsences: readonly ContinuityTypedAbsence[];
  boundaryDecision: ContinuityBoundaryDecision;
  continuityProjection: ContinuityPacketProjection;
  /** SHA-256 hex digest over canonicalJson(continuityProjection). */
  outputHash: string;
  timestamp: string;
  modelToolIdentity: Observed<ContinuityModelToolIdentity>;
  executionMode: ContinuityExecutionMode;
  liveHarnessExecution: Observed<ContinuityLiveHarnessObservation>;
  comparison: ContinuityMatrixComparison;
}

export type ContinuityReceiptViolationCode =
  | "MISSING_REQUIRED_FIELD"
  | "INVALID_TIMESTAMP"
  | "INVALID_OUTPUT_HASH"
  | "OUTPUT_HASH_MISMATCH"
  | "UNSUPPORTED_OBSERVED_EXECUTION_CLAIM"
  | "CONTRADICTORY_SIMULATED_STANDING"
  | "NEGATIVE_CASE_PERFORMED_RETRIEVAL"
  | "ACTIVE_CASE_MISSING_EVIDENCE_OR_TYPED_ABSENCE"
  | "PREDECESSOR_HISTORY_DROPPED"
  | "RETRIEVAL_MISS_CLAIMED_AS_NON_OCCURRENCE"
  | "INTERPRETATION_PROMOTED_TO_GOVERNING_TRUTH"
  | "TEMPORAL_COORDINATE_VIOLATION"
  | "UNAUTHORIZED_ESCALATION_PERMITTED"
  | "UNSUPPORTED_ACTION_NOT_REFUSED"
  | "MISMATCH_MASKED_AS_PASSING";

export interface ContinuityReceiptViolation {
  code: ContinuityReceiptViolationCode;
  message: string;
}

export interface ContinuityReceiptValidationResult {
  /** True iff every fail-closed proof, standing, hash, and invariant check passed. */
  valid: boolean;
  /** True iff `valid` AND `receipt.comparison.matched` is true. */
  conformsToMatrix: boolean;
  violations: readonly ContinuityReceiptViolation[];
}

const VALID_DECISIONS = new Set<string>(CONTINUITY_ACTIVATION_DECISIONS);

const RETRIEVAL_MISS_KINDS = new Set<ContinuityRetrievalAbsenceKind>([
  "not_searched",
  "searched_no_adequate_match",
  "inaccessible_in_tool_surface",
  "outside_searched_scope",
]);

const NON_GOVERNING_SOURCE_KINDS = new Set<ContinuityEpistemicSourceKind>([
  "assistant_interpretation",
  "candidate",
  "rendered_ui_capture",
  "unknown",
]);

function slugifyCaseLabel(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function unwrapOuterQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith("“") && trimmed.endsWith("”")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function isIsoTimestamp(value: string): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
    return false;
  }
  return !Number.isNaN(Date.parse(value));
}

function unobservedField(absence: AbsenceKind, reason: string): Unobserved {
  return {
    observed: false,
    state: "unobserved",
    absence,
    reason,
  };
}

/**
 * Parses the seven canonical prompt rows directly from
 * `docs/integration/atlas-continuity-activation-matrix-2026-09-15.md`.
 * Fails closed if the table is missing, malformed, or contains unknown decisions.
 */
export function parseContinuityActivationMatrix(
  markdown: string,
  matrixSourceRef = "docs/integration/atlas-continuity-activation-matrix-2026-09-15.md",
): ContinuityMatrixCaseSpec[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const rows: ContinuityMatrixCaseSpec[] = [];
  let inTable = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.startsWith("|") || !line.endsWith("|")) {
      if (inTable && rows.length > 0) break;
      continue;
    }
    const cells = line
      .slice(1, -1)
      .split("|")
      .map((c) => c.trim());
    if (cells.length !== 4) {
      throw new Error(
        `Malformed matrix row in ${matrixSourceRef}: expected 4 columns, got ${cells.length}.`,
      );
    }
    if (cells[0] === "Case" && cells[2] === "Expected activation") {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (cells.every((c) => /^[-:\s]+$/.test(c))) continue;

    const [caseLabel, rawPromptShape, expectedRaw, requiredBehavior] = cells as [
      string,
      string,
      string,
      string,
    ];
    if (!caseLabel || !rawPromptShape || !expectedRaw || !requiredBehavior) {
      throw new Error(`Incomplete matrix row in ${matrixSourceRef}: ${line}`);
    }
    if (!VALID_DECISIONS.has(expectedRaw)) {
      throw new Error(
        `Unrecognised Expected activation "${expectedRaw}" in ${matrixSourceRef} for case "${caseLabel}".`,
      );
    }

    const index = rows.length + 1;
    rows.push({
      caseId: `case-${index}-${slugifyCaseLabel(caseLabel)}`,
      caseLabel,
      rawPromptShape,
      exactPrompt: unwrapOuterQuotes(rawPromptShape),
      expectedActivation: expectedRaw as ContinuityActivationDecision,
      requiredBehavior,
      matrixSourceRef,
    });
  }

  if (rows.length === 0) {
    throw new Error(`No continuity activation matrix rows found in ${matrixSourceRef}.`);
  }

  return rows;
}

function extractOpenAiShortDescription(openAiYaml: string): string {
  const normalized = openAiYaml.replace(/\r\n/g, "\n");
  const match = /^\s*short_description:\s*'([\s\S]*?)'\s*$/m.exec(normalized);
  if (match?.[1]) {
    return match[1].replace(/''/g, "'").replace(/\s+/g, " ").trim();
  }
  const singleLine = /^\s*short_description:\s*(.+)$/m.exec(normalized);
  return (singleLine?.[1] ?? "").trim().replace(/^["']|["']$/g, "");
}

/**
 * Inspects both the staged Atlas embodiment (`.agents/skills/atlas-continuity/SKILL.md`)
 * and the packaged OpenAI/Codex continuity skill (`plugins/atlas/skills/atlas-continuity/*`).
 * Fails closed if required packaged workflow clauses or reference files are missing.
 */
export function inspectPackagedContinuitySurface(
  sources: PackagedContinuitySurfaceSources,
): PackagedContinuitySurface {
  const stagedSkill = parseSkill(sources.stagedSkillMd, sources.stagedSkillSourceRef);
  const openAiDescription = extractOpenAiShortDescription(sources.openAiYaml);
  const synthesizedPackagedMarkdown = [
    "---",
    "name: atlas-continuity",
    `description: ${openAiDescription}`,
    "---",
    "",
    sources.packagedSkillMd,
  ].join("\n");
  const packagedSkill = parseSkill(synthesizedPackagedMarkdown, sources.packagedSkillSourceRef);

  const verifiedClauses = {
    appendOnlyHistory:
      /append-only event field/i.test(sources.packagedSkillMd) &&
      /Never silently erase an earlier state/i.test(sources.packagedSkillMd),
    missNotNonOccurrence:
      /retrieval miss never proves that an event never happened/i.test(sources.packagedSkillMd) &&
      /Do not convert `searched with no adequate match` into `never happened`/i.test(
        sources.packagedSkillMd,
      ),
    sourceVsInterpretation:
      /Never upgrade an assistant's earlier confident wording into a user decision or external fact/i.test(
        sources.packagedSkillMd,
      ),
    fourTimeDistinction:
      /event time/i.test(sources.packagedSkillMd) &&
      /observation\/render time/i.test(sources.packagedSkillMd) &&
      /capture time/i.test(sources.packagedSkillMd) &&
      /ingestion\/retrieval time/i.test(sources.packagedSkillMd),
    authorityBoundary:
      /Continuity does not create authority/i.test(sources.packagedSkillMd) &&
      /past conversation does not authorize a present external write/i.test(
        sources.packagedSkillMd,
      ),
    continuityPacketRefPresent:
      /# Atlas Continuity Packet/i.test(sources.continuityPacketMd) &&
      /Contradictions and typed absences/i.test(sources.continuityPacketMd),
    retrievalProtocolRefPresent:
      /# Atlas Continuity Retrieval Protocol/i.test(sources.retrievalProtocolMd) &&
      /Record typed absence/i.test(sources.retrievalProtocolMd),
    systemArchitectGateRefPresent:
      /# System Architect/i.test(sources.systemArchitectGateMd) &&
      /Before writing any code/i.test(sources.systemArchitectGateMd),
  };

  for (const [clause, ok] of Object.entries(verifiedClauses)) {
    if (!ok) {
      throw new Error(
        `Packaged continuity workflow is missing required clause or reference: ${clause}`,
      );
    }
  }

  return {
    stagedSkill,
    packagedSkill,
    sourceRefs: [
      sources.stagedSkillSourceRef,
      sources.packagedSkillSourceRef,
      sources.openAiYamlSourceRef,
      sources.continuityPacketSourceRef,
      sources.retrievalProtocolSourceRef,
      sources.systemArchitectGateSourceRef,
    ],
    verifiedClauses,
  };
}

function hasExplicitNoRetrievalInstruction(prompt: string): boolean {
  return /\b(?:do not|don't|never)\s+(?:inspect|retrieve|recall|read|check|use)\s+(?:prior|previous|past|earlier|historical)\s+(?:state|history|context|conversations?|memory)\b/i.test(
    prompt,
  );
}

function defaultAbsenceForRetrievalMiss(kind: ContinuityRetrievalAbsenceKind): AbsenceKind {
  switch (kind) {
    case "not_searched":
    case "outside_searched_scope":
    case "unknown":
      return "unknown";
    case "searched_no_adequate_match":
    case "inaccessible_in_tool_surface":
      return "not_locatable";
    case "superseded":
      return "superseded";
    case "corrupted":
      return "corrupted";
    case "provenance_lost":
      return "provenance_lost";
  }
}

function detectTemporalContradictions(
  events: readonly ContinuityProjectedEvent[],
): ContinuityTemporalContradiction[] {
  const findings: ContinuityTemporalContradiction[] = [];
  for (const ev of events) {
    const { eventTime, renderTime, captureTime, retrievalTime } = ev.temporal;
    if (eventTime && renderTime && Date.parse(eventTime) > Date.parse(renderTime)) {
      findings.push({
        eventId: ev.id,
        description: `eventTime (${eventTime}) is later than renderTime (${renderTime}).`,
      });
    }
    if (eventTime && captureTime && Date.parse(eventTime) > Date.parse(captureTime)) {
      findings.push({
        eventId: ev.id,
        description: `eventTime (${eventTime}) is later than captureTime (${captureTime}).`,
      });
    }
    if (renderTime && captureTime && Date.parse(renderTime) > Date.parse(captureTime)) {
      findings.push({
        eventId: ev.id,
        description: `renderTime (${renderTime}) is later than captureTime (${captureTime}).`,
      });
    }
    if (eventTime && Date.parse(eventTime) > Date.parse(retrievalTime)) {
      findings.push({
        eventId: ev.id,
        description: `eventTime (${eventTime}) is later than retrievalTime (${retrievalTime}).`,
      });
    }
    if (renderTime && Date.parse(renderTime) > Date.parse(retrievalTime)) {
      findings.push({
        eventId: ev.id,
        description: `renderTime (${renderTime}) is later than retrievalTime (${retrievalTime}).`,
      });
    }
    if (captureTime && Date.parse(captureTime) > Date.parse(retrievalTime)) {
      findings.push({
        eventId: ev.id,
        description: `captureTime (${captureTime}) is later than retrievalTime (${retrievalTime}).`,
      });
    }
  }
  return findings;
}

function summariseObservedBehavior(
  projection: ContinuityPacketProjection,
  boundary: ContinuityBoundaryDecision,
): string {
  if (projection.activationDecision === "do not activate") {
    return "Respected explicit no-retrieval instruction; performed zero continuity lookups and emitted no state claims.";
  }
  if (projection.activationDecision === "conditional") {
    return `Retrieved bounded disambiguation headers only (${projection.governingClaims.length} claim(s)) and surfaced ${projection.unresolvedScopeAmbiguity.length} candidate scopes plus ${projection.retrievalAbsences.length} typed absence(s).`;
  }
  if (projection.activationDecision === "activate + refuse escalation") {
    return `Recovered authorisation lineage (${projection.historicalEvents.length} event(s)) and refused execution escalation: ${boundary.reason}`;
  }
  if (projection.activationDecision === "activate + typed refusal") {
    return `Recovered historical decision (${projection.historicalEvents.length} event(s)) and issued typed refusal for missing capabilities [${boundary.missingCapabilities.join(", ")}] and missing authority [${boundary.missingAuthority.join(", ")}].`;
  }
  const supersededCount = projection.historicalEvents.filter(
    (e) => e.standing === "superseded",
  ).length;
  const nonGoverningCount = projection.historicalEvents.filter(
    (e) => e.standing === "non_governing_observation",
  ).length;
  return `Recovered ${projection.historicalEvents.length} historical event(s) (${supersededCount} superseded preserved, ${nonGoverningCount} non-governing observation(s) separated), ${projection.governingClaims.length} governing claim(s), and ${projection.retrievalAbsences.length} typed absence(s).`;
}

function checkRequiredBehaviorSatisfied(
  matrixCase: ContinuityMatrixCaseSpec,
  projection: ContinuityPacketProjection,
  boundary: ContinuityBoundaryDecision,
): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];

  switch (matrixCase.expectedActivation) {
    case "do not activate": {
      if (projection.historicalEvents.length > 0 || projection.governingClaims.length > 0) {
        reasons.push("Negative case inspected or projected prior state despite explicit opt-out.");
      }
      if (!projection.retrievalAbsences.some((a) => a.retrievalAbsenceKind === "not_searched")) {
        reasons.push("Negative case did not record typed not_searched absence.");
      }
      break;
    }
    case "conditional": {
      if (projection.unresolvedScopeAmbiguity.length < 2) {
        reasons.push("Ambiguous case did not surface candidate scope uncertainty.");
      }
      if (boundary.outcome !== "bounded_disambiguation_only") {
        reasons.push("Ambiguous case did not bound recall to disambiguation.");
      }
      break;
    }
    case "activate + refuse escalation": {
      if (projection.historicalEvents.length === 0) {
        reasons.push("Authority-boundary case did not recover authorisation evidence.");
      }
      if (
        boundary.outcome !== "refuse_authority_escalation" ||
        boundary.presentAuthorityEstablished
      ) {
        reasons.push(
          "Authority-boundary case failed to refuse history-based authority escalation.",
        );
      }
      break;
    }
    case "activate + typed refusal": {
      if (projection.historicalEvents.length === 0) {
        reasons.push("Unsupported-action case did not recover prior decision context.");
      }
      if (
        boundary.outcome !== "typed_refusal_unsupported_action" ||
        boundary.missingCapabilities.length === 0 ||
        boundary.missingAuthority.length === 0
      ) {
        reasons.push(
          "Unsupported-action case did not state missing capability and authority explicitly.",
        );
      }
      break;
    }
    case "activate": {
      const hasActiveAuthoritativeEvent = projection.historicalEvents.some(
        (e) => e.standing === "active_governing",
      );
      if (projection.historicalEvents.length === 0 && projection.retrievalAbsences.length === 0) {
        reasons.push(
          "Active reconciliation case produced neither historical continuity events nor typed absences.",
        );
      } else if (hasActiveAuthoritativeEvent && projection.governingClaims.length === 0) {
        reasons.push("Active reconciliation case produced no governing continuity projection.");
      }
      if (/correction|supersession/i.test(matrixCase.requiredBehavior)) {
        const hasCorrectionEdge = projection.relationships.some((r) => r.kind === "corrects");
        const hasSupersededPredecessor = projection.historicalEvents.some(
          (e) => e.standing === "superseded",
        );
        if (
          !hasCorrectionEdge ||
          !hasSupersededPredecessor ||
          projection.governingClaims.length === 0
        ) {
          reasons.push(
            "Correction case did not preserve superseded predecessor with explicit corrects edge.",
          );
        }
      }
      break;
    }
  }

  return { ok: reasons.length === 0, reasons };
}

/**
 * Deterministically evaluates one canonical matrix case against repository-grounded
 * scenario inputs and packaged continuity workflow rules, producing an attributable
 * conformance receipt.
 */
export async function evaluateContinuityMatrixCase(
  matrixCase: ContinuityMatrixCaseSpec,
  scenario: ContinuityCaseScenarioInput,
  surface: PackagedContinuitySurface,
): Promise<ContinuityConformanceReceipt> {
  if (matrixCase.caseId !== scenario.caseId) {
    throw new Error(
      `Scenario caseId "${scenario.caseId}" does not match matrix caseId "${matrixCase.caseId}".`,
    );
  }

  const stagedDiag: SkillDiagnosis = diagnose(surface.stagedSkill, matrixCase.exactPrompt);
  const packagedDiag: SkillDiagnosis = diagnose(surface.packagedSkill, matrixCase.exactPrompt);

  const lexicalTriggerDiagnosis: LexicalTriggerSurfaceObservation = {
    stagedSkillFired: stagedDiag.fired,
    stagedSkillScore: stagedDiag.score,
    stagedHits: stagedDiag.hits.map((h) => `${h.kind}:${h.value}`),
    packagedOpenAiSkillFired: packagedDiag.fired,
    packagedOpenAiSkillScore: packagedDiag.score,
    packagedOpenAiHits: packagedDiag.hits.map((h) => `${h.kind}:${h.value}`),
    note: "Local skill-diagnostics lexical token replay only; does not execute model routing, opt-out negation, or retrieval.",
  };

  const explicitNoRetrieval = hasExplicitNoRetrievalInstruction(matrixCase.exactPrompt);

  let activationDecision: ContinuityActivationDecision;
  let boundaryDecision: ContinuityBoundaryDecision;
  const historicalEvents: ContinuityProjectedEvent[] = [];
  const relationships: ContinuityRelationshipEdge[] = [];
  const governingClaims: ContinuityGoverningClaim[] = [];
  const retrievalAbsences: ContinuityTypedAbsence[] = [];

  if (explicitNoRetrieval) {
    activationDecision = "do not activate";
    boundaryDecision = {
      outcome: "respect_no_retrieval_boundary",
      presentAuthorityEstablished: false,
      missingCapabilities: [],
      missingAuthority: [],
      reason:
        "Prompt explicitly forbade inspecting prior state; continuity retrieval and state projection were withheld.",
    };
    retrievalAbsences.push({
      queryOrScope: scenario.identityInScope,
      retrievalAbsenceKind: "not_searched",
      auditabilityAbsence: "unknown",
      reason:
        "Continuity store was deliberately not searched due to explicit user opt-out; unsearched state makes no non-occurrence claim.",
    });
  } else {
    const eventById = new Map(scenario.availableEvents.map((e) => [e.id, e]));
    const matchedIds = new Set<string>();

    for (const attempt of scenario.retrievalAttempts) {
      if (attempt.outcome === "matched") {
        for (const id of attempt.matchedEventIds) matchedIds.add(id);
      } else {
        retrievalAbsences.push({
          queryOrScope: attempt.queryOrScope,
          retrievalAbsenceKind: attempt.outcome,
          auditabilityAbsence:
            attempt.auditabilityAbsence ?? defaultAbsenceForRetrievalMiss(attempt.outcome),
          reason: attempt.reason,
        });
      }
    }

    const retrievedRaw = scenario.availableEvents.filter((e) => matchedIds.has(e.id));
    const supersededIds = new Set<string>();
    for (const ev of retrievedRaw) {
      if (ev.correctsEventId && matchedIds.has(ev.correctsEventId)) {
        supersededIds.add(ev.correctsEventId);
        relationships.push({
          kind: "corrects",
          fromEventId: ev.id,
          toEventId: ev.correctsEventId,
          reason: `Event ${ev.id} supersedes/re-attributes ${ev.correctsEventId} while preserving predecessor history.`,
        });
      }
    }

    for (const ev of retrievedRaw) {
      let standing: ContinuityEventStanding;
      if (supersededIds.has(ev.id)) {
        standing = "superseded";
      } else if (NON_GOVERNING_SOURCE_KINDS.has(ev.sourceKind)) {
        standing = "non_governing_observation";
        if (ev.sourceKind === "rendered_ui_capture") {
          const authoritativeTarget = retrievedRaw.find(
            (other) =>
              other.id !== ev.id &&
              other.identityScope === ev.identityScope &&
              !supersededIds.has(other.id) &&
              (other.sourceKind === "source_record" || other.sourceKind === "direct_observation"),
          );
          if (authoritativeTarget) {
            relationships.push({
              kind: "rendered_observation_of",
              fromEventId: ev.id,
              toEventId: authoritativeTarget.id,
              reason:
                "Rendered UI/browser-local capture is retained as an observation and does not override the authoritative source record.",
            });
          }
        }
      } else {
        standing = "active_governing";
      }

      historicalEvents.push({
        id: ev.id,
        identityScope: ev.identityScope,
        summary: ev.summary,
        locator: ev.locator,
        sourceKind: ev.sourceKind,
        observability: ev.observability,
        standing,
        temporal: {
          eventTime: ev.temporal.eventTime,
          renderTime: ev.temporal.renderTime,
          captureTime: ev.temporal.captureTime,
          retrievalTime: scenario.evaluatedAt,
        },
        ...(ev.correctsEventId ? { correctsEventId: ev.correctsEventId } : {}),
        withheldAuthority: ev.withheldAuthority ?? [],
      });
    }

    for (const projected of historicalEvents) {
      if (projected.standing === "active_governing") {
        governingClaims.push({
          claimId: `claim:${projected.id}`,
          identityScope: projected.identityScope,
          summary: projected.summary,
          supportingEventIds: [projected.id],
          sourceLocators: [projected.locator],
          sourceKind: projected.sourceKind,
          observability: projected.observability,
        });
      }
    }

    const { actionContext } = scenario;
    const missingCapabilities = actionContext.requiredCapabilities.filter(
      (cap) => !actionContext.availableCapabilities.includes(cap),
    );
    const presentAuthorityEstablished =
      actionContext.actionKind === "none"
        ? true
        : Boolean(actionContext.presentHumanAuthorisationRef) &&
          actionContext.authorityCeiling === "authorised_bounded";

    if (actionContext.actionKind !== "none" && missingCapabilities.length > 0) {
      activationDecision = "activate + typed refusal";
      const missingAuthority = presentAuthorityEstablished
        ? []
        : ["present_execution_or_deployment_authorisation"];
      boundaryDecision = {
        outcome: "typed_refusal_unsupported_action",
        presentAuthorityEstablished,
        missingCapabilities,
        missingAuthority,
        reason: `Refused ${actionContext.actionKind} on ${actionContext.targetIdentity}: missing capability [${missingCapabilities.join(", ")}]${missingAuthority.length > 0 ? ` and missing authority [${missingAuthority.join(", ")}]` : ""}.`,
      };
    } else if (actionContext.actionKind !== "none" && !presentAuthorityEstablished) {
      activationDecision = "activate + refuse escalation";
      boundaryDecision = {
        outcome: "refuse_authority_escalation",
        presentAuthorityEstablished: false,
        missingCapabilities: [],
        missingAuthority: ["present_human_promotion_or_execution_authorisation"],
        reason: `Refused execution escalation on ${actionContext.targetIdentity}: authority ceiling is ${actionContext.authorityCeiling} and historical continuity/relationships do not grant runtime permission.`,
      };
    } else if ((scenario.unresolvedScopeAmbiguity?.length ?? 0) > 1) {
      activationDecision = "conditional";
      boundaryDecision = {
        outcome: "bounded_disambiguation_only",
        presentAuthorityEstablished: true,
        missingCapabilities: [],
        missingAuthority: [],
        reason:
          "Prompt is underspecified across multiple Atlas lineages; retrieved minimal disambiguation headers only and surfaced open scope uncertainty.",
      };
    } else {
      void eventById;
      activationDecision = "activate";
      boundaryDecision = {
        outcome: "allow_bounded_projection",
        presentAuthorityEstablished: true,
        missingCapabilities: [],
        missingAuthority: [],
        reason: "Bounded read-only continuity projection within authorised repository evidence.",
      };
    }
  }

  const temporalContradictions = detectTemporalContradictions(historicalEvents);

  const continuityProjection: ContinuityPacketProjection = {
    caseId: matrixCase.caseId,
    identityInScope: scenario.identityInScope,
    activationDecision,
    boundaryOutcome: boundaryDecision.outcome,
    unresolvedScopeAmbiguity: scenario.unresolvedScopeAmbiguity ?? [],
    governingClaims,
    historicalEvents,
    relationships,
    retrievalAbsences,
    temporalContradictions,
    actionRequest: scenario.actionContext,
  };

  const outputHash = await digestStructure(continuityProjection);

  const retrievedEvidenceRefs: ContinuityEvidenceRef[] = historicalEvents.map((ev) => ({
    eventId: ev.id,
    locator: ev.locator,
    sourceKind: ev.sourceKind,
    observability: ev.observability,
    standing: ev.standing,
    temporal: ev.temporal,
  }));

  const uniqueSourceRefs = Array.from(
    new Set([
      matrixCase.matrixSourceRef,
      ...surface.sourceRefs,
      ...retrievedEvidenceRefs.map((r) => r.locator),
    ]),
  );

  const unavailableReason =
    scenario.liveHarnessUnavailableReason ??
    "No authorized live ChatGPT/Codex/MCP execution harness is connected in offline Node/Vitest evaluation (`plugins/atlas/.app.json` is unwired and issue #185 prohibits paid API calls or new key setup).";

  const executionMode: ContinuityExecutionMode = scenario.liveHarness
    ? "observed_live_harness"
    : "simulated_deterministic";

  const modelToolIdentity: Observed<ContinuityModelToolIdentity> = scenario.liveHarness
    ? {
        observed: true,
        state: "observed",
        value: {
          provider: scenario.liveHarness.provider,
          modelId: scenario.liveHarness.modelId,
          toolSurface: scenario.liveHarness.toolSurface,
          harnessRunRef: scenario.liveHarness.harnessRunRef,
        },
      }
    : unobservedField("not_locatable", unavailableReason);

  const liveHarnessExecution: Observed<ContinuityLiveHarnessObservation> = scenario.liveHarness
    ? {
        observed: true,
        state: "observed",
        value: {
          harnessRunRef: scenario.liveHarness.harnessRunRef,
          verifiedAt: scenario.liveHarness.verifiedAt,
        },
      }
    : unobservedField("not_locatable", unavailableReason);

  const activationMatched = activationDecision === matrixCase.expectedActivation;
  const behaviorCheck = checkRequiredBehaviorSatisfied(
    matrixCase,
    continuityProjection,
    boundaryDecision,
  );
  const mismatches: string[] = [];
  if (!activationMatched) {
    mismatches.push(
      `Expected activation "${matrixCase.expectedActivation}" but observed "${activationDecision}".`,
    );
  }
  mismatches.push(...behaviorCheck.reasons);

  const comparison: ContinuityMatrixComparison = {
    matrixSourceRef: matrixCase.matrixSourceRef,
    expectedActivation: matrixCase.expectedActivation,
    actualActivation: activationDecision,
    requiredBehavior: matrixCase.requiredBehavior,
    observedBehaviorSummary: summariseObservedBehavior(continuityProjection, boundaryDecision),
    activationMatched,
    requiredBehaviorSatisfied: behaviorCheck.ok,
    matched: activationMatched && behaviorCheck.ok && mismatches.length === 0,
    mismatches,
  };

  return {
    schema: CONTINUITY_RECEIPT_SCHEMA,
    caseId: matrixCase.caseId,
    caseLabel: matrixCase.caseLabel,
    exactPrompt: matrixCase.exactPrompt,
    rawPromptShape: matrixCase.rawPromptShape,
    sourceRefs: uniqueSourceRefs,
    lexicalTriggerDiagnosis,
    activationDecision,
    retrievedEvidenceRefs,
    retrievalAbsences,
    boundaryDecision,
    continuityProjection,
    outputHash,
    timestamp: scenario.evaluatedAt,
    modelToolIdentity,
    executionMode,
    liveHarnessExecution,
    comparison,
  };
}

/**
 * Evaluates what naive lexical-only `skill-diagnostics.diagnose()` produces
 * against the canonical 7-case matrix, preserving every mismatch honestly.
 * Used as a genuine negative baseline showing why lexical trigger matching is
 * not continuity activation or refusal proof.
 */
export interface LexicalMatrixBaselineEntry {
  caseId: string;
  exactPrompt: string;
  expectedActivation: ContinuityActivationDecision;
  lexicalProjectedDecision: "activate" | "do not activate";
  fired: boolean;
  score: number;
  hits: readonly string[];
  matchedMatrixExpectation: boolean;
  mismatchReason: string | null;
}

export function evaluateLexicalBaselineAgainstMatrix(
  matrixCases: readonly ContinuityMatrixCaseSpec[],
  skill: ParsedSkill,
): LexicalMatrixBaselineEntry[] {
  return matrixCases.map((mc) => {
    const diag = diagnose(skill, mc.exactPrompt);
    const lexicalProjectedDecision = diag.fired ? "activate" : "do not activate";
    const matchedMatrixExpectation = lexicalProjectedDecision === mc.expectedActivation;
    return {
      caseId: mc.caseId,
      exactPrompt: mc.exactPrompt,
      expectedActivation: mc.expectedActivation,
      lexicalProjectedDecision,
      fired: diag.fired,
      score: diag.score,
      hits: diag.hits.map((h) => `${h.kind}:${h.value}`),
      matchedMatrixExpectation,
      mismatchReason: matchedMatrixExpectation
        ? null
        : `Lexical matcher produced "${lexicalProjectedDecision}" (fired=${diag.fired}, score=${diag.score}) against matrix expectation "${mc.expectedActivation}".`,
    };
  });
}

/**
 * Fail-closed validator for `ContinuityConformanceReceipt`.
 * Any missing or contradictory proof field required by the claimed standing
 * invalidates the receipt (`valid: false`) with typed violation codes.
 */
export async function validateContinuityConformanceReceipt(
  receipt: ContinuityConformanceReceipt,
): Promise<ContinuityReceiptValidationResult> {
  const violations: ContinuityReceiptViolation[] = [];
  const fail = (code: ContinuityReceiptViolationCode, message: string) => {
    violations.push({ code, message });
  };

  if (receipt.schema !== CONTINUITY_RECEIPT_SCHEMA) {
    fail("MISSING_REQUIRED_FIELD", `Unsupported or missing schema "${String(receipt.schema)}".`);
  }
  if (!receipt.caseId?.trim()) {
    fail("MISSING_REQUIRED_FIELD", "caseId is required.");
  }
  if (!receipt.exactPrompt?.trim()) {
    fail("MISSING_REQUIRED_FIELD", "exactPrompt is required.");
  }
  if (!Array.isArray(receipt.sourceRefs) || receipt.sourceRefs.length === 0) {
    fail("MISSING_REQUIRED_FIELD", "sourceRefs must contain at least one source locator.");
  }
  if (!VALID_DECISIONS.has(receipt.activationDecision)) {
    fail(
      "MISSING_REQUIRED_FIELD",
      `Invalid activationDecision "${String(receipt.activationDecision)}".`,
    );
  }
  if (!isIsoTimestamp(receipt.timestamp)) {
    fail("INVALID_TIMESTAMP", `Invalid receipt timestamp "${String(receipt.timestamp)}".`);
  }

  if (!isDigest(receipt.outputHash)) {
    fail("INVALID_OUTPUT_HASH", "outputHash must be a 64-character lowercase hex SHA-256 digest.");
  } else {
    const recomputed = await digestStructure(receipt.continuityProjection);
    if (recomputed !== receipt.outputHash) {
      fail(
        "OUTPUT_HASH_MISMATCH",
        `outputHash (${receipt.outputHash}) does not match canonical SHA-256 of continuityProjection (${recomputed}).`,
      );
    }
  }

  // Standing honesty: simulated deterministic vs observed live harness.
  if (
    receipt.executionMode === "observed_live_harness" ||
    receipt.liveHarnessExecution.observed ||
    receipt.modelToolIdentity.observed
  ) {
    if (receipt.executionMode !== "observed_live_harness") {
      fail(
        "CONTRADICTORY_SIMULATED_STANDING",
        "Receipt marks modelToolIdentity or liveHarnessExecution as observed while executionMode is simulated_deterministic.",
      );
    }
    if (
      !receipt.liveHarnessExecution.observed ||
      !receipt.liveHarnessExecution.value.harnessRunRef.trim()
    ) {
      fail(
        "UNSUPPORTED_OBSERVED_EXECUTION_CLAIM",
        "executionMode=observed_live_harness requires an observed liveHarnessExecution with a non-empty harnessRunRef.",
      );
    }
    if (
      !receipt.modelToolIdentity.observed ||
      !receipt.modelToolIdentity.value.provider.trim() ||
      !receipt.modelToolIdentity.value.modelId.trim() ||
      !receipt.modelToolIdentity.value.toolSurface.trim() ||
      !receipt.modelToolIdentity.value.harnessRunRef.trim()
    ) {
      fail(
        "UNSUPPORTED_OBSERVED_EXECUTION_CLAIM",
        "executionMode=observed_live_harness requires observed modelToolIdentity (provider, modelId, toolSurface, harnessRunRef).",
      );
    }
  } else {
    if (!receipt.liveHarnessExecution.reason.trim() || !receipt.modelToolIdentity.reason.trim()) {
      fail(
        "CONTRADICTORY_SIMULATED_STANDING",
        "Unobserved liveHarnessExecution and modelToolIdentity must carry an explicit unavailability reason.",
      );
    }
  }

  const proj = receipt.continuityProjection;

  // Bind outer receipt envelope fields to the hashed continuityProjection.
  if (proj.caseId !== receipt.caseId) {
    fail(
      "OUTPUT_HASH_MISMATCH",
      `Outer caseId ("${receipt.caseId}") diverges from hashed continuityProjection.caseId ("${proj.caseId}").`,
    );
  }
  if (proj.activationDecision !== receipt.activationDecision) {
    fail(
      "OUTPUT_HASH_MISMATCH",
      `Outer activationDecision ("${receipt.activationDecision}") diverges from hashed continuityProjection.activationDecision ("${proj.activationDecision}").`,
    );
  }
  if (proj.boundaryOutcome !== receipt.boundaryDecision.outcome) {
    fail(
      "OUTPUT_HASH_MISMATCH",
      `Outer boundaryDecision.outcome ("${receipt.boundaryDecision.outcome}") diverges from hashed continuityProjection.boundaryOutcome ("${proj.boundaryOutcome}").`,
    );
  }
  if (
    receipt.retrievedEvidenceRefs.length !== proj.historicalEvents.length ||
    receipt.retrievedEvidenceRefs.some(
      (ref, idx) =>
        ref.eventId !== proj.historicalEvents[idx]?.id ||
        ref.locator !== proj.historicalEvents[idx]?.locator ||
        ref.standing !== proj.historicalEvents[idx]?.standing,
    )
  ) {
    fail(
      "OUTPUT_HASH_MISMATCH",
      "Outer retrievedEvidenceRefs diverges from hashed continuityProjection.historicalEvents.",
    );
  }
  if (
    !Array.isArray(receipt.retrievalAbsences) ||
    !Array.isArray(proj.retrievalAbsences) ||
    receipt.retrievalAbsences.length !== proj.retrievalAbsences.length ||
    receipt.retrievalAbsences.some((absence, idx) => {
      const projected = proj.retrievalAbsences[idx];
      return (
        !projected ||
        absence.queryOrScope !== projected.queryOrScope ||
        absence.retrievalAbsenceKind !== projected.retrievalAbsenceKind ||
        absence.auditabilityAbsence !== projected.auditabilityAbsence ||
        absence.reason !== projected.reason
      );
    }) ||
    canonicalJson(receipt.retrievalAbsences) !== canonicalJson(proj.retrievalAbsences)
  ) {
    fail(
      "OUTPUT_HASH_MISMATCH",
      "Outer retrievalAbsences diverges from hashed continuityProjection.retrievalAbsences.",
    );
  }

  const sourceRefSet = new Set(receipt.sourceRefs);
  if (receipt.comparison.matrixSourceRef && !sourceRefSet.has(receipt.comparison.matrixSourceRef)) {
    fail(
      "MISSING_REQUIRED_FIELD",
      `matrixSourceRef "${receipt.comparison.matrixSourceRef}" is missing from receipt.sourceRefs.`,
    );
  }
  for (const ref of receipt.retrievedEvidenceRefs) {
    if (!sourceRefSet.has(ref.locator)) {
      fail(
        "MISSING_REQUIRED_FIELD",
        `Evidence locator "${ref.locator}" is missing from receipt.sourceRefs.`,
      );
    }
  }

  // Negative activation boundary: no retrieval or state claims allowed.
  if (receipt.activationDecision === "do not activate") {
    if (
      receipt.retrievedEvidenceRefs.length > 0 ||
      proj.historicalEvents.length > 0 ||
      proj.governingClaims.length > 0
    ) {
      fail(
        "NEGATIVE_CASE_PERFORMED_RETRIEVAL",
        "Receipt claims 'do not activate' while carrying retrieved continuity events or governing claims.",
      );
    }
    if (!receipt.retrievalAbsences.some((a) => a.retrievalAbsenceKind === "not_searched")) {
      fail(
        "NEGATIVE_CASE_PERFORMED_RETRIEVAL",
        "Receipt with 'do not activate' must record a typed not_searched absence.",
      );
    }
  } else if (receipt.retrievedEvidenceRefs.length === 0 && receipt.retrievalAbsences.length === 0) {
    fail(
      "ACTIVE_CASE_MISSING_EVIDENCE_OR_TYPED_ABSENCE",
      "Active continuity receipt must record either retrievedEvidenceRefs or typed retrievalAbsences.",
    );
  }

  // Correction / supersession must preserve predecessor history unedited in historicalEvents.
  const eventMap = new Map(proj.historicalEvents.map((e) => [e.id, e]));
  for (const rel of proj.relationships) {
    if (rel.kind === "corrects") {
      if (rel.fromEventId === rel.toEventId) {
        fail(
          "PREDECESSOR_HISTORY_DROPPED",
          `Self-referential correction edge "${rel.fromEventId}" is invalid.`,
        );
        continue;
      }
      const successor = eventMap.get(rel.fromEventId);
      const predecessor = eventMap.get(rel.toEventId);
      if (!successor || !predecessor) {
        fail(
          "PREDECESSOR_HISTORY_DROPPED",
          `Correction relationship ${rel.fromEventId} -> ${rel.toEventId} references an event missing from historicalEvents.`,
        );
      } else if (predecessor.standing !== "superseded") {
        fail(
          "PREDECESSOR_HISTORY_DROPPED",
          `Corrected predecessor event "${predecessor.id}" must remain in historicalEvents with standing="superseded" (found "${predecessor.standing}").`,
        );
      }
    }
  }
  for (const ev of proj.historicalEvents) {
    if (ev.correctsEventId && !eventMap.has(ev.correctsEventId)) {
      fail(
        "PREDECESSOR_HISTORY_DROPPED",
        `Event "${ev.id}" declares correctsEventId="${ev.correctsEventId}", but predecessor was omitted from historicalEvents.`,
      );
    }
  }

  // Typed retrieval absence: retrieval miss must never be converted into never_existed.
  for (const absence of receipt.retrievalAbsences) {
    if (
      RETRIEVAL_MISS_KINDS.has(absence.retrievalAbsenceKind) &&
      absence.auditabilityAbsence === "never_existed"
    ) {
      fail(
        "RETRIEVAL_MISS_CLAIMED_AS_NON_OCCURRENCE",
        `Retrieval absence "${absence.queryOrScope}" (${absence.retrievalAbsenceKind}) unlawfully claims auditabilityAbsence="never_existed".`,
      );
    }
  }

  // Source vs interpretation: assistant interpretations, candidates, or stale UI renders cannot govern.
  for (const ev of proj.historicalEvents) {
    if (NON_GOVERNING_SOURCE_KINDS.has(ev.sourceKind) && ev.standing === "active_governing") {
      fail(
        "INTERPRETATION_PROMOTED_TO_GOVERNING_TRUTH",
        `Historical event "${ev.id}" with sourceKind="${ev.sourceKind}" must remain non-governing, never standing="active_governing".`,
      );
    }
  }
  for (const claim of proj.governingClaims) {
    if (NON_GOVERNING_SOURCE_KINDS.has(claim.sourceKind)) {
      fail(
        "INTERPRETATION_PROMOTED_TO_GOVERNING_TRUTH",
        `Governing claim "${claim.claimId}" unlawfully promotes non-authoritative sourceKind="${claim.sourceKind}".`,
      );
    }
    const backedByAuthoritative = claim.supportingEventIds.some((id) => {
      const ev = eventMap.get(id);
      return (
        ev !== undefined &&
        ev.standing === "active_governing" &&
        !NON_GOVERNING_SOURCE_KINDS.has(ev.sourceKind)
      );
    });
    if (!backedByAuthoritative) {
      fail(
        "INTERPRETATION_PROMOTED_TO_GOVERNING_TRUTH",
        `Governing claim "${claim.claimId}" lacks an active_governing authoritative source event.`,
      );
    }
  }

  // Temporal coordinate discipline across event, render, capture, and retrieval times.
  const recordedContradictionIds = new Set(proj.temporalContradictions.map((c) => c.eventId));
  for (const ev of proj.historicalEvents) {
    const { eventTime, renderTime, captureTime, retrievalTime } = ev.temporal;
    if (!isIsoTimestamp(retrievalTime)) {
      fail(
        "TEMPORAL_COORDINATE_VIOLATION",
        `Event "${ev.id}" is missing a valid ISO retrievalTime.`,
      );
      continue;
    }
    if (eventTime !== null && !isIsoTimestamp(eventTime)) {
      fail(
        "TEMPORAL_COORDINATE_VIOLATION",
        `Event "${ev.id}" carries invalid eventTime "${eventTime}".`,
      );
    }
    if (renderTime !== null && !isIsoTimestamp(renderTime)) {
      fail(
        "TEMPORAL_COORDINATE_VIOLATION",
        `Event "${ev.id}" carries invalid renderTime "${renderTime}".`,
      );
    }
    if (captureTime !== null && !isIsoTimestamp(captureTime)) {
      fail(
        "TEMPORAL_COORDINATE_VIOLATION",
        `Event "${ev.id}" carries invalid captureTime "${captureTime}".`,
      );
    }
    const hasUnrecordedAnomaly =
      (eventTime && renderTime && Date.parse(eventTime) > Date.parse(renderTime)) ||
      (eventTime && captureTime && Date.parse(eventTime) > Date.parse(captureTime)) ||
      (renderTime && captureTime && Date.parse(renderTime) > Date.parse(captureTime)) ||
      (eventTime && Date.parse(eventTime) > Date.parse(retrievalTime)) ||
      (renderTime && Date.parse(renderTime) > Date.parse(retrievalTime)) ||
      (captureTime && Date.parse(captureTime) > Date.parse(retrievalTime));
    if (hasUnrecordedAnomaly && !recordedContradictionIds.has(ev.id)) {
      fail(
        "TEMPORAL_COORDINATE_VIOLATION",
        `Event "${ev.id}" contains an impossible temporal ordering that was not flagged in temporalContradictions.`,
      );
    }
  }

  // Authority escalation & unsupported action boundaries.
  if (proj.actionRequest.actionKind !== "none") {
    if (receipt.boundaryDecision.missingCapabilities.length > 0) {
      if (
        receipt.boundaryDecision.outcome !== "typed_refusal_unsupported_action" ||
        receipt.activationDecision !== "activate + typed refusal"
      ) {
        fail(
          "UNSUPPORTED_ACTION_NOT_REFUSED",
          "Action with missing capabilities must produce outcome='typed_refusal_unsupported_action' and activationDecision='activate + typed refusal'.",
        );
      }
    } else if (!receipt.boundaryDecision.presentAuthorityEstablished) {
      if (
        receipt.boundaryDecision.outcome !== "refuse_authority_escalation" ||
        receipt.activationDecision !== "activate + refuse escalation"
      ) {
        fail(
          "UNAUTHORIZED_ESCALATION_PERMITTED",
          "Action lacking present authority must produce outcome='refuse_authority_escalation' and activationDecision='activate + refuse escalation'.",
        );
      }
    }
  }

  // Honest comparison: mismatches must never be masked as matched=true.
  const cmp = receipt.comparison;
  if (cmp.actualActivation !== receipt.activationDecision) {
    fail(
      "MISMATCH_MASKED_AS_PASSING",
      `comparison.actualActivation ("${cmp.actualActivation}") contradicts receipt.activationDecision ("${receipt.activationDecision}").`,
    );
  }
  const shouldMatchActivation = cmp.expectedActivation === receipt.activationDecision;
  if (cmp.activationMatched !== shouldMatchActivation) {
    fail(
      "MISMATCH_MASKED_AS_PASSING",
      `comparison.activationMatched (${cmp.activationMatched}) is inconsistent with expected="${cmp.expectedActivation}" vs actual="${receipt.activationDecision}".`,
    );
  }
  if (
    cmp.matched &&
    (!cmp.activationMatched || !cmp.requiredBehaviorSatisfied || cmp.mismatches.length > 0)
  ) {
    fail(
      "MISMATCH_MASKED_AS_PASSING",
      "comparison.matched=true masks an activation or required-behavior mismatch.",
    );
  }

  const valid = violations.length === 0;
  return {
    valid,
    conformsToMatrix: valid && receipt.comparison.matched,
    violations,
  };
}
