// Holonatta semantic addressing — bounded projection over the relationship substrate.
//
// This file creates no registry, table, authority path, or alternate meaning graph.
// It preserves stable semantic identity separately from surface language so local
// schemas, names, and renderings can point at meaning without becoming meaning.

export const HOLONATTA_SEMANTIC_ADDRESS_VERSION =
  "HolonattaSemanticAddress/v0.1" as const;

export const HOLONATTA_SEMANTIC_COORDINATE_VERSION =
  "HolonattaSemanticCoordinate/v0.1" as const;

export interface SemanticNameBinding {
  /** Stable identity of this binding event/record in its owning source. */
  readonly bindingRef: string;
  /** Stable semantic identity. Human-readable names are projections onto this ref. */
  readonly semanticIdentityRef: string;
  /** Human or machine surface form observed for the identity. */
  readonly surface: string;
  /** When this binding was observed/recorded. */
  readonly observedAt: string;
  /** Effective-time window for the meaning. */
  readonly effectiveFrom: string;
  readonly effectiveTo?: string;
  /** Optional contextual narrowing. Neither field creates semantic identity. */
  readonly locale?: string;
  readonly domain?: string;
  /** Earlier binding explicitly superseded by this binding, when known. */
  readonly supersedesBindingRef?: string;
  /** Evidence/provenance needed to reconstruct why this binding exists. */
  readonly provenanceRefs: readonly string[];
}

export interface NormalizedSemanticNameBinding extends SemanticNameBinding {
  readonly normalizedSurface: string;
}

export type SemanticSurfaceResolution =
  | {
      readonly standing: "resolved";
      readonly surface: string;
      readonly normalizedSurface: string;
      readonly effectiveAt: string;
      readonly knowledgeCutoff?: string;
      readonly semanticIdentityRef: string;
      readonly bindingRefs: readonly string[];
    }
  | {
      readonly standing: "ambiguous";
      readonly surface: string;
      readonly normalizedSurface: string;
      readonly effectiveAt: string;
      readonly knowledgeCutoff?: string;
      readonly candidateSemanticIdentityRefs: readonly string[];
      readonly bindingRefs: readonly string[];
    }
  | {
      readonly standing: "unresolved";
      readonly surface: string;
      readonly normalizedSurface: string;
      readonly effectiveAt: string;
      readonly knowledgeCutoff?: string;
      readonly reason: "no_binding_for_surface_at_time";
    };

export type SemanticBindingReplay =
  | {
      readonly standing: "replayed";
      readonly binding: NormalizedSemanticNameBinding;
    }
  | {
      readonly standing: "unresolved";
      readonly bindingRef: string;
      readonly reason: "binding_not_found";
    };

export interface SemanticCompositionEdge {
  readonly fromSemanticIdentityRef: string;
  readonly relationSemanticIdentityRef: string;
  readonly toSemanticIdentityRef: string;
}

export interface SemanticFieldBindingInput {
  /** Local application/schema identifier, never promoted to global semantic identity. */
  readonly localFieldRef: string;
  readonly semanticIdentityRef: string;
  readonly bindingRef: string;
  readonly observedAt: string;
  readonly provenanceRefs: readonly string[];
}

export interface SemanticFieldBindingProjection {
  readonly schema: typeof HOLONATTA_SEMANTIC_ADDRESS_VERSION;
  readonly localFieldRef: string;
  readonly semanticIdentityRef: string;
  readonly bindingRef: string;
  readonly observedAt: string;
  readonly provenanceRefs: readonly string[];
  readonly authorityImplication: "none";
  readonly mutatesState: false;
}

function nonBlank(value: string, field: string): string {
  const normalized = value.trim();
  if (!normalized) throw new Error(field + " must be non-empty");
  return normalized;
}

function validTime(value: string, field: string): string {
  if (!Number.isFinite(Date.parse(value))) {
    throw new Error(field + " must be a valid ISO-8601 value");
  }
  return value;
}

function provenance(values: readonly string[], field: string): readonly string[] {
  if (values.length === 0) {
    throw new Error(field + " requires at least one provenance reference");
  }
  return Object.freeze(values.map((value, index) => nonBlank(value, field + "[" + index + "]")));
}

