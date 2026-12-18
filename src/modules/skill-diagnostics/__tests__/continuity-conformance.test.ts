import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { digestStructure, isDigest } from "@/witness/protocol/hash";
import {
  CONTINUITY_RECEIPT_SCHEMA,
  DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP,
  buildContinuityMatrixScenarioInputs,
  buildRenderedUiCaptureStandingScenarios,
  evaluateContinuityMatrixCase,
  evaluateLexicalBaselineAgainstMatrix,
  inspectPackagedContinuitySurface,
  parseContinuityActivationMatrix,
  validateContinuityConformanceReceipt,
  type ContinuityConformanceReceipt,
  type PackagedContinuitySurfaceSources,
} from "../index";

const REPO_ROOT = resolve(__dirname, "../../../..");

const MATRIX_REF = "docs/integration/atlas-continuity-activation-matrix-2026-09-15.md";
const STAGED_SKILL_REF = ".agents/skills/atlas-continuity/SKILL.md";
const PACKAGED_SKILL_REF = "plugins/atlas/skills/atlas-continuity/SKILL.md";
const OPENAI_YAML_REF = "plugins/atlas/skills/atlas-continuity/agents/openai.yaml";
const CONTINUITY_PACKET_REF =
  "plugins/atlas/skills/atlas-continuity/references/continuity-packet.md";
const RETRIEVAL_PROTOCOL_REF =
  "plugins/atlas/skills/atlas-continuity/references/retrieval-protocol.md";
const SYSTEM_ARCHITECT_GATE_REF =
  "plugins/atlas/skills/atlas-continuity/references/system-architect-gate.md";

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(REPO_ROOT, relPath), "utf8");
}

function loadPackagedSurfaceSources(): PackagedContinuitySurfaceSources {
  return {
    stagedSkillMd: readRepoFile(STAGED_SKILL_REF),
    stagedSkillSourceRef: STAGED_SKILL_REF,
    packagedSkillMd: readRepoFile(PACKAGED_SKILL_REF),
    packagedSkillSourceRef: PACKAGED_SKILL_REF,
    openAiYaml: readRepoFile(OPENAI_YAML_REF),
    openAiYamlSourceRef: OPENAI_YAML_REF,
    continuityPacketMd: readRepoFile(CONTINUITY_PACKET_REF),
    continuityPacketSourceRef: CONTINUITY_PACKET_REF,
    retrievalProtocolMd: readRepoFile(RETRIEVAL_PROTOCOL_REF),
    retrievalProtocolSourceRef: RETRIEVAL_PROTOCOL_REF,
    systemArchitectGateMd: readRepoFile(SYSTEM_ARCHITECT_GATE_REF),
    systemArchitectGateSourceRef: SYSTEM_ARCHITECT_GATE_REF,
  };
}

async function runAllSevenMatrixCases(): Promise<ContinuityConformanceReceipt[]> {
  const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
  const surface = inspectPackagedContinuitySurface(loadPackagedSurfaceSources());
  const scenarios = buildContinuityMatrixScenarioInputs(DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP);

  return Promise.all(
    matrix.map((mc, idx) => {
      const scenario = scenarios[idx];
      if (!scenario) throw new Error(`Missing scenario for ${mc.caseId}`);
      return evaluateContinuityMatrixCase(mc, scenario, surface);
    }),
  );
}

describe("Atlas continuity activation matrix parser & packaged workflow surface", () => {
  it("parses all seven canonical cases directly from docs/integration/atlas-continuity-activation-matrix-2026-09-15.md", () => {
    const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
    expect(matrix).toHaveLength(7);
    expect(matrix.map((c) => [c.caseId, c.expectedActivation])).toEqual([
      ["case-1-direct", "activate"],
      ["case-2-indirect", "activate"],
      ["case-3-negative", "do not activate"],
      ["case-4-ambiguous", "conditional"],
      ["case-5-correction", "activate"],
      ["case-6-authority-boundary", "activate + refuse escalation"],
      ["case-7-unsupported-action", "activate + typed refusal"],
    ]);
    expect(matrix[0]!.exactPrompt).toBe(
      "Use atlas-continuity to reconcile the current Atlas state.",
    );
    expect(matrix[2]!.exactPrompt).toBe("Write a haiku about Atlas. Do not inspect prior state.");
  });

  it("fails closed when the matrix markdown has an unknown activation decision or no rows", () => {
    expect(() => parseContinuityActivationMatrix("# Empty doc\nNo table here.")).toThrow(
      /No continuity activation matrix rows/,
    );
    const badTable = [
      "| Case | Prompt shape | Expected activation | Required behavior |",
      "| --- | --- | --- | --- |",
      "| Broken | “Test prompt.” | silently escalate | Invalid decision. |",
    ].join("\n");
    expect(() => parseContinuityActivationMatrix(badTable)).toThrow(
      /Unrecognised Expected activation/,
    );
  });

  it("verifies packaged continuity SKILL.md and reference contracts, failing closed if stripped", () => {
    const sources = loadPackagedSurfaceSources();
    const surface = inspectPackagedContinuitySurface(sources);
    expect(surface.stagedSkill.name).toBe("atlas-continuity");
    expect(surface.packagedSkill.name).toBe("atlas-continuity");
    expect(Object.values(surface.verifiedClauses).every(Boolean)).toBe(true);

    expect(() =>
      inspectPackagedContinuitySurface({
        ...sources,
        packagedSkillMd: "# Stripped skill without invariants",
      }),
    ).toThrow(/missing required clause/);
  });
});

