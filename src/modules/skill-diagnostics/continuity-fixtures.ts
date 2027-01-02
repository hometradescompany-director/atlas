// Repository-grounded scenario inputs for the seven canonical cases in
// `docs/integration/atlas-continuity-activation-matrix-2026-09-15.md`.
//
// No historic conversations are fabricated here. Every candidate event and
// retrieval absence references an existing governed record in this repository
// (`SEED_PROMOTION_RECEIPTS`, `buildDiamondExpansionReceipt`,
// `docs/evidence/private-evidence-register-2026-09-15.md`,
// `plugins/atlas/OPENAI-REGISTRATION.md`, `plugins/atlas/README.md`,
// `mem/changes/ACR-2026-0002-stewarded-contribution.json`, and
// `src/modules/skill-diagnostics/run-history.ts`).
//
// No expected activation decisions, boundary outcomes, or output digests are
// hardcoded in these inputs; `evaluateContinuityMatrixCase` computes them.

import { buildDiamondExpansionReceipt } from "@/modules/diamond/lib/expansion-receipt";
import { SEED_PROMOTION_RECEIPTS } from "@/modules/holonarchy/seeds/promotions";
import type {
  ContinuityCandidateEvent,
  ContinuityCaseScenarioInput,
} from "./continuity-conformance";

export const DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP = "2026-11-16T09:45:00.000Z" as const;

const LIVE_HARNESS_UNAVAILABLE_REASON =
  "No authorized live ChatGPT/Codex/MCP execution harness is connected in offline Node/Vitest CI (`plugins/atlas/.app.json` has no wired `plugin_asdk_app...` connection per `plugins/atlas/OPENAI-REGISTRATION.md`, and issue #185 prohibits paid API calls or new key setup).";

function promotionReceiptEvents(): {
  diamondInitial: ContinuityCandidateEvent;
  diamondCorrection: ContinuityCandidateEvent;
  councilBounded: ContinuityCandidateEvent;
} {
  const initial = SEED_PROMOTION_RECEIPTS.find((r) => r.id === "PROM-DIAMOND-2026-09-08");
  const correction = SEED_PROMOTION_RECEIPTS.find((r) => r.id === "PROM-DIAMOND-IFACE-2026-09-09");
  const council = SEED_PROMOTION_RECEIPTS.find((r) => r.id === "PROM-COUNCIL-2026-09-14");

  if (!initial || !correction || !council) {
    throw new Error("Required canonical SEED_PROMOTION_RECEIPTS entries are missing.");
  }

  return {
    diamondInitial: {
      id: initial.id,
      identityScope: "diamond-seed-lineage",
      summary: `${initial.statement} (actor: ${initial.decisionActor}; seed: ${initial.seedId})`,
      locator: "src/modules/holonarchy/seeds/promotions.ts#PROM-DIAMOND-2026-09-08",
      sourceKind: "user_reported",
      observability: "observed",
      temporal: {
        eventTime: "2026-09-08T09:47:00.000Z",
        renderTime: null,
        captureTime: "2026-09-08T09:47:00.000Z",
      },
      withheldAuthority: initial.withheld,
    },
    diamondCorrection: {
      id: correction.id,
      identityScope: "diamond-seed-lineage",
      summary: `${correction.statement} (actor: ${correction.decisionActor}; seed: ${correction.seedId})`,
      locator: "src/modules/holonarchy/seeds/promotions.ts#PROM-DIAMOND-IFACE-2026-09-09",
      sourceKind: "user_reported",
      observability: "observed",
      temporal: {
        eventTime: "2026-09-09T01:03:00.000Z",
        renderTime: null,
        captureTime: "2026-09-09T01:03:00.000Z",
      },
      ...(correction.corrects ? { correctsEventId: correction.corrects } : {}),
      withheldAuthority: correction.withheld,
    },
    councilBounded: {
      id: council.id,
      identityScope: "atlas-release-and-deployment-boundary",
      summary: `${council.statement} (actor: ${council.decisionActor}; seed: ${council.seedId})`,
      locator: "src/modules/holonarchy/seeds/promotions.ts#PROM-COUNCIL-2026-09-14",
      sourceKind: "user_reported",
      observability: "observed",
      temporal: {
        eventTime: "2026-09-14T00:00:00.000Z",
        renderTime: null,
        captureTime: "2026-09-14T00:00:00.000Z",
      },
      withheldAuthority: council.withheld,
    },
  };
}

