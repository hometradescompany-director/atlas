// Repository-backed federation identities observed after the original account map.
//
// These declarations extend ProductFederationContract/v0. They do not create
// runtime seams, transfer product truth to Atlas, or infer implementation from
// repository existence.

import {
  PRODUCT_FEDERATION_CONTRACT,
  type ProductFederationDeclaration,
} from "@/contracts/product-federation/v0";
import { DEFAULT_FEDERATION_AUTHORITY } from "./federation-boundaries";
import { k, u } from "./types";

const observed = (source: string) => ({ source, confidence: "observed" as const });
const declared = (source: string) => ({ source, confidence: "declared" as const });

export const REPOSITORY_FEDERATION_DECLARATIONS: readonly ProductFederationDeclaration[] = [
  {
    contract: PRODUCT_FEDERATION_CONTRACT,
    softwareId: "skills-foundry",
    displayName: "Skills Foundry",
    lovableProjectId: u("never-existed", "No Lovable project identity is declared."),
    classification: "research_programme",
    embodimentState: "standalone_only",
    canonicalTruthOwner: "product",
    truthOwnerNote: k(
      "Skills Foundry owns reusable procedure, validation, packaging and release truth; source systems remain authoritative for harvested doctrine and target systems own activation.",
      observed("hometradescompany-director/skills-foundry README.md"),
    ),
    standalone: {
      state: "implemented",
      entry: k(
        "https://github.com/hometradescompany-director/skills-foundry",
        observed("GitHub repository listing 2026-09-19"),
      ),
      contract: k(
        "PinataGenerativeMechanic/v0 + authored skill package contracts",
        observed("skills-foundry README.md"),
      ),
      evidence: [
        { source: "hometradescompany-director/skills-foundry README.md", kind: "doc" },
      ],
      note: "Repository-backed viewer and skill-production system; activation projections are explicitly non-authoritative.",
    },
    atlasMount: {
      state: "unavailable",
      entry: u("never-existed", "No Atlas runtime mount has been evidenced."),
      contract: u("not-yet-declared"),
      evidence: [],
      note: "Atlas may be a source or target profile; that does not make the Foundry an Atlas subsystem.",
    },
    capabilitiesOffered: [
      { verb: "read", scope: "skills.releases", note: "Versioned, hashed procedure packages." },
    ],
    capabilitiesConsumed: [
      { verb: "read", scope: "doctrine.evidence", note: "Harvest input only; never source ownership." },
    ],
    sharedServicesConsumed: [],
    authority: DEFAULT_FEDERATION_AUTHORITY,
    provenance: {
      attribution: k(
        "Every harvested skill retains source-system evidence and lineage.",
        observed("skills-foundry README.md"),
      ),
      pseudonymousOnly: true,
      supersedes: [
        "Hub Architecture Creator was the predecessor identity; its lineage is retained rather than silently replaced.",
      ],
    },
    eventHandoff: { contracts: [], direction: "none", idempotency: u("never-existed") },
    health: k(
      "Repository describes structural, behavioural, tooling and pressure-test commands; current run status was not inspected in this declaration.",
      observed("skills-foundry README.md"),
    ),
    compatibility: k(
      "Target profiles declared for Atlas, HTC Hub, Harmony Hub and generic agent runtimes.",
      observed("skills-foundry README.md"),
    ),
    releaseStatus: "internal",
    lineage: ["Hub Architecture Creator"],
    uncertainty: [
      "No Atlas runtime transport or activation authority is declared.",
      "README repository-status wording predates the observed GitHub connection and is preserved as stale rendered documentation.",
    ],
  },
  {
    contract: PRODUCT_FEDERATION_CONTRACT,
    softwareId: "trade-hubs",
    displayName: "Trade Hubs",
    lovableProjectId: u("never-existed", "No Lovable project identity is declared."),
    classification: "domain_hub",
    embodimentState: "declared_planned",
    canonicalTruthOwner: "product",
    truthOwnerNote: k(
      "Trade Hubs will own trade-domain workflow truth; Atlas owns only federation identity, evidence and interoperability.",
      declared("steward campaign decision 2026-09-13"),
    ),
    standalone: {
      state: "unavailable",
      entry: k(
        "https://github.com/hometradescompany-director/trade-hubs",
        observed("GitHub repository listing 2026-09-19"),
      ),
      contract: u("not-yet-declared"),
      evidence: [{ source: "GitHub repository exists but is empty", kind: "runtime" }],
      note: "Custody shell exists. No implementation, release or domain model is inferred.",
    },
    atlasMount: {
      state: "unavailable",
      entry: u("never-existed"),
      contract: u("not-yet-declared"),
      evidence: [],
      note: "No Atlas mount or transport exists.",
    },
    capabilitiesOffered: [],
    capabilitiesConsumed: [],
    sharedServicesConsumed: [],
    authority: DEFAULT_FEDERATION_AUTHORITY,
    provenance: {
      attribution: k("Repository custody observed; product shape remains a steward declaration.", observed("GitHub repository listing 2026-09-19")),
      pseudonymousOnly: true,
      supersedes: [],
    },
    eventHandoff: { contracts: [], direction: "none", idempotency: u("never-existed") },
    health: u("status-unknown", "An empty repository has no runtime health."),
    compatibility: u("not-yet-declared"),
    releaseStatus: "not_released",
    lineage: ["Campaign I — ATLAS / virtual production"],
    uncertainty: ["Repository is empty; implementation, contracts and release boundary remain unobserved."],
  },
  {
    contract: PRODUCT_FEDERATION_CONTRACT,
    softwareId: "property-hubs",
    displayName: "Property Hubs",
    lovableProjectId: u("never-existed", "No Lovable project identity is declared."),
    classification: "domain_hub",
    embodimentState: "declared_planned",
    canonicalTruthOwner: "product",
    truthOwnerNote: k(
      "Property Hubs will own property-domain truth; Atlas owns only federation identity, evidence and interoperability.",
      declared("steward campaign decision 2026-09-13"),
    ),
    standalone: {
      state: "unavailable",
      entry: k(
        "https://github.com/hometradescompany-director/property-hubs",
        observed("GitHub repository listing 2026-09-19"),
      ),
      contract: u("not-yet-declared"),
      evidence: [{ source: "GitHub repository exists but is empty", kind: "runtime" }],
      note: "Custody shell exists. No implementation, release or domain model is inferred.",
    },
    atlasMount: {
      state: "unavailable",
      entry: u("never-existed"),
      contract: u("not-yet-declared"),
      evidence: [],
      note: "No Atlas mount or transport exists.",
    },
    capabilitiesOffered: [],
    capabilitiesConsumed: [],
    sharedServicesConsumed: [],
    authority: DEFAULT_FEDERATION_AUTHORITY,
    provenance: {
      attribution: k("Repository custody observed; product shape remains a steward declaration.", observed("GitHub repository listing 2026-09-19")),
      pseudonymousOnly: true,
      supersedes: [],
    },
    eventHandoff: { contracts: [], direction: "none", idempotency: u("never-existed") },
    health: u("status-unknown", "An empty repository has no runtime health."),
    compatibility: u("not-yet-declared"),
    releaseStatus: "not_released",
    lineage: ["Campaign I — ATLAS / virtual production"],
    uncertainty: ["Repository is empty; implementation, contracts and release boundary remain unobserved."],
  },
  {
    contract: PRODUCT_FEDERATION_CONTRACT,
    softwareId: "swarm-home-hub",
    displayName: "Swarm Home Hub",
    lovableProjectId: u("never-existed", "No Lovable project identity is declared."),
    classification: "tooling",
    embodimentState: "tooling",
    canonicalTruthOwner: "product",
    truthOwnerNote: k(
      "Swarm Home Hub owns bounded local residence lifecycle truth: habitat/capacity metadata, append-only residence history, rest/readiness projections, and ready-handoff projection/validation. Atlas retains global identity, authority, permissions and account-level federation topology.",
      observed("Swarm-Home-Hub README.md + release/080-residence-phase, observed 2026-09-20"),
    ),
    standalone: {
      state: "implemented",
      entry: k(
        "https://github.com/hometradescompany-director/Swarm-Home-Hub",
        observed("GitHub repository listing 2026-09-20"),
      ),
      contract: k(
        "Residence/readiness phase contract through build slot 080/666",
        observed("Swarm-Home-Hub release/080-residence-phase"),
      ),
      evidence: [
        { source: "hometradescompany-director/Swarm-Home-Hub README.md", kind: "doc" },
        { source: "Swarm-Home-Hub main @ 7f37b72c406b835c6b62f355e4854dccebeffe55", kind: "runtime" },
        { source: "Swarm-Home-Hub release/080-residence-phase", kind: "runtime" },
      ],
      note: "Public standalone tooling system with bounded local truth. Presence does not confer authority and no autonomous agency is inferred.",
    },
    atlasMount: {
      state: "unavailable",
      entry: u("never-existed"),
      contract: u("not-yet-declared"),
      evidence: [],
      note: "No live Atlas mount or transport is established. Swarm defines a bounded AtlasGateway contract without implying runtime connectivity.",
    },
    capabilitiesOffered: [],
    capabilitiesConsumed: [],
    sharedServicesConsumed: [],
    authority: DEFAULT_FEDERATION_AUTHORITY,
    provenance: {
      attribution: k(
        "Residence/readiness phase 033-080 is implemented and sealed; slots 081-083 are merged provenance hardening for canonical typed absence, explicit supersession relationships, and contradiction relationships that do not choose a winner; slot 084 is open for provenance-receipt boundary validation.",
        observed("Swarm-Home-Hub PRs #78-#85 + release/080-residence-phase, observed 2026-09-20"),
      ),
      pseudonymousOnly: true,
      supersedes: [
        "2026-09-19 federation declaration: Swarm Home Hub purpose and durable truth boundary unresolved.",
        "2026-09-19 core-constellation evidence note: Swarm Home Hub had a minimal README only.",
      ],
    },
    eventHandoff: { contracts: [], direction: "none", idempotency: u("never-existed") },
    health: k(
      "Residence/readiness phase CI was green before slot 080 merged. Slots 081-083 subsequently passed focused/full CI after distinguishing npm audit service outage from an actual advisory; Swarm main is observed through merge 7d5b414e1bda8e6b321248f6f639208f5318a222.",
      observed("GitHub Actions runs 35454241584, 35457230458, 35457245195, 35457336516 + Swarm-Home-Hub merge state 2026-09-20"),
    ),
    compatibility: k(
      "Local code consumes opaque Atlas identity/authority/evidence contracts through AtlasGateway; no live transport, token, endpoint or mount is inferred.",
      observed("Swarm-Home-Hub src/integrations/atlas/contract.ts + README.md"),
    ),
    releaseStatus: "internal",
    lineage: [
      "Order 666 (steward codename, 2026-09-19)",
      "release/080-residence-phase (checkpoint branch, not a Git tag)",
    ],
    uncertainty: [
      "No live Atlas transport or mount has been established.",
      "Build slot 084/666 is open in GitHub PR #85 and is not yet implementation evidence on main.",
      "A true Git tag was not created because the available connector exposed no tag-creation mutation; release/080-residence-phase is a branch checkpoint only.",
    ],
  },
];
