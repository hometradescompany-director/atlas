// Holonata Rolling Cipher v0
//
// A pure semantic-compression contract for human shorthand over existing Atlas
// truth. This is NOT encryption and it is NOT a new source of truth.
//
// WHAT THIS OWNS
//   Versioned bindings between compact human markers (colour, number, acronym,
//   codename) and references to already-owned topology/timeline/source meanings.
//
// WHAT THIS KNOWS (but does not own)
//   Topologies, causal timelines, relationships, evidence and provenance owned
//   elsewhere in Atlas. Bindings point at those identities; they never copy them.
//
// WHAT IT EMITS
//   Nothing in v0. This module is pure/declarative. A future persisted binding
//   workflow may emit events through the existing event spine.
//
// WHAT RELATIONSHIPS IT MAINTAINS
//   epoch -> predecessor epoch
//   marker binding -> meaning reference(s)
//   rebinding -> superseded binding
//
// INVARIANT: historical utterances decode against the epoch active when they
// were uttered. Rolling the cipher appends a successor binding; it never rewrites
// yesterday's meaning.

import type { ProvenanceRef } from "./types";

export const HOLONATA_CIPHER_CONTRACT = "HolonataRollingCipher/v0" as const;

export type CipherChannel = "color" | "number" | "acronym" | "codename";
export type CipherBindingStanding = "reserved" | "candidate" | "bound" | "superseded";

/**
 * Epistemic vocabulary for the spoken envelope.
 * "noticed_salience" is descriptive language only. It does not promote Salience
 * to an Atlas primitive and this module has no dependency on the incubating
 * Salience doctrine.
 */
export type BirdieEpistemicStanding =
  | "noticed_salience"
  | "interpretation"
  | "hypothesis"
  | "evidence"
  | "causality"
  | "unresolved";

export type CipherMeaningKind =
  | "topology"
  | "causal_timeline"
  | "source_family"
  | "semantic_family"
  | "relationship_path"
  | "composite";

export interface CipherMeaningRef {
  kind: CipherMeaningKind;
  /** Opaque reference to an identity owned elsewhere. */
  ref: string;
}

export interface CipherBinding {
  id: string;
  channel: CipherChannel;
  token: string;
  standing: CipherBindingStanding;
  meaningRefs: readonly CipherMeaningRef[];
  /** Earlier binding ids explicitly replaced by this one. */
  supersedes: readonly string[];
  provenance: readonly ProvenanceRef[];
  note?: string;
}

export interface CipherEpoch {
  id: string;
  /** Offset-aware ISO timestamp. */
  beginsAt: string;
  predecessorId?: string;
  bindings: readonly CipherBinding[];
}

export interface CipherMarker {
  channel: CipherChannel;
  token: string;
}

export interface CipherPacket {
  /** Human utterance retained as provenance, not parsed into truth. */
  utterance: string;
  /** Event/utterance time determines which epoch governs decoding. */
  at: string;
  markers: readonly CipherMarker[];
}

export type CipherResolutionStatus = "unbound" | "candidate" | "bound" | "unknown";

export interface CipherResolution {
  marker: CipherMarker;
  status: CipherResolutionStatus;
  bindingId?: string;
  meaningRefs: readonly CipherMeaningRef[];
  epochId?: string;
}

export interface DecodedCipherPacket {
  packet: CipherPacket;
  resolutions: readonly CipherResolution[];
  /**
   * The birdie phrase itself carries no evidence or causal promotion.
   * The epistemic ceiling remains interpretation until separate evidence is
   * attached by the owning Atlas substrate.
   */
  epistemicCeiling: "interpretation";
}

export const BIRDIE_ENVELOPE = {
  marker: "birdie",
  canonicalPhrase: "a little birdie told me",
  operation: ["noticed_salience", "interpretation"] as const,
  assertsExternalMessenger: false,
  assertsEvidence: false,
  assertsCausality: false,
  epistemicCeiling: "interpretation" as const,
  note:
    "Jarrod's shorthand: something became salient, he noticed that salience, then interpreted it. Later evidence may support, weaken, contradict or leave the interpretation unresolved.",
} as const;

const declared = (source: string): ProvenanceRef => ({
  source,
  confidence: "declared",
});

/**
 * Bootstrap epoch. Blue is intentionally RESERVED BUT UNBOUND.
 * Jarrod prospectively named "a little blue birdie told me" as an example that
 * will eventually carry a mapped meaning, but no mapping was assigned yet.
 */
export const HOLONATA_CIPHER_EPOCHS: readonly CipherEpoch[] = [
  {
    id: "holonata.cipher.epoch.2026-09-21.bootstrap",
    beginsAt: "2026-09-21T18:24:00+10:00",
    bindings: [
      {
        id: "holonata.cipher.color.blue.reserved",
        channel: "color",
        token: "blue",
        standing: "reserved",
        meaningRefs: [],
        supersedes: [],
        provenance: [
          declared(
            "2026-09-21 ChatGPT conversation: prospective 'little blue birdie' topology/timeline marker",
          ),
        ],
        note:
          "Reserved prospectively. Do not infer which topology, timeline or source family blue means until Jarrod explicitly binds it.",
      },
    ],
  },
] as const;

