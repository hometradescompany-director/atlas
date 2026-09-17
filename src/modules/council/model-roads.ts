// ModelAdapterManifest/v0 — the roads into the Model Commons.
//
// This layer exists because the external AI ecosystem can be large without the
// Council becoming large. Providers, routers, models and agents are represented
// as declarative adapter/offering records. A Council residence is OPTIONAL.
//
// The separation is deliberate:
//   provider/API -> adapter -> offering -> optional residence -> optional Council turn
//
// None of those arrows grants authority. An observed adapter does not make an
// offering trusted; an offering does not become a resident; a resident does not
// become connected; and a connected Council seat still remains advisory only.

import { COUNCIL_SEATS } from "./seats";
import type { CouncilSeatId } from "./types";

export const MODEL_ADAPTER_CONTRACT = "ModelAdapterManifest/v0" as const;
export const MODEL_ROAD_NETWORK_METAPHOR = "roads-to-rivendell" as const;

export type AdapterStanding = "observed" | "declared" | "unverified" | "retired";
export type OfferingStanding = "observed" | "declared" | "unverified" | "retired";

export type ModelTransportProtocol =
  | "openai-compatible-chat"
  | "anthropic-messages"
  | "google-generate-content"
  | "mcp"
  | "a2a"
  | "http-json"
  | "sdk"
  | "unknown";

export type OfferingKind =
  | "foundation-model"
  | "specialist-model"
  | "agent"
  | "router"
  | "embedding-model"
  | "media-model"
  | "unknown";

export type ModelCapability =
  | "respond_text"
  | "reason"
  | "code"
  | "tool_calling"
  | "search"
  | "vision"
  | "image_generation"
  | "audio_input"
  | "audio_output"
  | "video"
  | "embeddings"
  | "agentic_task"
  | "unknown";

export type SemanticEnvelope = "natural-language" | "json" | "hir" | "hsn" | "native" | "unknown";

/**
 * One transport family. Adapter ids are infrastructure identities, not model
 * identities. Secrets are referenced by ENVIRONMENT VARIABLE NAME only.
 */
export interface ModelProviderAdapter {
  id: string;
  providerId: string;
  protocol: ModelTransportProtocol;
  /** Public/non-secret endpoint description only. */
  endpoint: string;
  requiredEnvNames: readonly string[];
  standing: AdapterStanding;
  evidence: readonly string[];
  notes?: string;
}

/**
 * One callable or discoverable model/agent offering behind an adapter.
 * providerModelId is intentionally a string rather than a union so catalogues
 * can grow to thousands of entries without changing the type system.
 */
export interface ModelOffering {
  id: string;
  adapterId: string;
  providerModelId: string;
  kind: OfferingKind;
  capabilities: readonly ModelCapability[];
  standing: OfferingStanding;
  evidence: readonly string[];
  notes?: string;
}

export type RoadStanding = "observed" | "declared" | "unverified" | "retired";
export type RoadClass = "direct" | "gateway" | "external-agent" | "discovery-only";

/**
 * A road says how an offering may approach Atlas. seatId is optional by design:
 * the long tail can be represented without manufacturing Council identities.
 */
export interface ModelRoad {
  id: string;
  offeringId: string;
  seatId?: CouncilSeatId;
  roadClass: RoadClass;
  ingress: SemanticEnvelope;
  egress: SemanticEnvelope;
  standing: RoadStanding;
  evidence: readonly string[];
  notes?: string;
}

/**
 * Seed only what this repository can currently evidence. The manifest is meant
 * to be populated by later discovery/import passes, not by guessing the wider
 * ecosystem from popularity lists.
 */
export const MODEL_PROVIDER_ADAPTERS: readonly ModelProviderAdapter[] = [
  {
    id: "adapter.lovable-ai-gateway.chat",
    providerId: "lovable-ai-gateway",
    protocol: "openai-compatible-chat",
    endpoint: "https://ai.gateway.lovable.dev/v1/chat/completions",
    requiredEnvNames: ["LOVABLE_API_KEY"],
    standing: "observed",
    evidence: [
      "src/modules/council/council.server.ts",
      "src/lib/ai-gateway.server.ts",
      "src/routes/api/chat.ts",
    ],
    notes: "Observed gateway transport. This is not the Lovable build agent itself.",
  },
];

export const MODEL_OFFERINGS: readonly ModelOffering[] = [
  {
    id: "offering.google.gemini-3-flash-preview.via-lovable",
    adapterId: "adapter.lovable-ai-gateway.chat",
    providerModelId: "google/gemini-3-flash-preview",
    kind: "foundation-model",
    capabilities: ["respond_text"],
    standing: "observed",
    evidence: ["src/modules/council/seats.ts", "src/routes/api/chat.ts"],
    notes: "Only the evidenced Council capability is declared here; additional model capabilities are not inferred.",
  },
];

export const MODEL_ROADS: readonly ModelRoad[] = [
  {
    id: "road.gemini.via-lovable-gateway",
    offeringId: "offering.google.gemini-3-flash-preview.via-lovable",
    seatId: "gemini",
    roadClass: "gateway",
    ingress: "natural-language",
    egress: "natural-language",
    standing: "observed",
    evidence: ["src/modules/council/council.server.ts", "src/modules/council/seats.ts"],
    notes: "Existing Council/v0 path, represented here as the first normalized road record.",
  },
];