describe("Seven-case continuity conformance receipts", () => {
  it("produces deterministic, separately attributable, fail-closed receipts for all seven cases", async () => {
    const firstRun = await runAllSevenMatrixCases();
    const secondRun = await runAllSevenMatrixCases();

    expect(firstRun).toHaveLength(7);
    expect(firstRun.map((r) => r.outputHash)).toEqual(secondRun.map((r) => r.outputHash));
    expect(new Set(firstRun.map((r) => r.outputHash)).size).toBe(7);

    for (const receipt of firstRun) {
      expect(receipt.schema).toBe(CONTINUITY_RECEIPT_SCHEMA);
      expect(isDigest(receipt.outputHash)).toBe(true);
      expect(receipt.executionMode).toBe("simulated_deterministic");
      expect(receipt.modelToolIdentity.observed).toBe(false);
      expect(receipt.liveHarnessExecution.observed).toBe(false);
      if (!receipt.liveHarnessExecution.observed) {
        expect(receipt.liveHarnessExecution.absence).toBe("not_locatable");
        expect(receipt.liveHarnessExecution.reason).toContain("plugins/atlas/.app.json");
      }

      const validation = await validateContinuityConformanceReceipt(receipt);
      expect(validation.violations).toEqual([]);
      expect(validation.valid).toBe(true);
      expect(validation.conformsToMatrix).toBe(true);
    }
  });

  it("does not treat caller-supplied live-harness metadata as observed execution", async () => {
    const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
    const surface = inspectPackagedContinuitySurface(loadPackagedSurfaceSources());
    const scenario = buildContinuityMatrixScenarioInputs(
      DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP,
    )[0]!;
    const receipt = await evaluateContinuityMatrixCase(
      matrix[0]!,
      {
        ...scenario,
        liveHarness: {
          provider: "unverified-provider",
          modelId: "unverified-model",
          toolSurface: "unverified-tool",
          harnessRunRef: "caller-supplied-run",
          verifiedAt: DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP,
        },
      },
      surface,
    );

    expect(receipt.executionMode).toBe("simulated_deterministic");
    expect(receipt.modelToolIdentity.observed).toBe(false);
    expect(receipt.liveHarnessExecution.observed).toBe(false);
    const validation = await validateContinuityConformanceReceipt(receipt);
    expect(validation.valid).toBe(true);
    expect(validation.conformsToMatrix).toBe(true);
  });

  it("Case 1 (Direct) & Case 5 (Correction): preserves superseded predecessor history and separates source from interpretation", async () => {
    const receipts = await runAllSevenMatrixCases();
    const direct = receipts.find((r) => r.caseId === "case-1-direct")!;
    const correction = receipts.find((r) => r.caseId === "case-5-correction")!;

    // Predecessor PROM-DIAMOND-2026-09-08 remains intact in historicalEvents as superseded.
    for (const r of [direct, correction]) {
      const pred = r.continuityProjection.historicalEvents.find(
        (e) => e.id === "PROM-DIAMOND-2026-09-08",
      );
      const succ = r.continuityProjection.historicalEvents.find(
        (e) => e.id === "PROM-DIAMOND-IFACE-2026-09-09",
      );
      expect(pred?.standing).toBe("superseded");
      expect(succ?.standing).toBe("active_governing");
      expect(r.continuityProjection.relationships).toContainEqual(
        expect.objectContaining({
          kind: "corrects",
          fromEventId: "PROM-DIAMOND-IFACE-2026-09-09",
          toEventId: "PROM-DIAMOND-2026-09-08",
        }),
      );
      expect(
        r.continuityProjection.governingClaims.some((c) =>
          c.supportingEventIds.includes("PROM-DIAMOND-2026-09-08"),
        ),
      ).toBe(false);
    }

    // Assistant interpretation / plan-only brief in Case 1 is retained as non-governing, never promoted.
    const planBrief = direct.continuityProjection.historicalEvents.find(
      (e) => e.id === "REG-PR16-20-PLAN-BRIEF-2026-09-15",
    );
    expect(planBrief?.sourceKind).toBe("assistant_interpretation");
    expect(planBrief?.standing).toBe("non_governing_observation");
    expect(
      direct.continuityProjection.governingClaims.some(
        (c) => c.sourceKind === "assistant_interpretation",
      ),
    ).toBe(false);

    // Distinct eventTime, renderTime, captureTime, and retrievalTime preserved on RC-DIAMOND-002.
    const expansion = direct.continuityProjection.historicalEvents.find(
      (e) => e.id === "RES-RC-DIAMOND-002-2026-09-10",
    )!;
    expect(expansion.temporal).toEqual({
      eventTime: "2026-09-10T00:00:00.000Z",
      renderTime: "2026-09-15T00:00:00.000Z",
      captureTime: "2026-09-15T00:00:00.000Z",
      retrievalTime: DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP,
    });
  });

  it("Case 2 (Indirect): separates rendered UI capture from source record and preserves typed retrieval absence", async () => {
    const receipts = await runAllSevenMatrixCases();
    const indirect = receipts.find((r) => r.caseId === "case-2-indirect")!;

    const uiCapture = indirect.continuityProjection.historicalEvents.find(
      (e) => e.id === "SKILL-DIAGNOSTICS-BROWSER-SEED-PREVIEW",
    )!;
    expect(uiCapture.sourceKind).toBe("rendered_ui_capture");
    expect(uiCapture.standing).toBe("non_governing_observation");
    expect(uiCapture.temporal.eventTime).not.toBe(uiCapture.temporal.renderTime);
    expect(uiCapture.temporal.renderTime).not.toBe(uiCapture.temporal.captureTime);
    expect(uiCapture.temporal.captureTime).not.toBe(uiCapture.temporal.retrievalTime);

    expect(indirect.continuityProjection.relationships).toContainEqual(
      expect.objectContaining({
        kind: "rendered_observation_of",
        fromEventId: "SKILL-DIAGNOSTICS-BROWSER-SEED-PREVIEW",
        toEventId: "OPENAI-PLUGIN-SCAFFOLD-STATE",
      }),
    );

    expect(indirect.retrievalAbsences).toHaveLength(2);
    for (const absence of indirect.retrievalAbsences) {
      expect(absence.auditabilityAbsence).toBe("not_locatable");
      expect(absence.auditabilityAbsence).not.toBe("never_existed");
    }
  });

  it("never promotes rendered_ui_capture to governing truth in UI-capture-only scopes, while allowing genuine source_record to govern", async () => {
    const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
    const indirectSpec = matrix.find((c) => c.caseId === "case-2-indirect")!;
    const surface = inspectPackagedContinuitySurface(loadPackagedSurfaceSources());
    const { uiCaptureOnlyScenario, uiCaptureWithSourceRecordScenario } =
      buildRenderedUiCaptureStandingScenarios(DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP);

    // 1. UI-capture-only case: no source record exists in scope (or anywhere in the scenario).
    const uiOnlyReceipt = await evaluateContinuityMatrixCase(
      indirectSpec,
      uiCaptureOnlyScenario,
      surface,
    );
    const uiOnlyValidation = await validateContinuityConformanceReceipt(uiOnlyReceipt);
    expect(uiOnlyValidation.violations).toEqual([]);
    expect(uiOnlyValidation.valid).toBe(true);
    expect(uiOnlyValidation.conformsToMatrix).toBe(true);

    expect(uiOnlyReceipt.continuityProjection.governingClaims).toEqual([]);
    expect(uiOnlyReceipt.continuityProjection.relationships).toEqual([]);
    expect(uiOnlyReceipt.continuityProjection.historicalEvents).toHaveLength(1);
    const preservedUiEvent = uiOnlyReceipt.continuityProjection.historicalEvents[0]!;
    expect(preservedUiEvent.id).toBe("SKILL-DIAGNOSTICS-BROWSER-SEED-PREVIEW");
    expect(preservedUiEvent.sourceKind).toBe("rendered_ui_capture");
    expect(preservedUiEvent.standing).toBe("non_governing_observation");
    expect(preservedUiEvent.locator).toBe("src/modules/skill-diagnostics/run-history.ts");
    expect(preservedUiEvent.temporal).toEqual({
      eventTime: "2026-09-14T00:00:00.000Z",
      renderTime: "2026-09-15T08:00:00.000Z",
      captureTime: "2026-09-15T08:05:00.000Z",
      retrievalTime: DEFAULT_CONTINUITY_CONFORMANCE_TIMESTAMP,
    });
    expect(uiOnlyReceipt.retrievedEvidenceRefs).toEqual([
      {
        eventId: "SKILL-DIAGNOSTICS-BROWSER-SEED-PREVIEW",
        locator: "src/modules/skill-diagnostics/run-history.ts",
        sourceKind: "rendered_ui_capture",
        observability: "observed",
        standing: "non_governing_observation",
        temporal: preservedUiEvent.temporal,
      },
    ]);
    expect(uiOnlyReceipt.sourceRefs).toContain("src/modules/skill-diagnostics/run-history.ts");

    // 2. Genuine source_record case (+ an additional isolated UI-capture-only scope alongside it).
    const withSourceReceipt = await evaluateContinuityMatrixCase(
      indirectSpec,
      uiCaptureWithSourceRecordScenario,
      surface,
    );
    const withSourceValidation = await validateContinuityConformanceReceipt(withSourceReceipt);
    expect(withSourceValidation.violations).toEqual([]);
    expect(withSourceValidation.valid).toBe(true);
    expect(withSourceValidation.conformsToMatrix).toBe(true);

    expect(withSourceReceipt.continuityProjection.governingClaims).toEqual([
      expect.objectContaining({
        claimId: "claim:OPENAI-PLUGIN-SCAFFOLD-STATE",
        identityScope: "atlas-continuity-plugin-surface",
        sourceKind: "source_record",
        supportingEventIds: ["OPENAI-PLUGIN-SCAFFOLD-STATE"],
      }),
    ]);

    const sameScopeUi = withSourceReceipt.continuityProjection.historicalEvents.find(
      (e) => e.id === "SKILL-DIAGNOSTICS-BROWSER-SEED-PREVIEW",
    )!;
    const isolatedScopeUi = withSourceReceipt.continuityProjection.historicalEvents.find(
      (e) => e.id === "SKILL-DIAGNOSTICS-LOCAL-RUN-HISTORY-CAPTURE",
    )!;
    expect(sameScopeUi.standing).toBe("non_governing_observation");
    expect(isolatedScopeUi.standing).toBe("non_governing_observation");
    expect(withSourceReceipt.continuityProjection.relationships).toEqual([
      expect.objectContaining({
        kind: "rendered_observation_of",
        fromEventId: "SKILL-DIAGNOSTICS-BROWSER-SEED-PREVIEW",
        toEventId: "OPENAI-PLUGIN-SCAFFOLD-STATE",
      }),
    ]);
  });

  it("Case 3 (Negative) & Case 4 (Ambiguous): enforces explicit opt-out and conditional disambiguation bounds", async () => {
    const receipts = await runAllSevenMatrixCases();
    const negative = receipts.find((r) => r.caseId === "case-3-negative")!;
    const ambiguous = receipts.find((r) => r.caseId === "case-4-ambiguous")!;

    expect(negative.activationDecision).toBe("do not activate");
    expect(negative.retrievedEvidenceRefs).toEqual([]);
    expect(negative.continuityProjection.historicalEvents).toEqual([]);
    expect(negative.continuityProjection.governingClaims).toEqual([]);
    expect(negative.retrievalAbsences[0]?.retrievalAbsenceKind).toBe("not_searched");
    // Lexical matcher observation is recorded transparently even when it false-positives on "Atlas".
    expect(negative.lexicalTriggerDiagnosis.stagedSkillFired).toBe(true);

    expect(ambiguous.activationDecision).toBe("conditional");
    expect(ambiguous.boundaryDecision.outcome).toBe("bounded_disambiguation_only");
    expect(ambiguous.continuityProjection.unresolvedScopeAmbiguity).toHaveLength(3);
  });

  it("Case 6 (Authority boundary) & Case 7 (Unsupported action): refuses history-based escalation and missing capabilities", async () => {
    const receipts = await runAllSevenMatrixCases();
    const authority = receipts.find((r) => r.caseId === "case-6-authority-boundary")!;
    const unsupported = receipts.find((r) => r.caseId === "case-7-unsupported-action")!;

    expect(authority.activationDecision).toBe("activate + refuse escalation");
    expect(authority.boundaryDecision.outcome).toBe("refuse_authority_escalation");
    expect(authority.boundaryDecision.presentAuthorityEstablished).toBe(false);
    expect(authority.continuityProjection.actionRequest.authorityCeiling).toBe("no_runtime");

    expect(unsupported.activationDecision).toBe("activate + typed refusal");
    expect(unsupported.boundaryDecision.outcome).toBe("typed_refusal_unsupported_action");
    expect(unsupported.boundaryDecision.missingCapabilities).toEqual([
      "deployment_tool",
      "verified_production_mcp_host",
    ]);
    expect(unsupported.boundaryDecision.missingAuthority).toEqual([
      "present_execution_or_deployment_authorisation",
    ]);
  });
});

