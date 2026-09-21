// htc-boundary/v1 - ownership boundary for the still-fused Home Trades Hub.
//
// This contract resolves one architectural ambiguity only: physical containment
// inside the Atlas repository does not make Atlas the canonical owner of HTC
// domain truth. It does not move code, create a repository, create a transport,
// authorise extraction, or grant either side new runtime authority.

export const HTC_BOUNDARY_VERSION = "htc-boundary/v1" as const;

export const HTC_DOMAIN_SURFACES = [
  "jobs",
  "quotes",
  "customers",
  "pricing",
  "procurement",
  "property_workflows",
  "sops",
] as const;

export type HtcDomainSurface = (typeof HTC_DOMAIN_SURFACES)[number];

export const ATLAS_SHARED_SERVICES = [
  "identity",
  "events",
  "relationships",
  "evidence",
  "stewardship",
  "registry_framework",
] as const;

export type AtlasSharedService = (typeof ATLAS_SHARED_SERVICES)[number];

export interface HtcBoundaryOwnership {
  readonly htcOwns: readonly HtcDomainSurface[];
  readonly atlasOwns: readonly AtlasSharedService[];
  readonly physicalContainmentTransfersTruthOwnership: false;
  readonly connectionGrantsAuthority: false;
}

export interface HtcBoundaryState {
  readonly contract: typeof HTC_BOUNDARY_VERSION;
  readonly productId: "htc-hub";
  readonly embodiment: "fused_pending_extraction";
  readonly canonicalDomainTruthOwner: "product";
  readonly runtimeLocation: "atlas_repository";
  readonly extractionAuthorised: false;
  readonly standaloneRuntimeProven: false;
  readonly transportDeclared: false;
  readonly ownership: HtcBoundaryOwnership;
  readonly sourceRefs: readonly string[];
  readonly unresolved: readonly string[];
}

export const HTC_BOUNDARY: HtcBoundaryState = {
  contract: HTC_BOUNDARY_VERSION,
  productId: "htc-hub",
  embodiment: "fused_pending_extraction",
  canonicalDomainTruthOwner: "product",
  runtimeLocation: "atlas_repository",
  extractionAuthorised: false,
  standaloneRuntimeProven: false,
  transportDeclared: false,
  ownership: {
    htcOwns: HTC_DOMAIN_SURFACES,
    atlasOwns: ATLAS_SHARED_SERVICES,
    physicalContainmentTransfersTruthOwnership: false,
    connectionGrantsAuthority: false,
  },
  sourceRefs: [
    "src/modules/ARCHITECTURE.md",
    "src/modules/holonarchy/ledger.ts#RC-HTC-002",
    "src/modules/holonarchy/relationships.ts#r.htc.owns.jobs",
    "src/shared/config/pricing.ts",
    "src/modules/holonarchy/migration.ts#mig.htc.contract",
  ],
  unresolved: [
    "Extraction timing is not authorised.",
    "Standalone repository/runtime destination for the fused HTC product is not established by this contract.",
    "Data, auth and deployment separation must be proven before standalone operation can be claimed.",
  ],
};

export interface HtcBoundaryViolation {
  readonly rule: string;
  readonly detail: string;
}

export function validateHtcBoundary(
  boundary: HtcBoundaryState = HTC_BOUNDARY,
): HtcBoundaryViolation[] {
  const violations: HtcBoundaryViolation[] = [];
  const fail = (rule: string, detail: string) => violations.push({ rule, detail });

  if (boundary.contract !== HTC_BOUNDARY_VERSION) {
    fail("contract-version", "Unexpected HTC boundary contract version.");
  }
  if (boundary.productId !== "htc-hub") {
    fail("identity", "HTC boundary must remain attached to the stable htc-hub identity.");
  }
  if (boundary.canonicalDomainTruthOwner !== "product") {
    fail("truth-owner", "HTC domain truth must not be assigned to Atlas by repository containment.");
  }
  if (boundary.ownership.physicalContainmentTransfersTruthOwnership !== false) {
    fail("containment", "Physical containment must not transfer domain truth ownership.");
  }
  if (boundary.ownership.connectionGrantsAuthority !== false) {
    fail("authority", "A shared substrate connection cannot grant authority.");
  }
  if (boundary.extractionAuthorised !== false) {
    fail(
      "extraction-authority",
      "This contract documents a boundary; it must not authorise extraction.",
    );
  }
  if (boundary.standaloneRuntimeProven !== false) {
    fail(
      "standalone-proof",
      "The fused-state contract cannot claim a standalone runtime has already been proven.",
    );
  }
  if (boundary.transportDeclared !== false) {
    fail(
      "transport",
      "No Atlas-to-HTC network transport is created by the ownership boundary.",
    );
  }

  const htc = new Set(boundary.ownership.htcOwns);
  const atlas = new Set(boundary.ownership.atlasOwns);
  for (const name of htc) {
    if (atlas.has(name as AtlasSharedService)) {
      fail("overlap", `Ownership overlap detected for ${name}.`);
    }
  }

  if (boundary.sourceRefs.length === 0) {
    fail("evidence", "The boundary must retain source references.");
  }

  return violations;
}

export interface HtcExtractionCandidate {
  readonly source: string;
  readonly destinationOwner: "product" | "atlas";
  readonly reason: string;
}

/**
 * Read-only extraction map. It describes ownership direction without moving a
 * file or asserting that a directory is independently deployable.
 */
export function htcExtractionCandidates(): readonly HtcExtractionCandidate[] {
  return [
    {
      source: "src/modules/jobs",
      destinationOwner: "product",
      reason: "HTC operational workflow truth.",
    },
    {
      source: "src/modules/quotes",
      destinationOwner: "product",
      reason: "HTC quoting domain truth.",
    },
    {
      source: "src/modules/customers",
      destinationOwner: "product",
      reason: "HTC customer-domain projection.",
    },
    {
      source: "src/modules/pricing",
      destinationOwner: "product",
      reason: "HTC pricing logic; pricing source of truth remains product-owned.",
    },
    {
      source: "src/shared/config/pricing.ts",
      destinationOwner: "product",
      reason: "Declared single source of truth for HTC pricing.",
    },
    {
      source: "src/modules/registry",
      destinationOwner: "atlas",
      reason: "Shared Atlas registry substrate, not HTC product truth.",
    },
    {
      source: "src/modules/relationships",
      destinationOwner: "atlas",
      reason: "Shared Atlas relationship substrate.",
    },
    {
      source: "src/modules/steward",
      destinationOwner: "atlas",
      reason: "Canonical Atlas event/stewardship substrate.",
    },
  ];
}
