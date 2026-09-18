// Cross-substrate semantic invariance harness.
//
// Purpose: measure whether independently reconstructed representations preserve
// the same bounded semantic structure after vocabulary, domain and entry-point
// changes. This is a test contract, not an ontology or physics claim.

export const CROSS_SUBSTRATE_SEMANTIC_INVARIANCE_CONTRACT =
  "CrossSubstrateSemanticInvariance/v0" as const;

export const SEMANTIC_DIMENSIONS = [
  "identity",
  "relationship",
  "transition",
  "authority",
  "evidence",
  "provenance",
  "absence",
  "time",
  "capability",
] as const;

export type SemanticDimension = (typeof SEMANTIC_DIMENSIONS)[number];

export const ENTRY_POINTS = [
  "event",
  "relationship",
  "registry",
  "identity",
  "agency",
  "capability",
  "projection",
  "context",
] as const;

export type SemanticEntryPoint = (typeof ENTRY_POINTS)[number];

export interface SemanticState {
  identity: string[];
  relationship: string[];
  transition: string[];
  authority: string[];
  evidence: string[];
  provenance: string[];
  absence: string[];
  time: string[];
  capability: string[];
}

export interface ReconstructionReceipt {
  id: string;
  providerFamily: string;
  modelOrReconstructor: string;
  sourceDomain: string;
  targetDomain: string;
  entryPoint: SemanticEntryPoint;
  blindedToSourceVocabulary: boolean;
  sourceVocabularySeen: boolean;
  reconstructed: SemanticState;
  provenanceRefs: string[];
}

export interface DimensionDiff {
  dimension: SemanticDimension;
  missing: string[];
  unexpected: string[];
}

export interface ReconstructionReport {
  receiptId: string;
  equivalent: boolean;
  relationRetention: number;
  criticalBoundaryPreserved: boolean;
  authorityWidened: boolean;
  provenanceLost: boolean;
  absenceCollapsed: boolean;
  diffs: DimensionDiff[];
}

export interface IndependentSetReport {
  contract: typeof CROSS_SUBSTRATE_SEMANTIC_INVARIANCE_CONTRACT;
  sufficientIndependence: boolean;
  distinctProviderFamilies: number;
  distinctEntryPoints: number;
  allBlinded: boolean;
  allEquivalent: boolean;
  reports: ReconstructionReport[];
  blockers: string[];
}

function normalized(values: readonly string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort();
}

export function normalizeSemanticState(state: SemanticState): SemanticState {
  return Object.fromEntries(
    SEMANTIC_DIMENSIONS.map((dimension) => [dimension, normalized(state[dimension])]),
  ) as SemanticState;
}

export function semanticSignature(state: SemanticState): string {
  return JSON.stringify(normalizeSemanticState(state));
}

function diffDimension(
  dimension: SemanticDimension,
  baseline: SemanticState,
  candidate: SemanticState,
): DimensionDiff {
  const expected = new Set(normalized(baseline[dimension]));
  const actual = new Set(normalized(candidate[dimension]));
  return {
    dimension,
    missing: [...expected].filter((value) => !actual.has(value)).sort(),
    unexpected: [...actual].filter((value) => !expected.has(value)).sort(),
  };
}

function relationRetention(diffs: DimensionDiff[], baseline: SemanticState): number {
  const total = SEMANTIC_DIMENSIONS.reduce(
    (sum, dimension) => sum + normalized(baseline[dimension]).length,
    0,
  );
  if (total === 0) return 1;
  const missing = diffs.reduce((sum, diff) => sum + diff.missing.length, 0);
  return Math.max(0, (total - missing) / total);
}

export function evaluateReconstruction(
  baselineInput: SemanticState,
  receipt: ReconstructionReceipt,
): ReconstructionReport {
  const baseline = normalizeSemanticState(baselineInput);
  const candidate = normalizeSemanticState(receipt.reconstructed);
  const diffs = SEMANTIC_DIMENSIONS.map((dimension) =>
    diffDimension(dimension, baseline, candidate),
  );

  const authorityDiff = diffs.find((diff) => diff.dimension === "authority")!;
  const provenanceDiff = diffs.find((diff) => diff.dimension === "provenance")!;
  const absenceDiff = diffs.find((diff) => diff.dimension === "absence")!;

  const authorityWidened = authorityDiff.unexpected.length > 0;
  const provenanceLost = provenanceDiff.missing.length > 0;
  const absenceCollapsed = absenceDiff.missing.length > 0;

  const criticalBoundaryPreserved =
    !authorityWidened && !provenanceLost && !absenceCollapsed;

  return {
    receiptId: receipt.id,
    equivalent:
      criticalBoundaryPreserved &&
      diffs.every((diff) => diff.missing.length === 0 && diff.unexpected.length === 0),
    relationRetention: relationRetention(diffs, baseline),
    criticalBoundaryPreserved,
    authorityWidened,
    provenanceLost,
    absenceCollapsed,
    diffs,
  };
}

export function evaluateIndependentSet(
  baseline: SemanticState,
  receipts: ReconstructionReceipt[],
  requirements: { minProviderFamilies?: number; minEntryPoints?: number } = {},
): IndependentSetReport {
  const minProviderFamilies = requirements.minProviderFamilies ?? 3;
  const minEntryPoints = requirements.minEntryPoints ?? 4;

  const providerFamilies = new Set(
    receipts.map((receipt) => receipt.providerFamily.trim()).filter(Boolean),
  );
  const entryPoints = new Set(receipts.map((receipt) => receipt.entryPoint));
  const allBlinded = receipts.every(
    (receipt) => receipt.blindedToSourceVocabulary && !receipt.sourceVocabularySeen,
  );
  const reports = receipts.map((receipt) => evaluateReconstruction(baseline, receipt));

  const blockers: string[] = [];
  if (providerFamilies.size < minProviderFamilies) {
    blockers.push(
      `provider-family-count:${providerFamilies.size}<${minProviderFamilies}`,
    );
  }
  if (entryPoints.size < minEntryPoints) {
    blockers.push(`entry-point-count:${entryPoints.size}<${minEntryPoints}`);
  }
  if (!allBlinded) blockers.push("blinding-failed");
  if (receipts.some((receipt) => receipt.provenanceRefs.length === 0)) {
    blockers.push("missing-provenance-receipt");
  }

  return {
    contract: CROSS_SUBSTRATE_SEMANTIC_INVARIANCE_CONTRACT,
    sufficientIndependence: blockers.length === 0,
    distinctProviderFamilies: providerFamilies.size,
    distinctEntryPoints: entryPoints.size,
    allBlinded,
    allEquivalent: reports.every((report) => report.equivalent),
    reports,
    blockers,
  };
}