export interface ModelRoadViolation {
  code:
    | "DUPLICATE_ADAPTER_ID"
    | "DUPLICATE_OFFERING_ID"
    | "DUPLICATE_ROAD_ID"
    | "UNKNOWN_ADAPTER"
    | "UNKNOWN_OFFERING"
    | "UNKNOWN_SEAT"
    | "OBSERVED_WITHOUT_EVIDENCE"
    | "SECRET_VALUE_SHAPED_ENV_NAME";
  id: string;
  detail: string;
}

const looksLikeSecretValue = (value: string): boolean =>
  value.includes(" ") || value.includes("=") || value.startsWith("sk-") || value.startsWith("Bearer ");

/** Structural validator. Zero findings is the asserted manifest state. */
export function modelRoadViolations(
  adapters: readonly ModelProviderAdapter[] = MODEL_PROVIDER_ADAPTERS,
  offerings: readonly ModelOffering[] = MODEL_OFFERINGS,
  roads: readonly ModelRoad[] = MODEL_ROADS,
): ModelRoadViolation[] {
  const out: ModelRoadViolation[] = [];
  const adapterIds = new Set<string>();
  const offeringIds = new Set<string>();
  const roadIds = new Set<string>();
  const seatIds = new Set(COUNCIL_SEATS.map((seat) => seat.id));

  for (const adapter of adapters) {
    if (adapterIds.has(adapter.id)) {
      out.push({ code: "DUPLICATE_ADAPTER_ID", id: adapter.id, detail: "Adapter id declared more than once." });
    }
    adapterIds.add(adapter.id);
    if (adapter.standing === "observed" && adapter.evidence.length === 0) {
      out.push({ code: "OBSERVED_WITHOUT_EVIDENCE", id: adapter.id, detail: "Observed adapter has no evidence." });
    }
    for (const envName of adapter.requiredEnvNames) {
      if (looksLikeSecretValue(envName)) {
        out.push({
          code: "SECRET_VALUE_SHAPED_ENV_NAME",
          id: adapter.id,
          detail: `Configuration entry must be an environment variable name only: ${envName}`,
        });
      }
    }
  }

  for (const offering of offerings) {
    if (offeringIds.has(offering.id)) {
      out.push({ code: "DUPLICATE_OFFERING_ID", id: offering.id, detail: "Offering id declared more than once." });
    }
    offeringIds.add(offering.id);
    if (!adapterIds.has(offering.adapterId)) {
      out.push({ code: "UNKNOWN_ADAPTER", id: offering.id, detail: `Unknown adapter ${offering.adapterId}.` });
    }
    if (offering.standing === "observed" && offering.evidence.length === 0) {
      out.push({ code: "OBSERVED_WITHOUT_EVIDENCE", id: offering.id, detail: "Observed offering has no evidence." });
    }
  }

  for (const road of roads) {
    if (roadIds.has(road.id)) {
      out.push({ code: "DUPLICATE_ROAD_ID", id: road.id, detail: "Road id declared more than once." });
    }
    roadIds.add(road.id);
    if (!offeringIds.has(road.offeringId)) {
      out.push({ code: "UNKNOWN_OFFERING", id: road.id, detail: `Unknown offering ${road.offeringId}.` });
    }
    if (road.seatId && !seatIds.has(road.seatId)) {
      out.push({ code: "UNKNOWN_SEAT", id: road.id, detail: `Unknown Council seat ${road.seatId}.` });
    }
    if (road.standing === "observed" && road.evidence.length === 0) {
      out.push({ code: "OBSERVED_WITHOUT_EVIDENCE", id: road.id, detail: "Observed road has no evidence." });
    }
  }

  return out;
}

export interface ModelRoadSnapshotEntry {
  road: ModelRoad;
  offering: ModelOffering;
  adapter: ModelProviderAdapter;
}

/** Resolve roads without invoking them. This is topology, not a router. */
export function modelRoadSnapshot(
  adapters: readonly ModelProviderAdapter[] = MODEL_PROVIDER_ADAPTERS,
  offerings: readonly ModelOffering[] = MODEL_OFFERINGS,
  roads: readonly ModelRoad[] = MODEL_ROADS,
): ModelRoadSnapshotEntry[] {
  const adapterById = new Map(adapters.map((adapter) => [adapter.id, adapter]));
  const offeringById = new Map(offerings.map((offering) => [offering.id, offering]));

  return roads.flatMap((road) => {
    const offering = offeringById.get(road.offeringId);
    if (!offering) return [];
    const adapter = adapterById.get(offering.adapterId);
    if (!adapter) return [];
    return [{ road, offering, adapter }];
  });
}

export const MODEL_ROAD_INVARIANTS: readonly string[] = [
  "The adapter manifest describes roads; it does not invoke them.",
  "Provider, adapter, offering, residence and Council seat are separate identities.",
  "An offering may exist with no Model Commons residence and no Council seat.",
  "Adding thousands of offerings must not require adding thousands of Council seat ids.",
  "Observed records require evidence; unknown ecosystem entries are imported as unverified rather than promoted by popularity.",
  "Secret values never enter the manifest; only configuration names may be declared.",
  "Road standing does not grant authority, routing priority, trust or spending rights.",
  "HIR/HSN may become semantic envelopes when their package seam is established; their names here do not assert that runtime integration exists today.",
];