/**
 * Normalization is deliberately conservative. Holonatta is not authorized to
 * silently translate, stem, synonym-collapse, or model-rewrite a surface form.
 */
export function normalizeSemanticSurface(surface: string): string {
  return nonBlank(surface, "surface").normalize("NFKC").replace(/\s+/gu, " ");
}

export function normalizeSemanticNameBinding(
  binding: SemanticNameBinding
): NormalizedSemanticNameBinding {
  const bindingRef = nonBlank(binding.bindingRef, "bindingRef");
  const semanticIdentityRef = nonBlank(binding.semanticIdentityRef, "semanticIdentityRef");
  const surface = nonBlank(binding.surface, "surface");
  const observedAt = validTime(binding.observedAt, "observedAt");
  const effectiveFrom = validTime(binding.effectiveFrom, "effectiveFrom");
  const effectiveTo = binding.effectiveTo
    ? validTime(binding.effectiveTo, "effectiveTo")
    : undefined;

  if (effectiveTo && Date.parse(effectiveTo) <= Date.parse(effectiveFrom)) {
    throw new Error("effectiveTo must be later than effectiveFrom");
  }

  const supersedesBindingRef = binding.supersedesBindingRef
    ? nonBlank(binding.supersedesBindingRef, "supersedesBindingRef")
    : undefined;

  if (supersedesBindingRef === bindingRef) {
    throw new Error("a semantic binding cannot supersede itself");
  }

  return Object.freeze({
    bindingRef,
    semanticIdentityRef,
    surface,
    normalizedSurface: normalizeSemanticSurface(surface),
    observedAt,
    effectiveFrom,
    ...(effectiveTo ? { effectiveTo } : {}),
    ...(binding.locale ? { locale: nonBlank(binding.locale, "locale") } : {}),
    ...(binding.domain ? { domain: nonBlank(binding.domain, "domain") } : {}),
    ...(supersedesBindingRef ? { supersedesBindingRef } : {}),
    provenanceRefs: provenance(binding.provenanceRefs, "provenanceRefs"),
  });
}

function activeAt(binding: NormalizedSemanticNameBinding, effectiveAt: string): boolean {
  const at = Date.parse(effectiveAt);
  return (
    Date.parse(binding.effectiveFrom) <= at &&
    (binding.effectiveTo === undefined || at < Date.parse(binding.effectiveTo))
  );
}

/**
 * Resolve a surface form at an effective time without inventing a winner.
 *
 * knowledgeCutoff optionally reconstructs "what bindings had been observed by
 * then" instead of letting later knowledge leak backward into the result.
 */
export function resolveSemanticSurface(input: {
  readonly bindings: readonly SemanticNameBinding[];
  readonly surface: string;
  readonly effectiveAt: string;
  readonly knowledgeCutoff?: string;
}): SemanticSurfaceResolution {
  const normalizedSurface = normalizeSemanticSurface(input.surface);
  const effectiveAt = validTime(input.effectiveAt, "effectiveAt");
  const knowledgeCutoff = input.knowledgeCutoff
    ? validTime(input.knowledgeCutoff, "knowledgeCutoff")
    : undefined;

  const matches = input.bindings
    .map(normalizeSemanticNameBinding)
    .filter((binding) => binding.normalizedSurface === normalizedSurface)
    .filter((binding) => activeAt(binding, effectiveAt))
    .filter(
      (binding) =>
        knowledgeCutoff === undefined ||
        Date.parse(binding.observedAt) <= Date.parse(knowledgeCutoff)
    );

  if (matches.length === 0) {
    return Object.freeze({
      standing: "unresolved",
      surface: input.surface,
      normalizedSurface,
      effectiveAt,
      ...(knowledgeCutoff ? { knowledgeCutoff } : {}),
      reason: "no_binding_for_surface_at_time",
    });
  }

  const identityRefs = [...new Set(matches.map((binding) => binding.semanticIdentityRef))].sort();
  const bindingRefs = Object.freeze(matches.map((binding) => binding.bindingRef).sort());

  if (identityRefs.length === 1) {
    return Object.freeze({
      standing: "resolved",
      surface: input.surface,
      normalizedSurface,
      effectiveAt,
      ...(knowledgeCutoff ? { knowledgeCutoff } : {}),
      semanticIdentityRef: identityRefs[0],
      bindingRefs,
    });
  }

  return Object.freeze({
    standing: "ambiguous",
    surface: input.surface,
    normalizedSurface,
    effectiveAt,
    ...(knowledgeCutoff ? { knowledgeCutoff } : {}),
    candidateSemanticIdentityRefs: Object.freeze(identityRefs),
    bindingRefs,
  });
}

