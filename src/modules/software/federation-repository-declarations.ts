// Repository-backed and steward-declared federation identities added after the original account map.
//
// These declarations extend ProductFederationContract/v0. They do not create
// runtime seams, transfer product truth to Atlas, or infer implementation from
// repository existence or a source-map declaration.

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
    classification: "operator_tool",
    embodimentState: "standalone_only",
    canonicalTruthOwner: "product",
    truthOwnerNote: k(
      "Swarm Home Hub owns residence lifecycle, habitat capacity, rest/readiness state and ready-handoff truth. Atlas owns only its federation declaration, opaque identity mapping, authority decision seam and accepted event custody.",
      observed("hometradescompany-director/Swarm-Home-Hub README.md"),
    ),
    standalone: {
      state: "implemented",
      entry: k(
        "https://github.com/hometradescompany-director/Swarm-Home-Hub",
        observed("GitHub repository inspection 2026-09-20"),
      ),
      contract: k(
        "SwarmAtlasFederation/v1",
        observed("hometradescompany-director/Swarm-Home-Hub src/integrations/atlas/federation.ts"),
      ),
      evidence: [
        { source: "hometradescompany-director/Swarm-Home-Hub README.md", kind: "doc" },
        { source: "hometradescompany-director/Swarm-Home-Hub src/integrations/atlas/http-gateway.ts", kind: "code" },
        { source: "hometradescompany-director/Swarm-Home-Hub PR #509 (merged 2026-11-23)", kind: "code" },
      ],
      note: "Independent residence/readiness product boundary. Atlas supplies narrow identity and authority services; Swarm keeps local habitat and lifecycle policy. The bounded Chromium workbench in PR #509 runs only its synthetic local workshop; hosted Atlas/World Weaver integration is not claimed.",
    },
    atlasMount: {
      state: "unavailable",
      entry: u("never-existed", "Council/Model Commons may project Swarm topology, but no Swarm runtime is mounted inside Atlas."),
      contract: u("never-existed", "Projection is not a product mount."),
      evidence: [],
      note: "The connected edge is federation, not shared runtime or shared storage.",
    },
    capabilitiesOffered: [
      { verb: "read", scope: "residence.ready_handoff", note: "Product-owned readiness projection." },
      { verb: "observe", scope: "residence.events", note: "Product-owned lifecycle events can be replayed through atlas-event/v1 from the journal-derived outbox." },
      {
        verb: "host",
        scope: "browser_workbench.local",
        displayName: "Swarm Chromium Workbench",
        entry: k(
          "https://github.com/hometradescompany-director/Swarm-Home-Hub/blob/f7a0b8e3cdfe6e7c4960da5924db78c25263f2a7/docs/BROWSER_WORKBENCH.md",
          observed("Swarm Home Hub PR #509 merge and runbook inspected 2026-11-27"),
        ),
        note: "Swarm-owned, local-only Chromium execution for the synthetic workshop. Open the source runbook for operator approval, startup and receipt replay. Hosted execution and World Weaver/Atlas roundtrips remain unverified.",
      },
    ],
    capabilitiesConsumed: [
      { verb: "observe", scope: "entity_map", note: "Resolve-or-create opaque agent identity mappings." },
      { verb: "read", scope: "authority.swarm.residence", note: "Ask Atlas whether an opaque mapped identity is currently enabled for the residence authority question." },
    ],
    sharedServicesConsumed: ["Atlas Gateway"],
    authority: DEFAULT_FEDERATION_AUTHORITY,
    provenance: {
      attribution: k(
        "Swarm residence events remain product-owned; Atlas decisions and future event custody retain their own request/event identities.",
        observed("Metropolis Wire v1 2026-09-20"),
      ),
      pseudonymousOnly: true,
      supersedes: [
        "2026-09-19 repository declaration that left Swarm purpose, truth ownership and Atlas relationship unresolved.",
      ],
    },
    eventHandoff: {
      contracts: ["atlas-event/v1"],
      direction: "outbound",
      idempotency: k(
        "Stable Atlas UUID deterministically derived from each product-owned Swarm event identity; replay is safe against Atlas's existing event dedup boundary.",
        observed("Swarm Home Hub PR #97 merged as b8d097eff93bd31fedb13b428d88afcae8d5d420"),
      ),
    },
    health: k(
      "Repository-implemented identity/authority adapter plus journal-derived atlas-event/v1 publisher; runtime deployment, durable host adapters and token configuration are not asserted by this declaration.",
      observed("Metropolis Wire v1 repository implementation 2026-09-20"),
    ),
    compatibility: k(
      "SwarmAtlasFederation/v1 composes atlas-entity/v1, atlas-authority/v1 and retry-safe atlas-event/v1 delivery without shared storage or authority transfer.",
      observed("Metropolis Wire v1 repository implementation 2026-09-20"),
    ),
    releaseStatus: "internal",
    lineage: ["Order 666 (steward codename, 2026-09-19)"],
    uncertainty: [
      "Atlas evidence receipt retrieval is not yet exposed as a dedicated transport.",
      "Repository delivery semantics are implemented and CI-verified, but production durability still depends on the host supplying durable EventJournal and AtlasDeliveryLedger adapters.",
      "No production gateway token or deployment pairing is asserted by repository wiring alone.",
    ],
  },
  {
    contract: PRODUCT_FEDERATION_CONTRACT,
    softwareId: "evidence-drift-workbench",
    displayName: "Evidence & Drift Workbench",
    lovableProjectId: u("never-existed", "No Lovable project identity is declared."),
    classification: "operator_tool",
    embodimentState: "standalone_only",
    canonicalTruthOwner: "unresolved",
    truthOwnerNote: u(
      "status-unknown",
      "The workbench's product owner and canonical evidence custodian are not established here.",
    ),
    standalone: {
      state: "declared",
      entry: k(
        "Site appgprj_6afacab99840819184bd4c132a181375 — https://endless-project-evidence-workbench.gracefulalchemist.chatgpt.site",
        observed("Sites get_site metadata inspected 2026-11-27; version 1"),
      ),
      contract: u("not-yet-declared"),
      evidence: [{ source: "Sites get_site metadata 2026-11-27; version 1", kind: "runtime" }],
      note: "Manual evidence and drift comparison app. Sites reports a published version 1 at this URL; authenticated access and an Atlas event roundtrip remain unverified.",
    },
    atlasMount: {
      state: "unknown",
      entry: u("status-unknown", "No Atlas mount or receiving endpoint is evidenced here."),
      contract: u("not-yet-declared"),
      evidence: [],
      note: "The earlier audit did not establish an Atlas roundtrip; absence of evidence is not proof of no transport.",
    },
    capabilitiesOffered: [],
    capabilitiesConsumed: [],
    sharedServicesConsumed: [],
    authority: DEFAULT_FEDERATION_AUTHORITY,
    provenance: {
      attribution: k(
        "Published Site identity and URL were read from Sites metadata; product evidence stays in its existing home.",
        observed("Sites get_site metadata inspected 2026-11-27; version 1"),
      ),
      pseudonymousOnly: true,
      supersedes: ["2026-11-24 declaration based only on the delivery plan; current Site publication metadata inspected 2026-11-27."],
    },
    eventHandoff: { contracts: [], direction: "none", idempotency: u("not-yet-declared") },
    health: u("status-unknown", "The live site was not checked in this pass."),
    compatibility: u("not-yet-declared"),
    releaseStatus: "published",
    lineage: [],
    uncertainty: [
      "Publication metadata is observed; authenticated access and runtime health are not established by it.",
      "Canonical ownership and any Atlas transport remain unverified.",
    ],
  },
  {
    contract: PRODUCT_FEDERATION_CONTRACT,
    softwareId: "readiness-board",
    displayName: "Readiness Board",
    lovableProjectId: u("never-existed", "No Lovable project identity is declared."),
    classification: "operator_tool",
    embodimentState: "standalone_only",
    canonicalTruthOwner: "unresolved",
    truthOwnerNote: u(
      "status-unknown",
      "The board's product owner and readiness-data custodian are not established here.",
    ),
    standalone: {
      state: "declared",
      entry: k(
        "Site appgprj_6afb50bcb5c48191863021e1efe71686 — https://atlas-build-release-readiness-board.gracefulalchemist.chatgpt.site",
        observed("Sites get_site metadata inspected 2026-11-27; version 1"),
      ),
      contract: u("not-yet-declared"),
      evidence: [{ source: "Sites get_site metadata 2026-11-27; version 1", kind: "runtime" }],
      note: "Build and release readiness view. Sites reports a published version 1 at this URL; it is separate from the evidence workbench and Swarm Chromium execution.",
    },
    atlasMount: {
      state: "unknown",
      entry: u("status-unknown", "No Atlas mount or receiving endpoint is evidenced here."),
      contract: u("not-yet-declared"),
      evidence: [],
      note: "The live Site URL is known; no authenticated Atlas roundtrip has been observed.",
    },
    capabilitiesOffered: [],
    capabilitiesConsumed: [],
    sharedServicesConsumed: [],
    authority: DEFAULT_FEDERATION_AUTHORITY,
    provenance: {
      attribution: k(
        "Published Site identity and URL were read from Sites metadata; readiness state stays in its existing home.",
        observed("Sites get_site metadata inspected 2026-11-27; version 1"),
      ),
      pseudonymousOnly: true,
      supersedes: ["2026-11-24 declaration based only on the delivery plan; current Site publication metadata inspected 2026-11-27."],
    },
    eventHandoff: { contracts: [], direction: "none", idempotency: u("not-yet-declared") },
    health: u("status-unknown", "A live URL was returned by Sites; authenticated access and runtime health were not exercised."),
    compatibility: u("not-yet-declared"),
    releaseStatus: "published",
    lineage: [],
    uncertainty: [
      "The prior missing-URL observation is superseded by Sites publication metadata; authenticated availability remains unverified.",
      "Canonical ownership and any Atlas transport remain unverified.",
    ],
  },
  {
    contract: PRODUCT_FEDERATION_CONTRACT,
    softwareId: "diamond-defend-fortify",
    displayName: "Diamond Defensive App",
    lovableProjectId: k(
      "bec95c8f-0369-45c6-80bb-9dfb0fea11ba",
      declared("production delivery plan #254 (2026-11-24)"),
    ),
    classification: "specialisation",
    embodimentState: "standalone_only",
    canonicalTruthOwner: "unresolved",
    truthOwnerNote: u(
      "status-unknown",
      "The app's domain-truth ownership relative to Diamond Security Suite and Atlas is not established here.",
    ),
    standalone: {
      state: "declared",
      entry: k(
        "https://github.com/hometradescompany-director/diamond-defend-fortify (Lovable project bec95c8f-0369-45c6-80bb-9dfb0fea11ba)",
        declared("production delivery plan #254 (2026-11-24)"),
      ),
      contract: u("not-yet-declared", "The app's own source/runtime contract was not inspected."),
      evidence: [{ source: "Production delivery plan #254 (2026-11-24)", kind: "human" }],
      note: "Distinct from Atlas-local softwareId diamond and the standalone diamond-security-suite core repository.",
    },
    atlasMount: {
      state: "unknown",
      entry: u("status-unknown", "No authenticated Atlas app mount was established here."),
      contract: u("not-yet-declared"),
      evidence: [],
      note: "The app is not equated with the Atlas-local Diamond surface or the Diamond Security Suite core.",
    },
    capabilitiesOffered: [],
    capabilitiesConsumed: [],
    sharedServicesConsumed: [],
    authority: DEFAULT_FEDERATION_AUTHORITY,
    provenance: {
      attribution: k(
        "App project and repository references are declared from the delivery plan; source contents were not retrievable in this pass.",
        declared("production delivery plan #254 (2026-11-24)"),
      ),
      pseudonymousOnly: true,
      supersedes: [],
    },
    eventHandoff: { contracts: [], direction: "none", idempotency: u("not-yet-declared") },
    health: u(
      "status-unknown",
      "The app source and runtime were not independently retrievable in this pass.",
    ),
    compatibility: u("not-yet-declared"),
    releaseStatus: "unknown",
    lineage: [],
    uncertainty: [
      "The project ID and repository are declared from the delivery plan and were not independently retrievable in this pass.",
      "Any relationship between this app and Diamond Security Suite beyond their shared name is unverified.",
      "No production deployment or Atlas event transport is asserted.",
    ],
  },
];