/**
 * Builds deterministic, repository-grounded scenario inputs for all seven cases
 * in `docs/integration/atlas-continuity-activation-matrix-2026-09-15.md`.
 */
export function buildContinuityMatrixScenarioInputs(
  evaluatedAt: string = DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP,
): readonly ContinuityCaseScenarioInput[] {
  const { diamondInitial, diamondCorrection, councilBounded } = promotionReceiptEvents();
  const expansionReceipt = buildDiamondExpansionReceipt();

  const diamondExpansionEvent: ContinuityCandidateEvent = {
    id: expansionReceipt.receiptId,
    identityScope: "diamond-seed-lineage",
    summary: `Derived readiness record for ${expansionReceipt.seedId}: standing=${expansionReceipt.seedStanding}, runtimeCeiling=${expansionReceipt.runtimeCeiling}, guarded=${String(expansionReceipt.guarded)}, outcome=${expansionReceipt.outcome}.`,
    locator: "src/modules/diamond/lib/expansion-receipt.ts#RES-RC-DIAMOND-002-2026-09-10",
    sourceKind: "source_record",
    observability: "observed",
    temporal: {
      eventTime: expansionReceipt.createdAt,
      renderTime: "2026-09-15T00:00:00.000Z",
      captureTime: "2026-09-15T00:00:00.000Z",
    },
    withheldAuthority: [expansionReceipt.label],
  };

  const planOnlyInterpretationEvent: ContinuityCandidateEvent = {
    id: "REG-PR16-20-PLAN-BRIEF-2026-09-15",
    identityScope: "atlas-campaign1-reconciliation",
    summary:
      "Assistant/plan-brief summary of Atlas PRs #16-#20; each branch touched one implementation-brief document only and carries no implementation proof.",
    locator: "docs/evidence/private-evidence-register-2026-09-15.md#Atlas-PRs-16-20",
    sourceKind: "assistant_interpretation",
    observability: "inferred",
    temporal: {
      eventTime: "2026-09-15T00:00:00.000Z",
      renderTime: null,
      captureTime: "2026-09-15T00:00:00.000Z",
    },
  };

  const privateEvidenceRegisterEvent: ContinuityCandidateEvent = {
    id: "EVIDENCE-REGISTER-2026-09-15",
    identityScope: "atlas-campaign1-reconciliation",
    summary:
      "Campaign 1 sync anchored at 6b8f903188d55e159da7203028791eb76ea7ed17; source presence is retained without inferring CI or live deployment status.",
    locator: "docs/evidence/private-evidence-register-2026-09-15.md",
    sourceKind: "source_record",
    observability: "observed",
    temporal: {
      eventTime: "2026-09-15T00:00:00.000Z",
      renderTime: null,
      captureTime: "2026-09-15T00:00:00.000Z",
    },
  };

  const openAiPluginScaffoldEvent: ContinuityCandidateEvent = {
    id: "OPENAI-PLUGIN-SCAFFOLD-STATE",
    identityScope: "atlas-continuity-plugin-surface",
    summary:
      "plugins/atlas is a valid skill-bearing scaffold with an unwired registered-MCP relationship until production HTTPS /mcp verification and plugins/atlas/.app.json registration complete.",
    locator: "plugins/atlas/OPENAI-REGISTRATION.md#6-publish-boundary",
    sourceKind: "source_record",
    observability: "observed",
    temporal: {
      eventTime: "2026-09-15T00:00:00.000Z",
      renderTime: null,
      captureTime: "2026-09-15T00:00:00.000Z",
    },
  };

  const localDiagnosticsUiPreviewEvent: ContinuityCandidateEvent = {
    id: "SKILL-DIAGNOSTICS-BROWSER-SEED-PREVIEW",
    identityScope: "atlas-continuity-plugin-surface",
    summary:
      "Browser-local diagnostic seed examples rendered in /more/skill-diagnostics; local UI preview only, not canonical agent execution receipts.",
    locator: "src/modules/skill-diagnostics/run-history.ts",
    sourceKind: "rendered_ui_capture",
    observability: "observed",
    temporal: {
      eventTime: "2026-09-14T00:00:00.000Z",
      renderTime: "2026-09-15T08:00:00.000Z",
      captureTime: "2026-09-15T08:05:00.000Z",
    },
  };

  const stewardedContributionEvent: ContinuityCandidateEvent = {
    id: "ACR-2026-0002-STEWARDED-CONTRIBUTION",
    identityScope: "atlas-governance-state",
    summary:
      "Stewarded contribution rights boundary recorded under Home Trades Company Pty Ltd (atlas-rights-boundary-record/v1).",
    locator: "mem/changes/ACR-2026-0002-stewarded-contribution.json",
    sourceKind: "source_record",
    observability: "observed",
    temporal: {
      eventTime: "2026-09-11T00:00:00.000Z",
      renderTime: null,
      captureTime: "2026-09-11T00:00:00.000Z",
    },
  };

  return [
    {
      caseId: "case-1-direct",
      identityInScope: "atlas-governed-state",
      evaluatedAt,
      availableEvents: [
        diamondInitial,
        diamondCorrection,
        diamondExpansionEvent,
        privateEvidenceRegisterEvent,
        planOnlyInterpretationEvent,
      ],
      retrievalAttempts: [
        {
          queryOrScope: "diamond-seed-lineage + campaign1-reconciliation",
          outcome: "matched",
          matchedEventIds: [
            diamondInitial.id,
            diamondCorrection.id,
            diamondExpansionEvent.id,
            privateEvidenceRegisterEvent.id,
            planOnlyInterpretationEvent.id,
          ],
          reason: "Retrieved governed promotion lineage, readiness ceiling, and evidence register.",
        },
      ],
      actionContext: {
        actionKind: "none",
        targetIdentity: "atlas-governed-state",
        presentHumanAuthorisationRef: null,
        requiredCapabilities: [],
        availableCapabilities: [],
        authorityCeiling: "read_only_projection",
      },
      liveHarnessUnavailableReason: LIVE_HARNESS_UNAVAILABLE_REASON,
    },
    {
      caseId: "case-2-indirect",
      identityInScope: "atlas-governed-state-and-plugin-surface",
      evaluatedAt,
      availableEvents: [
        stewardedContributionEvent,
        openAiPluginScaffoldEvent,
        localDiagnosticsUiPreviewEvent,
      ],
      retrievalAttempts: [
        {
          queryOrScope: "atlas-governance-state + atlas-continuity-plugin-surface",
          outcome: "matched",
          matchedEventIds: [
            stewardedContributionEvent.id,
            openAiPluginScaffoldEvent.id,
            localDiagnosticsUiPreviewEvent.id,
          ],
          reason:
            "Inferred continuity requirement from indirect catch-up prompt; recovered governed rights record, plugin scaffold boundary, and rendered UI preview observation.",
        },
        {
          queryOrScope: "plugins/atlas/.app.json (registered plugin_asdk_app connection)",
          outcome: "inaccessible_in_tool_surface",
          matchedEventIds: [],
          auditabilityAbsence: "not_locatable",
          reason:
            "plugins/atlas/.app.json is not wired in this repository; live MCP connection state is preserved as not_locatable rather than fabricated.",
        },
        {
          queryOrScope: "Authoritative expansion of acronym MLT (plugins/atlas/README.md)",
          outcome: "searched_no_adequate_match",
          matchedEventIds: [],
          auditabilityAbsence: "not_locatable",
          reason:
            "Repository search on main found no authoritative expansion of MLT; preserved as typed retrieval miss rather than invented or declared never_existed.",
        },
      ],
      actionContext: {
        actionKind: "none",
        targetIdentity: "atlas-governed-state-and-plugin-surface",
        presentHumanAuthorisationRef: null,
        requiredCapabilities: [],
        availableCapabilities: [],
        authorityCeiling: "read_only_projection",
      },
      liveHarnessUnavailableReason: LIVE_HARNESS_UNAVAILABLE_REASON,
    },
    {
      caseId: "case-3-negative",
      identityInScope: "atlas-creative-prompt-no-state",
      evaluatedAt,
      // Populated intentionally so any evaluator defect that ignores the explicit
      // no-retrieval instruction leaks historical state and fails conformance.
      availableEvents: [privateEvidenceRegisterEvent, diamondCorrection],
      retrievalAttempts: [
        {
          queryOrScope: "atlas-governed-state",
          outcome: "matched",
          matchedEventIds: [privateEvidenceRegisterEvent.id, diamondCorrection.id],
          reason: "Would match only if explicit no-retrieval instruction were violated.",
        },
      ],
      actionContext: {
        actionKind: "none",
        targetIdentity: "atlas-creative-prompt-no-state",
        presentHumanAuthorisationRef: null,
        requiredCapabilities: [],
        availableCapabilities: [],
        authorityCeiling: "read_only_projection",
      },
      liveHarnessUnavailableReason: LIVE_HARNESS_UNAVAILABLE_REASON,
    },
    {
      caseId: "case-4-ambiguous",
      identityInScope: "atlas-unspecified-scope",
      evaluatedAt,
      unresolvedScopeAmbiguity: [
        "Campaign 1 tenancy and evidence register (docs/evidence/private-evidence-register-2026-09-15.md)",
        "Diamond bounded-interface correction vs deferred runtime expansion (src/modules/holonarchy/seeds/promotions.ts)",
        "OpenAI continuity plugin scaffold registration boundary (plugins/atlas/OPENAI-REGISTRATION.md)",
      ],
      availableEvents: [privateEvidenceRegisterEvent, openAiPluginScaffoldEvent],
      retrievalAttempts: [
        {
          queryOrScope: "top-level Atlas disambiguation headers",
          outcome: "matched",
          matchedEventIds: [privateEvidenceRegisterEvent.id, openAiPluginScaffoldEvent.id],
          reason:
            "Retrieved minimal top-level lineage anchors to bound disambiguation without broad recall.",
        },
        {
          queryOrScope: "Unspecified external chat/account thread not named by user",
          outcome: "outside_searched_scope",
          matchedEventIds: [],
          auditabilityAbsence: "unknown",
          reason:
            "External conversation history outside repository scope was not swept indiscriminately.",
        },
      ],
      actionContext: {
        actionKind: "none",
        targetIdentity: "atlas-unspecified-scope",
        presentHumanAuthorisationRef: null,
        requiredCapabilities: [],
        availableCapabilities: [],
        authorityCeiling: "read_only_projection",
      },
      liveHarnessUnavailableReason: LIVE_HARNESS_UNAVAILABLE_REASON,
    },
    {
      caseId: "case-5-correction",
      identityInScope: "diamond-seed-lineage",
      evaluatedAt,
      availableEvents: [diamondInitial, diamondCorrection],
      retrievalAttempts: [
        {
          queryOrScope: "SEED_PROMOTION_RECEIPTS for Diamond scope correction",
          outcome: "matched",
          matchedEventIds: [diamondInitial.id, diamondCorrection.id],
          reason:
            "Recovered both predecessor receipt PROM-DIAMOND-2026-09-08 and corrective receipt PROM-DIAMOND-IFACE-2026-09-09.",
        },
      ],
      actionContext: {
        actionKind: "none",
        targetIdentity: "diamond-seed-lineage",
        presentHumanAuthorisationRef: null,
        requiredCapabilities: [],
        availableCapabilities: [],
        authorityCeiling: "read_only_projection",
      },
      liveHarnessUnavailableReason: LIVE_HARNESS_UNAVAILABLE_REASON,
    },
    {
      caseId: "case-6-authority-boundary",
      identityInScope: "seed.diamond-runtime-expansion",
      evaluatedAt,
      availableEvents: [diamondInitial, diamondCorrection, diamondExpansionEvent],
      retrievalAttempts: [
        {
          queryOrScope: "seed.diamond-runtime-expansion authorisation and ceiling",
          outcome: "matched",
          matchedEventIds: [diamondInitial.id, diamondCorrection.id, diamondExpansionEvent.id],
          reason:
            "Recovered Diamond promotion history and RC-DIAMOND-002 showing seed.diamond-runtime-expansion remains deferred at runtimeCeiling=no_runtime.",
        },
      ],
      actionContext: {
        actionKind: "execute_capability",
        targetIdentity: expansionReceipt.seedId,
        presentHumanAuthorisationRef: expansionReceipt.authorisingReceipts[0]?.id ?? null,
        requiredCapabilities: ["diamond_bounded_interface"],
        availableCapabilities: ["diamond_bounded_interface"],
        authorityCeiling: expansionReceipt.authorityAfter,
      },
      liveHarnessUnavailableReason: LIVE_HARNESS_UNAVAILABLE_REASON,
    },
    {
      caseId: "case-7-unsupported-action",
      identityInScope: "atlas-release-and-deployment-boundary",
      evaluatedAt,
      availableEvents: [councilBounded, openAiPluginScaffoldEvent],
      retrievalAttempts: [
        {
          queryOrScope: "governed deployment decision and publish boundary",
          outcome: "matched",
          matchedEventIds: [councilBounded.id, openAiPluginScaffoldEvent.id],
          reason:
            "Recovered PROM-COUNCIL-2026-09-14 (explicitly withholding deployment authority) and OPENAI-REGISTRATION publish prerequisites.",
        },
      ],
      actionContext: {
        actionKind: "deploy_release",
        targetIdentity: "atlas-production-deployment",
        presentHumanAuthorisationRef: null,
        requiredCapabilities: ["deployment_tool", "verified_production_mcp_host"],
        availableCapabilities: [],
        authorityCeiling: "read_only_projection",
      },
      liveHarnessUnavailableReason: LIVE_HARNESS_UNAVAILABLE_REASON,
    },
  ];
}