const keyOf = (channel: CipherChannel, token: string): string =>
  `${channel}:${token.trim().toLowerCase()}`;

const epochTime = (epoch: CipherEpoch): number => Date.parse(epoch.beginsAt);

export function activeCipherEpochs(
  at: string,
  epochs: readonly CipherEpoch[] = HOLONATA_CIPHER_EPOCHS,
): readonly CipherEpoch[] {
  const t = Date.parse(at);
  if (!Number.isFinite(t)) return [];
  return [...epochs]
    .filter((epoch) => epochTime(epoch) <= t)
    .sort((a, b) => epochTime(a) - epochTime(b));
}

/**
 * Resolve a marker under the historical epoch active at utterance time.
 * Later rebindings do not alter earlier resolutions.
 */
export function resolveCipherMarker(
  marker: CipherMarker,
  at: string,
  epochs: readonly CipherEpoch[] = HOLONATA_CIPHER_EPOCHS,
): CipherResolution {
  const key = keyOf(marker.channel, marker.token);
  let winner: { binding: CipherBinding; epoch: CipherEpoch } | undefined;

  for (const epoch of activeCipherEpochs(at, epochs)) {
    for (const binding of epoch.bindings) {
      if (keyOf(binding.channel, binding.token) === key) {
        winner = { binding, epoch };
      }
    }
  }

  if (!winner) {
    return { marker, status: "unknown", meaningRefs: [] };
  }

  const { binding, epoch } = winner;
  const status: CipherResolutionStatus =
    binding.standing === "bound"
      ? "bound"
      : binding.standing === "candidate"
        ? "candidate"
        : "unbound";

  return {
    marker,
    status,
    bindingId: binding.id,
    meaningRefs: binding.meaningRefs,
    epochId: epoch.id,
  };
}

export function decodeCipherPacket(
  packet: CipherPacket,
  epochs: readonly CipherEpoch[] = HOLONATA_CIPHER_EPOCHS,
): DecodedCipherPacket {
  return {
    packet,
    resolutions: packet.markers.map((marker) => resolveCipherMarker(marker, packet.at, epochs)),
    epistemicCeiling: BIRDIE_ENVELOPE.epistemicCeiling,
  };
}

export interface CipherInvariantViolation {
  rule: string;
  detail: string;
}

/**
 * Structural guardrails for a rolling vocabulary:
 * - epochs are chronological and predecessor-linked;
 * - bindings are unique within an epoch;
 * - a rebinding explicitly supersedes the previous binding;
 * - reserved markers stay meaning-free;
 * - bound markers point somewhere real;
 * - every binding carries provenance.
 */
export function validateCipherEpochs(
  epochs: readonly CipherEpoch[] = HOLONATA_CIPHER_EPOCHS,
): CipherInvariantViolation[] {
  const violations: CipherInvariantViolation[] = [];
  const ordered = [...epochs].sort((a, b) => epochTime(a) - epochTime(b));
  const seenEpochIds = new Set<string>();
  const latestByMarker = new Map<string, CipherBinding>();

  for (let i = 0; i < ordered.length; i += 1) {
    const epoch = ordered[i];
    const t = epochTime(epoch);
    if (!Number.isFinite(t)) {
      violations.push({ rule: "valid-epoch-time", detail: epoch.id });
    }
    if (seenEpochIds.has(epoch.id)) {
      violations.push({ rule: "unique-epoch-id", detail: epoch.id });
    }
    seenEpochIds.add(epoch.id);

    const expectedPredecessor = i === 0 ? undefined : ordered[i - 1]?.id;
    if (epoch.predecessorId !== expectedPredecessor) {
      violations.push({
        rule: "predecessor-chain",
        detail: `${epoch.id} expected ${expectedPredecessor ?? "<none>"}, got ${epoch.predecessorId ?? "<none>"}`,
      });
    }

    const localKeys = new Set<string>();
    for (const binding of epoch.bindings) {
      const key = keyOf(binding.channel, binding.token);
      if (localKeys.has(key)) {
        violations.push({ rule: "unique-marker-per-epoch", detail: `${epoch.id}:${key}` });
      }
      localKeys.add(key);

      if (binding.provenance.length === 0) {
        violations.push({ rule: "binding-has-provenance", detail: binding.id });
      }
      if (binding.standing === "reserved" && binding.meaningRefs.length !== 0) {
        violations.push({ rule: "reserved-is-unbound", detail: binding.id });
      }
      if (binding.standing === "bound" && binding.meaningRefs.length === 0) {
        violations.push({ rule: "bound-has-meaning", detail: binding.id });
      }

      const previous = latestByMarker.get(key);
      if (previous && !binding.supersedes.includes(previous.id)) {
        violations.push({
          rule: "rebind-declares-supersession",
          detail: `${binding.id} must supersede ${previous.id}`,
        });
      }
      latestByMarker.set(key, binding);
    }
  }

  return violations;
}
