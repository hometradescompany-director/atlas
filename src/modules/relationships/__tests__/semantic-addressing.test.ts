import { describe, expect, it } from "vitest";

import {
  projectSemanticFieldBinding,
  replaySemanticBinding,
  resolveSemanticSurface,
  semanticCoordinate,
} from "../semantic-addressing";

const bankBindings = [
  {
    bindingRef: "binding:bank:financial:en:v1",
    semanticIdentityRef: "holonatta:concept:financial-bank",
    surface: "bank",
    observedAt: "2026-09-01T00:00:00Z",
    effectiveFrom: "2026-01-01T00:00:00Z",
    locale: "en",
    domain: "finance",
    provenanceRefs: ["source:dictionary:finance"],
  },
  {
    bindingRef: "binding:bank:river:en:v1",
    semanticIdentityRef: "holonatta:concept:river-bank",
    surface: "bank",
    observedAt: "2026-09-01T00:00:00Z",
    effectiveFrom: "2026-01-01T00:00:00Z",
    locale: "en",
    domain: "geography",
    provenanceRefs: ["source:dictionary:geography"],
  },
] as const;

describe("Holonatta semantic addressing", () => {
  it("preserves ambiguity instead of inventing a winner", () => {
    expect(
      resolveSemanticSurface({
        bindings: bankBindings,
        surface: "bank",
        effectiveAt: "2026-09-20T00:00:00Z",
      }),
    ).toEqual({
      standing: "ambiguous",
      surface: "bank",
      normalizedSurface: "bank",
      effectiveAt: "2026-09-20T00:00:00Z",
      candidateSemanticIdentityRefs: [
        "holonatta:concept:financial-bank",
        "holonatta:concept:river-bank",
      ],
      bindingRefs: [
        "binding:bank:financial:en:v1",
        "binding:bank:river:en:v1",
      ],
    });
  });

  it("replays the exact historical binding rather than asking current language to reinterpret it", () => {
    const bindings = [
      ...bankBindings,
      {
        bindingRef: "binding:bank:financial:en:v2",
        semanticIdentityRef: "holonatta:concept:financial-bank-v2",
        surface: "bank",
        observedAt: "2035-01-01T00:00:00Z",
        effectiveFrom: "2035-01-01T00:00:00Z",
        supersedesBindingRef: "binding:bank:financial:en:v1",
        provenanceRefs: ["source:future-dictionary"],
      },
    ];

    expect(
      replaySemanticBinding(bindings, "binding:bank:financial:en:v1"),
    ).toMatchObject({
      standing: "replayed",
      binding: {
        bindingRef: "binding:bank:financial:en:v1",
        semanticIdentityRef: "holonatta:concept:financial-bank",
      },
    });
  });

  it("can reconstruct what was knowable at an earlier observation cutoff", () => {
    const bindings = [
      {
        bindingRef: "binding:dog:en",
        semanticIdentityRef: "holonatta:concept:dog",
        surface: "dog",
        observedAt: "2026-01-01T00:00:00Z",
        effectiveFrom: "2020-01-01T00:00:00Z",
        provenanceRefs: ["source:en"],
      },
      {
        bindingRef: "binding:dog:slang",
        semanticIdentityRef: "holonatta:concept:friend-address",
        surface: "dog",
        observedAt: "2030-01-01T00:00:00Z",
        effectiveFrom: "2025-01-01T00:00:00Z",
        provenanceRefs: ["source:slang"],
      },
    ];

    expect(
      resolveSemanticSurface({
        bindings,
        surface: "dog",
        effectiveAt: "2026-06-01T00:00:00Z",
        knowledgeCutoff: "2026-12-31T23:59:59Z",
      }),
    ).toMatchObject({
      standing: "resolved",
      semanticIdentityRef: "holonatta:concept:dog",
      bindingRefs: ["binding:dog:en"],
    });
  });

  it("gives different surface languages the same semantic coordinate", () => {
    const meaning = {
      semanticIdentityRefs: [
        "holonatta:concept:water",
        "holonatta:concept:pipe",
      ],
      edges: [
        {
          fromSemanticIdentityRef: "holonatta:concept:water",
          relationSemanticIdentityRef: "holonatta:relation:flows-through",
          toSemanticIdentityRef: "holonatta:concept:pipe",
        },
      ],
    } as const;

    const englishCoordinate = semanticCoordinate(meaning);
    const frenchCoordinate = semanticCoordinate({
      semanticIdentityRefs: [
        "holonatta:concept:pipe",
        "holonatta:concept:water",
      ],
      edges: [
        {
          fromSemanticIdentityRef: "holonatta:concept:water",
          relationSemanticIdentityRef: "holonatta:relation:flows-through",
          toSemanticIdentityRef: "holonatta:concept:pipe",
        },
      ],
    });

    expect(englishCoordinate).toBe(frenchCoordinate);
  });

  it("changes coordinate when material meaning changes", () => {
    const flowsThrough = semanticCoordinate({
      semanticIdentityRefs: [
        "holonatta:concept:water",
        "holonatta:concept:pipe",
      ],
      edges: [
        {
          fromSemanticIdentityRef: "holonatta:concept:water",
          relationSemanticIdentityRef: "holonatta:relation:flows-through",
          toSemanticIdentityRef: "holonatta:concept:pipe",
        },
      ],
    });

    const storedIn = semanticCoordinate({
      semanticIdentityRefs: [
        "holonatta:concept:water",
        "holonatta:concept:pipe",
      ],
      edges: [
        {
          fromSemanticIdentityRef: "holonatta:concept:water",
          relationSemanticIdentityRef: "holonatta:relation:stored-in",
          toSemanticIdentityRef: "holonatta:concept:pipe",
        },
      ],
    });

    expect(flowsThrough).not.toBe(storedIn);
  });

  it("binds local schema names to semantic identity without granting authority", () => {
    expect(
      projectSemanticFieldBinding({
        localFieldRef: "crm.customer_id",
        semanticIdentityRef: "holonatta:concept:customer",
        bindingRef: "binding:crm.customer_id:customer",
        observedAt: "2026-09-26T03:45:00+10:00",
        provenanceRefs: ["schema:crm:v4"],
      }),
    ).toEqual({
      schema: "HolonattaSemanticAddress/v0.1",
      localFieldRef: "crm.customer_id",
      semanticIdentityRef: "holonatta:concept:customer",
      bindingRef: "binding:crm.customer_id:customer",
      observedAt: "2026-09-26T03:45:00+10:00",
      provenanceRefs: ["schema:crm:v4"],
      authorityImplication: "none",
      mutatesState: false,
    });
  });
});