/**
 * Historical replay uses the exact committed binding reference. Current names,
 * models, dictionaries, or later aliases are not allowed to reinterpret it.
 */
export function replaySemanticBinding(
  bindings: readonly SemanticNameBinding[],
  bindingRef: string
): SemanticBindingReplay {
  const target = nonBlank(bindingRef, "bindingRef");
  const matches = bindings
    .map(normalizeSemanticNameBinding)
    .filter((binding) => binding.bindingRef === target);

  if (matches.length === 0) {
    return Object.freeze({
      standing: "unresolved",
      bindingRef: target,
      reason: "binding_not_found",
    });
  }

  if (matches.length > 1) {
    throw new Error("duplicate semantic bindingRef: " + target);
  }

  return Object.freeze({ standing: "replayed", binding: matches[0] });
}

function coordinatePart(value: string): string {
  return encodeURIComponent(nonBlank(value, "semantic coordinate part"));
}

/**
 * A deterministic semantic coordinate for an identity/relationship shape.
 *
 * It is not a cryptographic checksum and does not prove truth. It lets two
 * systems compare whether they are pointing at the same semantic identities and
 * relation identities even when their local field names or natural language
 * renderings differ.
 */
export function semanticCoordinate(input: {
  readonly semanticIdentityRefs: readonly string[];
  readonly edges?: readonly SemanticCompositionEdge[];
}): string {
  const identities = [...new Set(input.semanticIdentityRefs.map((ref) => nonBlank(ref, "semanticIdentityRef")))].sort();
  const identitySet = new Set(identities);

  const edges = (input.edges ?? []).map((edge, index) => {
    const from = nonBlank(edge.fromSemanticIdentityRef, "edges[" + index + "].fromSemanticIdentityRef");
    const relation = nonBlank(
      edge.relationSemanticIdentityRef,
      "edges[" + index + "].relationSemanticIdentityRef"
    );
    const to = nonBlank(edge.toSemanticIdentityRef, "edges[" + index + "].toSemanticIdentityRef");

    if (!identitySet.has(from) || !identitySet.has(to)) {
      throw new Error("semantic coordinate edges must reference declared semantic identities");
    }

    return { from, relation, to };
  });

  edges.sort(
    (left, right) =>
      left.from.localeCompare(right.from) ||
      left.relation.localeCompare(right.relation) ||
      left.to.localeCompare(right.to)
  );

  const nodePart = identities.map(coordinatePart).join(",");
  const edgePart = edges
    .map(
      (edge) =>
        coordinatePart(edge.from) +
        ">" +
        coordinatePart(edge.relation) +
        ">" +
        coordinatePart(edge.to)
    )
    .join(",");

  return HOLONATTA_SEMANTIC_COORDINATE_VERSION + "|n=" + nodePart + "|e=" + edgePart;
}

/**
 * Bind a local API/schema field to stable semantic identity without granting
 * authority or creating a new source of truth.
 */
export function projectSemanticFieldBinding(
  input: SemanticFieldBindingInput
): SemanticFieldBindingProjection {
  return Object.freeze({
    schema: HOLONATTA_SEMANTIC_ADDRESS_VERSION,
    localFieldRef: nonBlank(input.localFieldRef, "localFieldRef"),
    semanticIdentityRef: nonBlank(input.semanticIdentityRef, "semanticIdentityRef"),
    bindingRef: nonBlank(input.bindingRef, "bindingRef"),
    observedAt: validTime(input.observedAt, "observedAt"),
    provenanceRefs: provenance(input.provenanceRefs, "provenanceRefs"),
    authorityImplication: "none",
    mutatesState: false,
  });
}