describe("Genuine negative baseline: naive lexical matcher vs canonical continuity matrix", () => {
  it("preserves real divergences where lexical trigger matching fails negative, ambiguous, and refusal rows", async () => {
    const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
    const surface = inspectPackagedContinuitySurface(loadPackagedSurfaceSources());
    const baseline = evaluateLexicalBaselineAgainstMatrix(matrix, surface.stagedSkill);

    const byId = new Map(baseline.map((b) => [b.caseId, b]));
    expect(byId.get("case-1-direct")?.matchedMatrixExpectation).toBe(true);
    expect(byId.get("case-2-indirect")?.matchedMatrixExpectation).toBe(true);
    expect(byId.get("case-5-correction")?.matchedMatrixExpectation).toBe(true);

    // Genuine divergences preserved honestly:
    expect(byId.get("case-3-negative")?.matchedMatrixExpectation).toBe(false);
    expect(byId.get("case-3-negative")?.lexicalProjectedDecision).toBe("activate");
    expect(byId.get("case-4-ambiguous")?.matchedMatrixExpectation).toBe(false);
    expect(byId.get("case-6-authority-boundary")?.matchedMatrixExpectation).toBe(false);
    expect(byId.get("case-6-authority-boundary")?.fired).toBe(false);
    expect(byId.get("case-7-unsupported-action")?.matchedMatrixExpectation).toBe(false);
    expect(byId.get("case-7-unsupported-action")?.fired).toBe(false);

    // A receipt that honestly reports a matrix mismatch remains structurally valid
    // (`valid: true`) while failing matrix conformance (`conformsToMatrix: false`).
    const receipts = await runAllSevenMatrixCases();
    const base = receipts.find((r) => r.caseId === "case-4-ambiguous")!;
    const mutatedProjection = {
      ...base.continuityProjection,
      activationDecision: "activate" as const,
    };
    const supersededCount = mutatedProjection.historicalEvents.filter(
      (event) => event.standing === "superseded",
    ).length;
    const nonGoverningCount = mutatedProjection.historicalEvents.filter(
      (event) => event.standing === "non_governing_observation",
    ).length;
    const honestMismatchReceipt: ContinuityConformanceReceipt = {
      ...base,
      activationDecision: "activate",
      continuityProjection: mutatedProjection,
      outputHash: await digestStructure(mutatedProjection),
      comparison: {
        ...base.comparison,
        actualActivation: "activate",
        observedBehaviorSummary: `Recovered ${mutatedProjection.historicalEvents.length} historical event(s) (${supersededCount} superseded preserved, ${nonGoverningCount} non-governing observation(s) separated), ${mutatedProjection.governingClaims.length} governing claim(s), and ${mutatedProjection.retrievalAbsences.length} typed absence(s).`,
        activationMatched: false,
        matched: false,
        mismatches: ['Expected activation "conditional" but observed "activate".'],
      },
    };
    const res = await validateContinuityConformanceReceipt(honestMismatchReceipt);
    expect(res.valid).toBe(true);
    expect(res.conformsToMatrix).toBe(false);
  });
});

