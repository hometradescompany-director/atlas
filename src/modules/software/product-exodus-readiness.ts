// Product exodus readiness - machine-checkable cutover gate.
//
// This is stacked on htc-boundary/v1. It does not move code or data. It turns
// the remaining extraction work into explicit evidence requirements so product
// separation cannot be declared by repository creation alone.

import { HTC_BOUNDARY, htcExtractionCandidates } from "@/contracts/htc-boundary/v1";
import { HUBS_READINESS } from "./extraction-readiness";

export const PRODUCT_EXODUS_CONTRACT = "ProductExodusReadiness/v1" as const;

export type ExodusRequirementId =
  | "ownership_boundary"
  | "standalone_destination"
  | "database_independence"
  | "auth_independence"
  | "deployment_independence"
  | "data_cutover"
  | "federation_handoff"
  | "rollback_rehearsal";

export type ExodusStanding = "satisfied" | "blocked" | "unknown";

export interface ExodusEvidence {
  readonly observed: boolean | null;
  readonly refs: readonly string[];
  readonly gaps: readonly string[];
}

export interface ProductExodusEvidence {
  readonly productId: string;
  readonly requirements: Readonly<Record<ExodusRequirementId, ExodusEvidence>>;
}

export interface ExodusRequirementResult {
  readonly id: ExodusRequirementId;
  readonly standing: ExodusStanding;
  readonly refs: readonly string[];
  readonly gaps: readonly string[];
}

export interface ProductExodusResult {
  readonly contract: typeof PRODUCT_EXODUS_CONTRACT;
  readonly productId: string;
  readonly readyForCutover: boolean;
  readonly requirements: readonly ExodusRequirementResult[];
  readonly blockers: readonly ExodusRequirementResult[];
  readonly unknowns: readonly ExodusRequirementResult[];
}

const ORDER: readonly ExodusRequirementId[] = [
  "ownership_boundary",
  "standalone_destination",
  "database_independence",
  "auth_independence",
  "deployment_independence",
  "data_cutover",
  "federation_handoff",
  "rollback_rehearsal",
];

function standing(evidence: ExodusEvidence): ExodusStanding {
  if (evidence.observed === false) return "blocked";
  if (evidence.observed === true && evidence.refs.length > 0 && evidence.gaps.length === 0) {
    return "satisfied";
  }
  return "unknown";
}

export function evaluateProductExodus(
  evidence: ProductExodusEvidence,
): ProductExodusResult {
  const requirements = ORDER.map((id): ExodusRequirementResult => {
    const item = evidence.requirements[id];
    return {
      id,
      standing: standing(item),
      refs: [...item.refs],
      gaps: [...item.gaps],
    };
  });

  const blockers = requirements.filter((r) => r.standing === "blocked");
  const unknowns = requirements.filter((r) => r.standing === "unknown");

  return {
    contract: PRODUCT_EXODUS_CONTRACT,
    productId: evidence.productId,
    readyForCutover: requirements.every((r) => r.standing === "satisfied"),
    requirements,
    blockers,
    unknowns,
  };
}

export interface ExodusOwnershipMap {
  readonly productOwnedSources: readonly string[];
  readonly atlasRetainedSources: readonly string[];
}

/**
 * Read-only source ownership map. No move/copy/delete operations are emitted.
 */
export function htcExodusOwnershipMap(): ExodusOwnershipMap {
  const candidates = htcExtractionCandidates();
  return {
    productOwnedSources: candidates
      .filter((candidate) => candidate.destinationOwner === "product")
      .map((candidate) => candidate.source),
    atlasRetainedSources: candidates
      .filter((candidate) => candidate.destinationOwner === "atlas")
      .map((candidate) => candidate.source),
  };
}

/**
 * Current evidence standing after the ownership-boundary slice.
 *
 * The repository candidate is deliberately not promoted into a destination:
 * an open implementation branch is evidence of a possible home, not a cutover
 * decision.
 */
export const HTC_EXODUS_EVIDENCE_2026_09_20: ProductExodusEvidence = {
  productId: HTC_BOUNDARY.productId,
  requirements: {
    ownership_boundary: {
      observed: true,
      refs: [
        "src/contracts/htc-boundary/v1/index.ts",
        "src/modules/holonarchy/ledger.ts#RC-HTC-002",
      ],
      gaps: [],
    },
    standalone_destination: {
      observed: null,
      refs: [
        "github:hometradescompany-director/trade-hubs",
        "github:hometradescompany-director/trade-hubs#pull/1",
      ],
      gaps: [
        "trade-hubs exists and has candidate implementation work, but it has not been ratified as the destination of the fused HTC runtime.",
      ],
    },
    database_independence: {
      observed: null,
      refs: ["src/modules/software/extraction-readiness.ts"],
      gaps: [HUBS_READINESS.databaseOwnership],
    },
    auth_independence: {
      observed: null,
      refs: ["src/modules/software/extraction-readiness.ts"],
      gaps: [HUBS_READINESS.authOwnership],
    },
    deployment_independence: {
      observed: null,
      refs: ["src/modules/software/extraction-readiness.ts"],
      gaps: [HUBS_READINESS.deploymentEvidence],
    },
    data_cutover: {
      observed: null,
      refs: [],
      gaps: [
        "No product-data migration, dual-write prevention proof, cutover receipt or post-cutover consistency check has been observed.",
      ],
    },
    federation_handoff: {
      observed: null,
      refs: [
        "src/contracts/product-federation/v0/index.ts",
        "src/contracts/htc-boundary/v1/index.ts",
      ],
      gaps: [
        "Ownership is explicit, but no standalone HTC transport/event handoff exists because the runtime remains fused.",
      ],
    },
    rollback_rehearsal: {
      observed: null,
      refs: ["src/modules/software/extraction-readiness.ts"],
      gaps: [
        "A rollback strategy is declared, but no standalone cutover has occurred and no rollback rehearsal exists.",
      ],
    },
  },
};

export const HTC_EXODUS_STANDING_2026_09_20 =
  evaluateProductExodus(HTC_EXODUS_EVIDENCE_2026_09_20);