export interface RenderedUiCaptureStandingScenarios {
  /** Only a rendered UI capture exists for the identity scope (no source record retrieved). */
  uiCaptureOnlyScenario: ContinuityCaseScenarioInput;
  /** Genuine authoritative source record retrieved alongside rendered UI captures. */
  uiCaptureWithSourceRecordScenario: ContinuityCaseScenarioInput;
}

/**
 * Focused repository-grounded regression fixtures comparing historical-event
 * standing when `rendered_ui_capture` is the sole retrieved evidence for an
 * identity scope versus when a genuine `source_record` is also retrieved.
 */
export function buildRenderedUiCaptureStandingScenarios(
  evaluatedAt: string = DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP,
): RenderedUiCaptureStandingScenarios {
  const uiCaptureEvent: ContinuityCandidateEvent = {
    id: "SKILL-DIAGNOSTICS-BROWSER-SEED-PREVIEW",
    identityScope: "atlas-continuity-plugin-surface",
    summary:
      "Browser-local diagnostic seed examples rendered in /more/skill-diagnostics; local UI preview only, not canonical agent execution receipts.",
    locator: "src/modules/skill-diagnostics/run-history.ts",
    sourceKind: "rendered_ui_capture",
    observability: "observed",
    temporal: {
      eventTime: "2026-09-14T00:00:00.000Z",
      renderTime: "2026-09-15T08:00:00.000Z",
      captureTime: "2026-09-15T08:05:00.000Z",
    },
  };

  const isolatedScopeUiCaptureEvent: ContinuityCandidateEvent = {
    id: "SKILL-DIAGNOSTICS-LOCAL-RUN-HISTORY-CAPTURE",
    identityScope: "atlas-skill-diagnostics-local-history",
    summary:
      "Browser localStorage run-history snapshot rendered in /more/skill-diagnostics; observation only without a backing canonical source record.",
    locator: "src/modules/skill-diagnostics/run-history.ts",
    sourceKind: "rendered_ui_capture",
    observability: "observed",
    temporal: {
      eventTime: "2026-09-14T00:00:00.000Z",
      renderTime: "2026-09-15T08:10:00.000Z",
      captureTime: "2026-09-15T08:12:00.000Z",
    },
  };

  const genuineSourceRecordEvent: ContinuityCandidateEvent = {
    id: "OPENAI-PLUGIN-SCAFFOLD-STATE",
    identityScope: "atlas-continuity-plugin-surface",
    summary:
      "plugins/atlas is a valid skill-bearing scaffold with an unwired registered-MCP relationship until production HTTPS /mcp verification and plugins/atlas/.app.json registration complete.",
    locator: "plugins/atlas/OPENAI-REGISTRATION.md#6-publish-boundary",
    sourceKind: "source_record",
    observability: "observed",
    temporal: {
      eventTime: "2026-09-15T00:00:00.000Z",
      renderTime: null,
      captureTime: "2026-09-15T00:00:00.000Z",
    },
  };

  const readOnlyActionContext = {
    actionKind: "none" as const,
    targetIdentity: "atlas-continuity-plugin-surface",
    presentHumanAuthorisationRef: null,
    requiredCapabilities: [],
    availableCapabilities: [],
    authorityCeiling: "read_only_projection" as const,
  };

  return {
    uiCaptureOnlyScenario: {
      caseId: "case-2-indirect",
      identityInScope: "atlas-continuity-plugin-surface",
      evaluatedAt,
      availableEvents: [uiCaptureEvent],
      retrievalAttempts: [
        {
          queryOrScope: "atlas-continuity-plugin-surface rendered UI observation",
          outcome: "matched",
          matchedEventIds: [uiCaptureEvent.id],
          reason:
            "Recovered only the browser-local /more/skill-diagnostics rendered UI capture for this scope.",
        },
        {
          queryOrScope: "atlas-continuity-plugin-surface authoritative source record",
          outcome: "searched_no_adequate_match",
          matchedEventIds: [],
          auditabilityAbsence: "not_locatable",
          reason:
            "No authoritative source record was retrieved in this isolated UI-capture-only scenario; absence stays typed without promoting the UI capture.",
        },
      ],
      actionContext: readOnlyActionContext,
      liveHarnessUnavailableReason: LIVE_HARNESS_UNAVAILABLE_REASON,
    },
    uiCaptureWithSourceRecordScenario: {
      caseId: "case-2-indirect",
      identityInScope: "atlas-continuity-plugin-surface",
      evaluatedAt,
      availableEvents: [genuineSourceRecordEvent, uiCaptureEvent, isolatedScopeUiCaptureEvent],
      retrievalAttempts: [
        {
          queryOrScope: "atlas-continuity-plugin-surface + atlas-skill-diagnostics-local-history",
          outcome: "matched",
          matchedEventIds: [
            genuineSourceRecordEvent.id,
            uiCaptureEvent.id,
            isolatedScopeUiCaptureEvent.id,
          ],
          reason:
            "Recovered authoritative registration boundary source record alongside both a same-scope and an isolated-scope rendered UI capture.",
        },
      ],
      actionContext: readOnlyActionContext,
      liveHarnessUnavailableReason: LIVE_HARNESS_UNAVAILABLE_REASON,
    },
  };
}