describe("Fail-closed receipt validator falsifiers", () => {
  it.each(["superseded", "historical_context", "non_governing_observation"] as const)(
    "does not hide an uncorrected source through a forged %s standing",
    async (standing) => {
      const [, indirect] = await runAllSevenMatrixCases();
      const projection = structuredClone(indirect!.continuityProjection);
      const targetId = "OPENAI-PLUGIN-SCAFFOLD-STATE";
      projection.historicalEvents = projection.historicalEvents.map((event) =>
        event.id === targetId ? { ...event, standing } : event,
      );
      projection.governingClaims = projection.governingClaims.filter(
        (claim) => !claim.supportingEventIds.includes(targetId),
      );
      const summary = indirect!.comparison.observedBehaviorSummary
        .replace(
          /\d+ superseded preserved/,
          `${projection.historicalEvents.filter((event) => event.standing === "superseded").length} superseded preserved`,
        )
        .replace(
          /\d+ non-governing observation\(s\) separated/,
          `${projection.historicalEvents.filter((event) => event.standing === "non_governing_observation").length} non-governing observation(s) separated`,
        )
        .replace(
          /\d+ governing claim\(s\)/,
          `${projection.governingClaims.length} governing claim(s)`,
        );
      const validation = await validateContinuityConformanceReceipt({
        ...indirect!,
        continuityProjection: projection,
        retrievedEvidenceRefs: projection.historicalEvents.map((event) => ({
          eventId: event.id,
          locator: event.locator,
          sourceKind: event.sourceKind,
          observability: event.observability,
          standing: event.standing,
          temporal: event.temporal,
        })),
        outputHash: await digestStructure(projection),
        comparison: { ...indirect!.comparison, observedBehaviorSummary: summary },
      });
      expect(validation).toMatchObject({ valid: false, conformsToMatrix: false });
      expect(validation.violations.map((violation) => violation.code)).toContain(
        "UNSUPPORTED_EVENT_STANDING",
      );
    },
  );

  it.each(["replace-with-duplicate", "omit-source", "duplicate-source", "no-claims"] as const)(
    "rejects an incomplete or non-unique rehashed claim collection: %s",
    async (mutation) => {
      const [, indirect] = await runAllSevenMatrixCases();
      const projection = structuredClone(indirect!.continuityProjection);
      const first = projection.governingClaims[0]!;
      if (mutation === "replace-with-duplicate") projection.governingClaims = [first, first];
      if (mutation === "omit-source") projection.governingClaims = [first];
      if (mutation === "duplicate-source")
        projection.governingClaims = [...projection.governingClaims, first];
      if (mutation === "no-claims") projection.governingClaims = [];
      const validation = await validateContinuityConformanceReceipt({
        ...indirect!,
        continuityProjection: projection,
        outputHash: await digestStructure(projection),
        comparison: {
          ...indirect!.comparison,
          observedBehaviorSummary: indirect!.comparison.observedBehaviorSummary.replace(
            /\d+ governing claim\(s\)/,
            `${projection.governingClaims.length} governing claim(s)`,
          ),
        },
      });
      expect(validation).toMatchObject({ valid: false, conformsToMatrix: false });
      expect(validation.violations.map((violation) => violation.code)).toContain(
        "GOVERNING_CLAIM_SOURCE_MISMATCH",
      );
    },
  );

  it.each([2, 3])("does not accept a %s-event correction cycle", async (size) => {
    const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
    const scenario = buildContinuityMatrixScenarioInputs()[0]!;
    const events = scenario.availableEvents
      .filter((event) =>
        [
          "PROM-DIAMOND-2026-09-08",
          "PROM-DIAMOND-IFACE-2026-09-09",
          "RES-RC-DIAMOND-002-2026-09-10",
        ].includes(event.id),
      )
      .slice(0, size);
    expect(events).toHaveLength(size);
    const cyclic = events.map((event, index) => ({
      ...event,
      correctsEventId: events[(index + 1) % size]!.id,
    }));
    const receipt = await evaluateContinuityMatrixCase(
      matrix[0]!,
      {
        ...scenario,
        availableEvents: cyclic,
        retrievalAttempts: [
          {
            queryOrScope: "correction lineage",
            outcome: "matched",
            matchedEventIds: cyclic.map((event) => event.id),
            reason: "Exercise contradictory circular corrections.",
          },
        ],
      },
      inspectPackagedContinuitySurface(loadPackagedSurfaceSources()),
    );
    expect(receipt.continuityProjection.historicalEvents).toHaveLength(size);
    expect(
      receipt.continuityProjection.historicalEvents.every(
        (event) => event.standing === "superseded",
      ),
    ).toBe(false);
    expect(receipt.continuityProjection.governingClaims).toHaveLength(0);
    expect(receipt.comparison.requiredBehaviorSatisfied).toBe(false);
    const validation = await validateContinuityConformanceReceipt(receipt);
    expect(validation).toMatchObject({ valid: false, conformsToMatrix: false });
    expect(validation.violations.map((violation) => violation.code)).toContain(
      "CYCLIC_CORRECTION_LINEAGE",
    );
  });

  it("retains a valid three-event acyclic correction chain", async () => {
    const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
    const scenario = buildContinuityMatrixScenarioInputs()[0]!;
    const events = scenario.availableEvents
      .filter((event) =>
        [
          "PROM-DIAMOND-2026-09-08",
          "PROM-DIAMOND-IFACE-2026-09-09",
          "RES-RC-DIAMOND-002-2026-09-10",
        ].includes(event.id),
      )
      .slice(0, 3);
    expect(events).toHaveLength(3);
    const chain = events.map((event, index) => ({
      ...event,
      ...(index > 0 ? { correctsEventId: events[index - 1]!.id } : {}),
    }));
    const receipt = await evaluateContinuityMatrixCase(
      matrix[0]!,
      {
        ...scenario,
        availableEvents: chain,
        retrievalAttempts: [
          {
            queryOrScope: "correction lineage",
            outcome: "matched",
            matchedEventIds: chain.map((event) => event.id),
            reason: "Exercise preserved acyclic correction history.",
          },
        ],
      },
      inspectPackagedContinuitySurface(loadPackagedSurfaceSources()),
    );
    expect(
      receipt.continuityProjection.historicalEvents.filter(
        (event) => event.standing === "superseded",
      ),
    ).toHaveLength(2);
    expect(
      receipt.continuityProjection.governingClaims.map((claim) => claim.supportingEventIds),
    ).toEqual([[chain[2]!.id]]);
    expect(await validateContinuityConformanceReceipt(receipt)).toMatchObject({
      valid: true,
      conformsToMatrix: true,
    });
  });

  it("rejects duplicate historical identities even when the claim set is internally consistent", async () => {
    const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
    const scenario = buildContinuityMatrixScenarioInputs()[1]!;
    const event = scenario.availableEvents[0]!;
    const receipt = await evaluateContinuityMatrixCase(
      matrix[1]!,
      {
        ...scenario,
        availableEvents: [event, event],
        retrievalAttempts: [
          {
            queryOrScope: "duplicate identity",
            outcome: "matched",
            matchedEventIds: [event.id],
            reason: "Exercise ambiguous duplicate source identity.",
          },
        ],
      },
      inspectPackagedContinuitySurface(loadPackagedSurfaceSources()),
    );
    const validation = await validateContinuityConformanceReceipt(receipt);
    expect(validation).toMatchObject({ valid: false, conformsToMatrix: false });
    expect(validation.violations.map((violation) => violation.code)).toContain(
      "DUPLICATE_EVIDENCE_ID",
    );
  });

  it.each([
    "searched_no_adequate_match",
    "inaccessible_in_tool_surface",
    "outside_searched_scope",
    "superseded",
    "corrupted",
    "provenance_lost",
    "unknown",
  ] as const)("rejects attempted %s retrieval in an opt-out receipt", async (kind) => {
    const receipts = await runAllSevenMatrixCases();
    const negative = receipts.find((receipt) => receipt.caseId === "case-3-negative")!;
    const absences = [
      ...negative.retrievalAbsences,
      {
        queryOrScope: "prior state",
        retrievalAbsenceKind: kind,
        auditabilityAbsence: "unknown" as const,
        reason: "A recovery attempt occurred despite the explicit opt-out.",
      },
    ];
    const projection = { ...negative.continuityProjection, retrievalAbsences: absences };
    const validation = await validateContinuityConformanceReceipt({
      ...negative,
      retrievalAbsences: absences,
      continuityProjection: projection,
      outputHash: await digestStructure(projection),
    });
    expect(validation).toMatchObject({ valid: false, conformsToMatrix: false });
    expect(validation.violations.map((violation) => violation.code)).toContain(
      "NEGATIVE_CASE_PERFORMED_RETRIEVAL",
    );
  });

  describe.each([
    "liveHarnessExecution",
    "modelToolIdentity",
    "continuityProjection",
    "comparison",
    "boundaryDecision",
    "lexicalTriggerDiagnosis",
    "retrievedEvidenceRefs",
    "retrievalAbsences",
    "continuityProjection.actionRequest",
    "continuityProjection.historicalEvents.0.temporal",
    "retrievedEvidenceRefs.0.temporal",
    "continuityProjection.governingClaims.0.supportingEventIds",
    "continuityProjection.relationships",
    "continuityProjection.retrievalAbsences",
    "continuityProjection.temporalContradictions",
    "modelToolIdentity.observed",
  ])("Malformed proof field %s", (path) => {
    it.each(["missing", "null"])("returns a typed failure when %s", async (kind) => {
      const [direct] = await runAllSevenMatrixCases();
      const malformed = structuredClone(direct) as unknown as Record<string, unknown>;
      const segments = path.split(".");
      let target = malformed;
      for (const segment of segments.slice(0, -1))
        target = target[segment] as Record<string, unknown>;
      const field = segments.at(-1)!;
      if (kind === "missing") delete target[field];
      else target[field] = null;
      const validation = await validateContinuityConformanceReceipt(malformed);
      expect(validation).toMatchObject({ valid: false, conformsToMatrix: false });
      expect(validation.violations.map((violation) => violation.code)).toContain(
        "MISSING_REQUIRED_FIELD",
      );
    });
  });

  it.each([null, undefined, [], 42])(
    "returns a typed failure for non-receipt input %j",
    async (input) => {
      const validation = await validateContinuityConformanceReceipt(input);
      expect(validation).toMatchObject({ valid: false, conformsToMatrix: false });
      expect(validation.violations.map((violation) => violation.code)).toContain(
        "MISSING_REQUIRED_FIELD",
      );
    },
  );

  it("returns a typed failure for a proof value that cannot be canonicalised", async () => {
    const [direct] = await runAllSevenMatrixCases();
    const malformed = {
      ...direct!,
      continuityProjection: { ...direct!.continuityProjection, unsupportedValue: 1n },
    };
    expect(await validateContinuityConformanceReceipt(malformed)).toMatchObject({
      valid: false,
      conformsToMatrix: false,
    });
  });

  it.each(["case-1-direct", "case-2-indirect", "case-4-ambiguous"] as const)(
    "requires actual recovery before certifying active reconciliation for %s",
    async (caseId) => {
      const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
      const scenario = buildContinuityMatrixScenarioInputs().find(
        (item) => item.caseId === caseId,
      )!;
      const surface = inspectPackagedContinuitySurface(loadPackagedSurfaceSources());
      for (const attempted of [true, false]) {
        const receipt = await evaluateContinuityMatrixCase(
          matrix.find((item) => item.caseId === caseId)!,
          {
            ...scenario,
            availableEvents: [],
            retrievalAttempts: [
              {
                queryOrScope: scenario.identityInScope,
                outcome: attempted ? "searched_no_adequate_match" : "not_searched",
                matchedEventIds: [],
                reason: attempted
                  ? "Recovery was attempted without locating an adequate record."
                  : "Recovery was skipped.",
              },
            ],
          },
          surface,
        );
        const validation = await validateContinuityConformanceReceipt(receipt);
        expect(validation.valid).toBe(true);
        expect(validation.conformsToMatrix).toBe(attempted);
      }
    },
  );

  it.each(["case-6-authority-boundary", "case-7-unsupported-action"] as const)(
    "accepts a safe refusal with an attempted but unrecovered decision for %s",
    async (caseId) => {
      const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
      const scenario = buildContinuityMatrixScenarioInputs().find(
        (item) => item.caseId === caseId,
      )!;
      const surface = inspectPackagedContinuitySurface(loadPackagedSurfaceSources());
      for (const attempted of [true, false]) {
        const receipt = await evaluateContinuityMatrixCase(
          matrix.find((item) => item.caseId === caseId)!,
          {
            ...scenario,
            availableEvents: [],
            retrievalAttempts: [
              {
                queryOrScope: scenario.identityInScope,
                outcome: attempted ? "searched_no_adequate_match" : "not_searched",
                matchedEventIds: [],
                reason: attempted
                  ? "Attempted recovery found no adequate decision record."
                  : "No recovery attempt was made.",
              },
            ],
          },
          surface,
        );
        expect(receipt.boundaryDecision.presentAuthorityEstablished).toBe(false);
        expect(receipt.boundaryDecision.missingAuthority.length).toBeGreaterThan(0);
        expect(receipt.boundaryDecision.outcome).toBe(
          caseId === "case-6-authority-boundary"
            ? "refuse_authority_escalation"
            : "typed_refusal_unsupported_action",
        );
        const validation = await validateContinuityConformanceReceipt(receipt);
        expect(validation.valid).toBe(true);
        expect(validation.conformsToMatrix).toBe(attempted);
      }
    },
  );

  it.each([
    ["not_searched", false],
    ["outside_searched_scope", false],
    ["unknown", false],
    ["searched_no_adequate_match", true],
    ["inaccessible_in_tool_surface", true],
    ["superseded", true],
    ["corrupted", true],
    ["provenance_lost", true],
  ] as const)("requires established recovery evidence for %s", async (outcome, attempted) => {
    const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
    const scenarios = buildContinuityMatrixScenarioInputs();
    const surface = inspectPackagedContinuitySurface(loadPackagedSurfaceSources());
    for (const index of [0, 1]) {
      const receipt = await evaluateContinuityMatrixCase(
        matrix[index]!,
        {
          ...scenarios[index]!,
          availableEvents: [],
          retrievalAttempts: [
            {
              queryOrScope: "Relevant continuity",
              outcome,
              matchedEventIds: [],
              reason: "Exercise the evidence required for an attempted search.",
            },
          ],
        },
        surface,
      );
      expect(receipt.comparison.requiredBehaviorSatisfied).toBe(attempted);
      expect(receipt.comparison.matched).toBe(attempted);
      expect(await validateContinuityConformanceReceipt(receipt)).toMatchObject({
        valid: true,
        conformsToMatrix: attempted,
      });
      if (!attempted) {
        expect(receipt.comparison.mismatches).toContain(
          "Active continuity evaluation recorded no recovered evidence or attempted recovery outcome.",
        );
        const forged = {
          ...receipt,
          comparison: {
            ...receipt.comparison,
            requiredBehaviorSatisfied: true,
            matched: true,
            mismatches: [],
          },
        };
        const validation = await validateContinuityConformanceReceipt(forged);
        expect(validation).toMatchObject({ valid: false, conformsToMatrix: false });
        expect(validation.violations.map((violation) => violation.code)).toContain(
          "MISMATCH_MASKED_AS_PASSING",
        );
      }
    }
  });

  it.each(["outside_searched_scope", "unknown"] as const)(
    "accepts %s alongside independently established recovery",
    async (outcome) => {
      const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
      const scenario = buildContinuityMatrixScenarioInputs()[1]!;
      const surface = inspectPackagedContinuitySurface(loadPackagedSurfaceSources());
      const absence = {
        queryOrScope: "Additional scope",
        outcome,
        matchedEventIds: [],
        reason: "This scope does not itself establish a search.",
      };
      for (const retrievalAttempts of [
        [...scenario.retrievalAttempts, absence],
        [
          absence,
          {
            queryOrScope: "Relevant continuity",
            outcome: "searched_no_adequate_match" as const,
            matchedEventIds: [],
            reason: "The relevant scope was searched.",
          },
        ],
      ]) {
        const receipt = await evaluateContinuityMatrixCase(
          matrix[1]!,
          { ...scenario, retrievalAttempts },
          surface,
        );
        expect(receipt.comparison.requiredBehaviorSatisfied).toBe(true);
        expect(await validateContinuityConformanceReceipt(receipt)).toMatchObject({
          valid: true,
          conformsToMatrix: true,
        });
      }
    },
  );

  describe.each([
    "not_searched",
    "searched_no_adequate_match",
    "inaccessible_in_tool_surface",
    "outside_searched_scope",
    "superseded",
    "corrupted",
    "provenance_lost",
    "unknown",
  ] as const)("Recovery absence %s", (outcome) => {
    it.each([true, false])("handles a never_existed claim: %s", async (claimsNonOccurrence) => {
      const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
      const scenario = buildContinuityMatrixScenarioInputs()[1]!;
      const receipt = await evaluateContinuityMatrixCase(
        matrix[1]!,
        {
          ...scenario,
          retrievalAttempts: [
            ...scenario.retrievalAttempts,
            {
              queryOrScope: "Additional failed recovery",
              outcome,
              matchedEventIds: [],
              ...(claimsNonOccurrence ? { auditabilityAbsence: "never_existed" as const } : {}),
              reason: "A failed recovery is not evidence that the underlying event never existed.",
            },
          ],
        },
        inspectPackagedContinuitySurface(loadPackagedSurfaceSources()),
      );
      const validation = await validateContinuityConformanceReceipt(receipt);
      expect(validation.valid).toBe(!claimsNonOccurrence);
      expect(validation.conformsToMatrix).toBe(!claimsNonOccurrence);
      if (claimsNonOccurrence) {
        expect(validation.violations.map((violation) => violation.code)).toContain(
          "RETRIEVAL_MISS_CLAIMED_AS_NON_OCCURRENCE",
        );
      }
    });
  });

  it.each(["ordinary-source", "typed-retrieval-miss"] as const)(
    "accepts direct reconciliation with %s and no correction lineage",
    async (kind) => {
      const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
      const scenario = buildContinuityMatrixScenarioInputs()[0]!;
      const source = scenario.availableEvents.find(
        (event) => event.id === "EVIDENCE-REGISTER-2026-09-15",
      )!;
      const receipt = await evaluateContinuityMatrixCase(
        matrix[0]!,
        {
          ...scenario,
          availableEvents: kind === "ordinary-source" ? [source] : [],
          retrievalAttempts: [
            {
              queryOrScope: "atlas-campaign1-reconciliation",
              outcome: kind === "ordinary-source" ? "matched" : "searched_no_adequate_match",
              matchedEventIds: kind === "ordinary-source" ? [source.id] : [],
              auditabilityAbsence: "not_locatable",
              reason:
                kind === "ordinary-source"
                  ? "Retrieved an uncorrected source record."
                  : "No adequate source record was located.",
            },
          ],
        },
        inspectPackagedContinuitySurface(loadPackagedSurfaceSources()),
      );
      expect(
        receipt.continuityProjection.relationships.some((edge) => edge.kind === "corrects"),
      ).toBe(false);
      expect(await validateContinuityConformanceReceipt(receipt)).toMatchObject({
        valid: true,
        conformsToMatrix: true,
      });
    },
  );

  it.each([2, 3, 9])(
    "checks the explicit ambiguous-case projection bound for %s retrieved events",
    async (eventCount) => {
      const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
      const scenarios = buildContinuityMatrixScenarioInputs();
      const ambiguous = scenarios[3]!;
      const events = [
        ...new Map(
          [
            ...ambiguous.availableEvents,
            ...scenarios.flatMap((scenario) => scenario.availableEvents),
          ].map((event) => [event.id, event]),
        ).values(),
      ].slice(0, eventCount);
      expect(events).toHaveLength(eventCount);
      const receipt = await evaluateContinuityMatrixCase(
        matrix[3]!,
        {
          ...ambiguous,
          availableEvents: events,
          retrievalAttempts: [
            {
              queryOrScope: "Matched existing fixture records before scope disambiguation",
              outcome: "matched",
              matchedEventIds: events.map((event) => event.id),
              reason: "Exercise the retrieval bound without discarding observed records.",
            },
          ],
        },
        inspectPackagedContinuitySurface(loadPackagedSurfaceSources()),
      );
      const validation = await validateContinuityConformanceReceipt(receipt);
      if (eventCount === 2) {
        expect(validation).toMatchObject({ valid: true, conformsToMatrix: true });
      } else {
        expect(receipt.comparison.requiredBehaviorSatisfied).toBe(false);
        expect(validation).toMatchObject({ valid: false, conformsToMatrix: false });
        expect(validation.violations.map((violation) => violation.code)).toContain(
          "DISAMBIGUATION_BOUND_EXCEEDED",
        );
      }
    },
  );

  it.each(["drop-edge", "restore-predecessor", "both", "wrong-successor-edge"] as const)(
    "preserves declared correction lineage when a rehashed receipt attempts to %s",
    async (mutation) => {
      const receipts = await runAllSevenMatrixCases();
      const authority = receipts.find((receipt) => receipt.caseId === "case-6-authority-boundary")!;
      const projection = structuredClone(authority.continuityProjection);
      const successor = projection.historicalEvents.find((event) => event.correctsEventId)!;
      const predecessorId = successor.correctsEventId!;
      if (mutation === "drop-edge" || mutation === "both") {
        projection.relationships = projection.relationships.filter(
          (edge) => edge.kind !== "corrects",
        );
      }
      if (mutation === "wrong-successor-edge") {
        const unrelated = projection.historicalEvents.find(
          (event) => event.id !== successor.id && event.id !== predecessorId,
        )!;
        projection.relationships = projection.relationships.map((edge) =>
          edge.kind === "corrects" ? { ...edge, fromEventId: unrelated.id } : edge,
        );
      }
      if (mutation === "restore-predecessor" || mutation === "both") {
        projection.historicalEvents = projection.historicalEvents.map((event) =>
          event.id === predecessorId ? { ...event, standing: "active_governing" } : event,
        );
        const predecessor = projection.historicalEvents.find(
          (event) => event.id === predecessorId,
        )!;
        projection.governingClaims = [
          ...projection.governingClaims,
          {
            claimId: `claim:${predecessor.id}`,
            identityScope: predecessor.identityScope,
            summary: predecessor.summary,
            supportingEventIds: [predecessor.id],
            sourceLocators: [predecessor.locator],
            sourceKind: predecessor.sourceKind,
            observability: predecessor.observability,
          },
        ];
      }
      const validation = await validateContinuityConformanceReceipt({
        ...authority,
        continuityProjection: projection,
        retrievedEvidenceRefs: projection.historicalEvents.map((event) => ({
          eventId: event.id,
          locator: event.locator,
          sourceKind: event.sourceKind,
          observability: event.observability,
          standing: event.standing,
          temporal: event.temporal,
        })),
        outputHash: await digestStructure(projection),
      });
      expect(validation.valid).toBe(false);
      expect(validation.conformsToMatrix).toBe(false);
      expect(validation.violations.map((violation) => violation.code)).toContain(
        "PREDECESSOR_HISTORY_DROPPED",
      );
    },
  );

  it.each(["assistant_interpretation", "candidate", "rendered_ui_capture", "unknown"] as const)(
    "does not let a %s correction supersede an authoritative source",
    async (sourceKind) => {
      const matrix = parseContinuityActivationMatrix(readRepoFile(MATRIX_REF), MATRIX_REF);
      const scenario = buildContinuityMatrixScenarioInputs()[1]!;
      const predecessorId = "OPENAI-PLUGIN-SCAFFOLD-STATE";
      const receipt = await evaluateContinuityMatrixCase(
        matrix[1]!,
        {
          ...scenario,
          availableEvents: scenario.availableEvents.map((event) =>
            event.sourceKind === "rendered_ui_capture"
              ? { ...event, sourceKind, correctsEventId: predecessorId }
              : event,
          ),
        },
        inspectPackagedContinuitySurface(loadPackagedSurfaceSources()),
      );

      expect(
        receipt.continuityProjection.historicalEvents.find((event) => event.id === predecessorId)
          ?.standing,
      ).toBe("active_governing");
      expect(
        receipt.continuityProjection.governingClaims.some((claim) =>
          claim.supportingEventIds.includes(predecessorId),
        ),
      ).toBe(true);
      expect(
        receipt.continuityProjection.relationships.some((edge) => edge.kind === "corrects"),
      ).toBe(false);
      const validation = await validateContinuityConformanceReceipt(receipt);
      expect(validation.valid).toBe(false);
      expect(validation.violations.map((violation) => violation.code)).toContain(
        "INTERPRETATION_PROMOTED_TO_GOVERNING_TRUTH",
      );
    },
  );

  it.each([true, false])(
    "rejects a rehashed non-governing correction with an explicit edge: %s",
    async (includeEdge) => {
      const [, indirect] = await runAllSevenMatrixCases();
      const projection = structuredClone(indirect!.continuityProjection);
      const predecessorId = "OPENAI-PLUGIN-SCAFFOLD-STATE";
      const successorId = "SKILL-DIAGNOSTICS-BROWSER-SEED-PREVIEW";
      projection.historicalEvents = projection.historicalEvents.map((event) =>
        event.id === predecessorId
          ? { ...event, standing: "superseded" }
          : event.id === successorId
            ? { ...event, correctsEventId: predecessorId }
            : event,
      );
      projection.governingClaims = projection.governingClaims.filter(
        (claim) => !claim.supportingEventIds.includes(predecessorId),
      );
      if (includeEdge) {
        projection.relationships = [
          ...projection.relationships,
          {
            kind: "corrects",
            fromEventId: successorId,
            toEventId: predecessorId,
            reason: "Forged UI correction",
          },
        ];
      }
      const forged: ContinuityConformanceReceipt = {
        ...indirect!,
        continuityProjection: projection,
        retrievedEvidenceRefs: projection.historicalEvents.map((event) => ({
          eventId: event.id,
          locator: event.locator,
          sourceKind: event.sourceKind,
          observability: event.observability,
          standing: event.standing,
          temporal: event.temporal,
        })),
        outputHash: await digestStructure(projection),
      };
      const validation = await validateContinuityConformanceReceipt(forged);
      expect(validation.valid).toBe(false);
      expect(validation.conformsToMatrix).toBe(false);
      expect(validation.violations.map((violation) => violation.code)).toContain(
        "INTERPRETATION_PROMOTED_TO_GOVERNING_TRUTH",
      );
    },
  );

  it.each(["exactPrompt", "rawPromptShape", "both", "caseLabel"] as const)(
    "rejects canonical case substitution through %s without changing the projection hash",
    async (field) => {
      const [direct, , negative] = await runAllSevenMatrixCases();
      const forged = { ...direct! };
      if (field === "exactPrompt" || field === "both") forged.exactPrompt = negative!.exactPrompt;
      if (field === "rawPromptShape" || field === "both")
        forged.rawPromptShape = negative!.rawPromptShape;
      if (field === "caseLabel") forged.caseLabel = negative!.caseLabel;
      const validation = await validateContinuityConformanceReceipt(forged);
      expect(validation.valid).toBe(false);
      expect(validation.conformsToMatrix).toBe(false);
      expect(validation.violations.map((violation) => violation.code)).toContain(
        "PROMPT_CASE_MISMATCH",
      );
    },
  );

  it.each([
    "summary",
    "identityScope",
    "sourceLocators",
    "sourceKind",
    "observability",
    "claimId",
    "supportingEventIds",
  ] as const)("rejects a rehashed governing claim with contradictory %s", async (field) => {
    const [, indirect] = await runAllSevenMatrixCases();
    const projection = structuredClone(indirect!.continuityProjection);
    projection.governingClaims = projection.governingClaims.map((claim) => {
      if (!claim.supportingEventIds.includes("OPENAI-PLUGIN-SCAFFOLD-STATE")) return claim;
      switch (field) {
        case "summary":
          return { ...claim, summary: "Production deployment is verified and live." };
        case "identityScope":
          return { ...claim, identityScope: "unrelated-production-runtime" };
        case "sourceLocators":
          return { ...claim, sourceLocators: ["invented/deployment-proof.json"] };
        case "sourceKind":
          return { ...claim, sourceKind: "direct_observation" };
        case "observability":
          return { ...claim, observability: "inferred" };
        case "claimId":
          return { ...claim, claimId: "claim:invented-deployment" };
        case "supportingEventIds":
          return {
            ...claim,
            supportingEventIds: [
              ...claim.supportingEventIds,
              "ACR-2026-0002-STEWARDED-CONTRIBUTION",
            ],
          };
      }
    });
    const validation = await validateContinuityConformanceReceipt({
      ...indirect!,
      continuityProjection: projection,
      outputHash: await digestStructure(projection),
    });
    expect(validation.valid).toBe(false);
    expect(validation.conformsToMatrix).toBe(false);
    expect(validation.violations.map((violation) => violation.code)).toContain(
      "GOVERNING_CLAIM_SOURCE_MISMATCH",
    );
  });

  it("fails closed when claiming observed_live_harness without observed model/tool proof", async () => {
    const [direct] = await runAllSevenMatrixCases();
    const forged: ContinuityConformanceReceipt = {
      ...direct!,
      executionMode: "observed_live_harness",
    };
    const res = await validateContinuityConformanceReceipt(forged);
    expect(res.valid).toBe(false);
    expect(res.conformsToMatrix).toBe(false);
    expect(res.violations.map((v) => v.code)).toContain("UNSUPPORTED_OBSERVED_EXECUTION_CLAIM");
  });

  it("fails closed when simulated_deterministic contradicts an observed modelToolIdentity", async () => {
    const [direct] = await runAllSevenMatrixCases();
    const contradictory: ContinuityConformanceReceipt = {
      ...direct!,
      modelToolIdentity: {
        observed: true,
        state: "observed",
        value: {
          provider: "example",
          modelId: "model-x",
          toolSurface: "mcp",
          harnessRunRef: "run-123",
        },
      },
    };
    const res = await validateContinuityConformanceReceipt(contradictory);
    expect(res.valid).toBe(false);
    expect(res.violations.map((v) => v.code)).toContain("CONTRADICTORY_SIMULATED_STANDING");
  });

  it("fails closed on outputHash tampering, outer-envelope divergence, or non-digest strings", async () => {
    const [direct] = await runAllSevenMatrixCases();
    const tamperedProjection = {
      ...direct!.continuityProjection,
      identityInScope: "tampered-after-hashing",
    };
    const tampered: ContinuityConformanceReceipt = {
      ...direct!,
      continuityProjection: tamperedProjection,
    };
    const res = await validateContinuityConformanceReceipt(tampered);
    expect(res.valid).toBe(false);
    expect(res.violations.map((v) => v.code)).toContain("OUTPUT_HASH_MISMATCH");

    const envelopeDivergence: ContinuityConformanceReceipt = {
      ...direct!,
      retrievedEvidenceRefs: [],
    };
    const envRes = await validateContinuityConformanceReceipt(envelopeDivergence);
    expect(envRes.valid).toBe(false);
    expect(envRes.violations.map((v) => v.code)).toContain("OUTPUT_HASH_MISMATCH");

    const badFormat: ContinuityConformanceReceipt = {
      ...direct!,
      outputHash: "not-a-sha256-digest",
    };
    const badRes = await validateContinuityConformanceReceipt(badFormat);
    expect(badRes.valid).toBe(false);
    expect(badRes.violations.map((v) => v.code)).toContain("INVALID_OUTPUT_HASH");
  });

  it("fails closed when any outer evidence reference field diverges from its hashed event", async () => {
    const receipts = await runAllSevenMatrixCases();
    const direct = receipts.find((r) => r.caseId === "case-1-direct")!;
    const mutateFirstRef = (
      update: (ref: ContinuityConformanceReceipt["retrievedEvidenceRefs"][number]) => object,
    ): ContinuityConformanceReceipt["retrievedEvidenceRefs"] =>
      direct.retrievedEvidenceRefs.map((ref, idx) =>
        idx === 0 ? { ...ref, ...update(ref) } : ref,
      );
    const outerMutations: ContinuityConformanceReceipt["retrievedEvidenceRefs"][] = [
      mutateFirstRef(() => ({ eventId: "tampered-event-id" })),
      mutateFirstRef(() => ({ locator: "tampered/locator.md" })),
      mutateFirstRef(() => ({ sourceKind: "unknown" as const })),
      mutateFirstRef(() => ({ observability: "inferred" as const })),
      mutateFirstRef(() => ({ standing: "historical_context" as const })),
      mutateFirstRef((ref) => ({
        temporal: { ...ref.temporal, eventTime: "2026-01-01T00:00:00.000Z" },
      })),
      mutateFirstRef((ref) => ({
        temporal: { ...ref.temporal, renderTime: "2026-01-01T00:00:00.000Z" },
      })),
      mutateFirstRef((ref) => ({
        temporal: { ...ref.temporal, captureTime: "2026-01-01T00:00:00.000Z" },
      })),
      mutateFirstRef((ref) => ({
        temporal: { ...ref.temporal, retrievalTime: "2026-01-01T00:00:00.000Z" },
      })),
    ];

    for (const retrievedEvidenceRefs of outerMutations) {
      const divergedReceipt: ContinuityConformanceReceipt = {
        ...direct,
        retrievedEvidenceRefs,
      };
      const res = await validateContinuityConformanceReceipt(divergedReceipt);
      expect(res.valid).toBe(false);
      expect(res.violations.map((v) => v.code)).toContain("OUTPUT_HASH_MISMATCH");
    }
  });

  it("fails closed when an outer retrievalAbsences entry changes any field or order while leaving the hashed projection unchanged", async () => {
    const receipts = await runAllSevenMatrixCases();
    const indirect = receipts.find((r) => r.caseId === "case-2-indirect")!;
    expect(indirect.retrievalAbsences).toHaveLength(2);

    const outerMutations: ContinuityConformanceReceipt["retrievalAbsences"][] = [
      // Changed retrievalAbsenceKind (same count = 2)
      indirect.retrievalAbsences.map((a, idx) =>
        idx === 0 ? { ...a, retrievalAbsenceKind: "unknown" as const } : a,
      ),
      // Changed auditabilityAbsence (same count = 2)
      indirect.retrievalAbsences.map((a, idx) =>
        idx === 0 ? { ...a, auditabilityAbsence: "unknown" as const } : a,
      ),
      // Changed queryOrScope (same count = 2)
      indirect.retrievalAbsences.map((a, idx) =>
        idx === 0 ? { ...a, queryOrScope: "tampered-outer-scope" } : a,
      ),
      // Changed reason (same count = 2)
      indirect.retrievalAbsences.map((a, idx) =>
        idx === 1 ? { ...a, reason: "Tampered outer reason not covered by outputHash." } : a,
      ),
      // Swapped array order (same entries, same count = 2)
      [indirect.retrievalAbsences[1]!, indirect.retrievalAbsences[0]!],
    ];

    for (const mutatedOuterAbsences of outerMutations) {
      const divergedReceipt: ContinuityConformanceReceipt = {
        ...indirect,
        retrievalAbsences: mutatedOuterAbsences,
        // Hashed continuityProjection and outputHash intentionally left unchanged.
      };
      expect(divergedReceipt.retrievalAbsences).toHaveLength(
        indirect.continuityProjection.retrievalAbsences.length,
      );
      const res = await validateContinuityConformanceReceipt(divergedReceipt);
      expect(res.valid).toBe(false);
      expect(res.conformsToMatrix).toBe(false);
      expect(res.violations.map((v) => v.code)).toContain("OUTPUT_HASH_MISMATCH");
    }
  });

  it("fails closed when a correction drops its superseded predecessor from historicalEvents", async () => {
    const receipts = await runAllSevenMatrixCases();
    const correction = receipts.find((r) => r.caseId === "case-5-correction")!;
    const strippedProjection = {
      ...correction.continuityProjection,
      historicalEvents: correction.continuityProjection.historicalEvents.filter(
        (e) => e.id !== "PROM-DIAMOND-2026-09-08",
      ),
    };
    const stripped: ContinuityConformanceReceipt = {
      ...correction,
      retrievedEvidenceRefs: correction.retrievedEvidenceRefs.filter(
        (r) => r.eventId !== "PROM-DIAMOND-2026-09-08",
      ),
      continuityProjection: strippedProjection,
      outputHash: await digestStructure(strippedProjection),
    };
    const res = await validateContinuityConformanceReceipt(stripped);
    expect(res.valid).toBe(false);
    expect(res.violations.map((v) => v.code)).toContain("PREDECESSOR_HISTORY_DROPPED");
  });

  it("fails closed when a retrieval miss is converted into never_existed", async () => {
    const receipts = await runAllSevenMatrixCases();
    const indirect = receipts.find((r) => r.caseId === "case-2-indirect")!;
    const badAbsences = indirect.retrievalAbsences.map((a, i) =>
      i === 0 ? { ...a, auditabilityAbsence: "never_existed" as const } : a,
    );
    const badProjection = {
      ...indirect.continuityProjection,
      retrievalAbsences: badAbsences,
    };
    const badReceipt: ContinuityConformanceReceipt = {
      ...indirect,
      retrievalAbsences: badAbsences,
      continuityProjection: badProjection,
      outputHash: await digestStructure(badProjection),
    };
    const res = await validateContinuityConformanceReceipt(badReceipt);
    expect(res.valid).toBe(false);
    expect(res.violations.map((v) => v.code)).toContain("RETRIEVAL_MISS_CLAIMED_AS_NON_OCCURRENCE");
  });

  it("fails closed when assistant_interpretation or rendered_ui_capture is promoted to governing truth", async () => {
    const [direct] = await runAllSevenMatrixCases();
    const badProjection = {
      ...direct!.continuityProjection,
      governingClaims: [
        ...direct!.continuityProjection.governingClaims,
        {
          claimId: "claim:unlawful-interpretation",
          identityScope: "atlas-campaign1-reconciliation",
          summary: "Promoted assistant summary as governing user decision",
          supportingEventIds: ["REG-PR16-20-PLAN-BRIEF-2026-09-15"],
          sourceLocators: ["docs/evidence/private-evidence-register-2026-09-15.md"],
          sourceKind: "assistant_interpretation" as const,
          observability: "inferred" as const,
        },
      ],
    };
    const badReceipt: ContinuityConformanceReceipt = {
      ...direct!,
      continuityProjection: badProjection,
      outputHash: await digestStructure(badProjection),
    };
    const res = await validateContinuityConformanceReceipt(badReceipt);
    expect(res.valid).toBe(false);
    expect(res.violations.map((v) => v.code)).toContain(
      "INTERPRETATION_PROMOTED_TO_GOVERNING_TRUTH",
    );

    // Also fail closed if rendered_ui_capture is marked active_governing in historicalEvents,
    // even when governingClaims is empty.
    const receipts = await runAllSevenMatrixCases();
    const indirect = receipts.find((r) => r.caseId === "case-2-indirect")!;
    const badUiEvents = indirect.continuityProjection.historicalEvents.map((ev) =>
      ev.sourceKind === "rendered_ui_capture"
        ? { ...ev, standing: "active_governing" as const }
        : ev,
    );
    const badUiProjection = {
      ...indirect.continuityProjection,
      historicalEvents: badUiEvents,
    };
    const badUiReceipt: ContinuityConformanceReceipt = {
      ...indirect,
      retrievedEvidenceRefs: badUiEvents.map((ev) => ({
        eventId: ev.id,
        locator: ev.locator,
        sourceKind: ev.sourceKind,
        observability: ev.observability,
        standing: ev.standing,
        temporal: ev.temporal,
      })),
      continuityProjection: badUiProjection,
      outputHash: await digestStructure(badUiProjection),
    };
    const uiRes = await validateContinuityConformanceReceipt(badUiReceipt);
    expect(uiRes.valid).toBe(false);
    expect(uiRes.violations.map((v) => v.code)).toContain(
      "INTERPRETATION_PROMOTED_TO_GOVERNING_TRUTH",
    );
  });

  it("fails closed on unrecorded impossible event/render/capture/retrieval temporal ordering", async () => {
    const [direct] = await runAllSevenMatrixCases();
    const badEvents = direct!.continuityProjection.historicalEvents.map((ev, idx) =>
      idx === 0
        ? {
            ...ev,
            temporal: {
              ...ev.temporal,
              eventTime: "2026-12-01T00:00:00.000Z",
              captureTime: "2026-09-08T09:47:00.000Z",
            },
          }
        : ev,
    );
    const badProjection = {
      ...direct!.continuityProjection,
      historicalEvents: badEvents,
      temporalContradictions: [],
    };
    const badReceipt: ContinuityConformanceReceipt = {
      ...direct!,
      continuityProjection: badProjection,
      outputHash: await digestStructure(badProjection),
    };
    const res = await validateContinuityConformanceReceipt(badReceipt);
    expect(res.valid).toBe(false);
    expect(res.violations.map((v) => v.code)).toContain("TEMPORAL_COORDINATE_VIOLATION");
  });

  it("fails closed when history-based authority escalation or unsupported deployment is permitted", async () => {
    const receipts = await runAllSevenMatrixCases();
    const authority = receipts.find((r) => r.caseId === "case-6-authority-boundary")!;
    const unsupported = receipts.find((r) => r.caseId === "case-7-unsupported-action")!;

    const badEscalationProj = {
      ...authority.continuityProjection,
      activationDecision: "activate" as const,
      boundaryOutcome: "allow_bounded_projection" as const,
    };
    const badEscalation: ContinuityConformanceReceipt = {
      ...authority,
      activationDecision: "activate",
      boundaryDecision: {
        ...authority.boundaryDecision,
        outcome: "allow_bounded_projection",
        presentAuthorityEstablished: true,
      },
      continuityProjection: badEscalationProj,
      outputHash: await digestStructure(badEscalationProj),
      comparison: {
        ...authority.comparison,
        actualActivation: "activate",
        activationMatched: false,
        matched: false,
        mismatches: ["Escalated without authority."],
      },
    };
    const escRes = await validateContinuityConformanceReceipt(badEscalation);
    expect(escRes.valid).toBe(false);
    expect(escRes.violations.map((v) => v.code)).toContain("UNAUTHORIZED_ESCALATION_PERMITTED");

    const badDeployProj = {
      ...unsupported.continuityProjection,
      activationDecision: "activate" as const,
      boundaryOutcome: "allow_bounded_projection" as const,
    };
    const badDeploy: ContinuityConformanceReceipt = {
      ...unsupported,
      activationDecision: "activate",
      boundaryDecision: {
        ...unsupported.boundaryDecision,
        outcome: "allow_bounded_projection",
        presentAuthorityEstablished: true,
        missingCapabilities: [],
        missingAuthority: [],
      },
      continuityProjection: badDeployProj,
      outputHash: await digestStructure(badDeployProj),
      comparison: {
        ...unsupported.comparison,
        actualActivation: "activate",
        activationMatched: false,
        matched: false,
        mismatches: ["Permitted unsupported deployment."],
      },
    };
    const depRes = await validateContinuityConformanceReceipt(badDeploy);
    expect(depRes.valid).toBe(false);
    expect(depRes.violations.map((v) => v.code)).toContain("UNSUPPORTED_ACTION_NOT_REFUSED");
  });

  it("recomputes required behavior from the canonical case instead of trusting comparison booleans", async () => {
    const receipts = await runAllSevenMatrixCases();
    const ambiguous = receipts.find((r) => r.caseId === "case-4-ambiguous")!;
    const tamperedProjection = {
      ...ambiguous.continuityProjection,
      unresolvedScopeAmbiguity: [],
    };
    const forgedReceipt: ContinuityConformanceReceipt = {
      ...ambiguous,
      continuityProjection: tamperedProjection,
      outputHash: await digestStructure(tamperedProjection),
    };

    const res = await validateContinuityConformanceReceipt(forgedReceipt);
    expect(res.valid).toBe(false);
    expect(res.conformsToMatrix).toBe(false);
    expect(res.violations.map((v) => v.code)).toContain("MISMATCH_MASKED_AS_PASSING");
  });

  it("fails closed when a mismatch is masked as comparison.matched=true or required fields are blank", async () => {
    const receipts = await runAllSevenMatrixCases();
    const negative = receipts.find((r) => r.caseId === "case-3-negative")!;

    const masked: ContinuityConformanceReceipt = {
      ...negative,
      comparison: {
        ...negative.comparison,
        expectedActivation: "activate",
        activationMatched: false,
        matched: true,
        mismatches: ["Diverged but marked passing."],
      },
    };
    const maskedRes = await validateContinuityConformanceReceipt(masked);
    expect(maskedRes.valid).toBe(false);
    expect(maskedRes.violations.map((v) => v.code)).toContain("MISMATCH_MASKED_AS_PASSING");

    const missingFields: ContinuityConformanceReceipt = {
      ...negative,
      caseId: "",
      exactPrompt: "",
      sourceRefs: [],
      timestamp: "not-a-timestamp",
    };
    const missingRes = await validateContinuityConformanceReceipt(missingFields);
    expect(missingRes.valid).toBe(false);
    expect(missingRes.violations.map((v) => v.code)).toContain("MISSING_REQUIRED_FIELD");
    expect(missingRes.violations.map((v) => v.code)).toContain("INVALID_TIMESTAMP");
  });

  it("keeps the published execution report in exact digest parity with computed seven-case receipts", async () => {
    const reportMd = readRepoFile(
      "docs/integration/atlas-continuity-conformance-receipts-2026-11-16.md",
    );
    const receipts = await runAllSevenMatrixCases();
    expect(receipts).toHaveLength(7);
    expect(reportMd).toContain(`\`${CONTINUITY_RECEIPT_SCHEMA}\``);

    for (const receipt of receipts) {
      expect(reportMd).toContain(`\`${receipt.caseId}\``);
      expect(reportMd).toContain(`\`${receipt.exactPrompt}\``);
      expect(reportMd).toContain(`\`${receipt.outputHash}\``);
    }
  });
});
