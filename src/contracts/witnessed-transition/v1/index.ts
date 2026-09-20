// WitnessedTransition/v1 — transport-neutral continuity envelope.
//
// V2 release-candidate rule:
//   describe consequential transitions across existing Atlas primitives without
//   creating a sixth spine layer, second event stream, second relationship
//   graph, or duplicate evidence store.
//
// Ownership:
// - Events remain canonical in their source systems / system_events.
// - Relationships remain in the existing relationship substrate.
// - Witness remains the tamper-evident observation package.
// - This contract is a pure projection and validation surface.

import { deriveHeartbeat, type HeartbeatPolicy, type HeartbeatReading } from "@/modules/auditability/lib/heartbeat";
import { k, u, type Field } from "@/modules/software/types";
import type { SystemEventRow } from "@/modules/steward/types";
import type { EvidenceBundle } from "@/witness/core/bundle";
import type { LedgerEntry } from "@/witness/protocol/types";

export const WITNESSED_TRANSITION_CONTRACT = "WitnessedTransition/v1" as const;

export type TransitionRefKind =
  | "system_event"
  | "witness_entry"
  | "witness_hash"
  | "witness_bundle"
  | "git_commit"
  | "git_blob"
  | "git_tree"
  | "identity"
  | "outcome"
  | "external";

export interface TransitionRef {
  readonly kind: TransitionRefKind;
  readonly id: string;
}

export type EvidenceStanding =
  | "observed"
  | "declared"
  | "derived"
  | "contested"
  | "unknown";

export interface TransitionEvidenceRef {
  readonly kind:
    | "source_record"
    | "witness_chain"
    | "content_digest"
    | "git_receipt"
    | "provenance"
    | "authority"
    | "relationship"
    | "outcome";
  readonly ref: string;
  readonly standing: EvidenceStanding;
  readonly note?: string;
}

export interface TransitionRelationshipRef {
  readonly from: TransitionRef;
  readonly to: TransitionRef;
  readonly relation: string;
  readonly standing: EvidenceStanding;
}

export type ActorStanding =
  | "authenticated"
  | "device_attested"
  | "identified"
  | "declared"
  | "unknown";

export type AuthorityStanding = "not_required" | "evidenced" | "declared" | "unknown";

export interface TransitionSource {
  readonly system: string;
  /** Stable source-system receipt/reference, not copied source content. */
  readonly receipt: Field<string>;
  /** Digest/object identity when the source supplies one. */
  readonly digest: Field<string>;
  /** Exact selector/route needed to reacquire the full source representation. */
  readonly recoveryRoute: Field<string>;
}

export interface WitnessedTransitionEnvelope {
  readonly contract: typeof WITNESSED_TRANSITION_CONTRACT;
  readonly envelopeId: string;
  readonly transitionId: string;
  readonly source: TransitionSource;
  readonly actor: {
    readonly ref: Field<string>;
    readonly standing: ActorStanding;
  };
  readonly affectedIdentityRefs: Field<readonly string[]>;
  /** Represented-world/source occurrence time. Never inferred from arrival order. */
  readonly occurredAt: Field<string>;
  /** When the transition was observed/recorded by the current source. */
  readonly observedAt: Field<string>;
  readonly predecessorRefs: Field<readonly TransitionRef[]>;
  readonly priorStateDigest: Field<string>;
  readonly contentDigest: Field<string>;
  readonly relationshipRefs: Field<readonly TransitionRelationshipRef[]>;
  readonly evidenceRefs: Field<readonly TransitionEvidenceRef[]>;
  readonly authority: {
    readonly consequential: boolean;
    readonly standing: AuthorityStanding;
    readonly permissionRef: Field<string>;
  };
  readonly uncertainty: readonly string[];
  readonly outcomeRefs: Field<readonly TransitionRef[]>;
}

export interface TransitionViolation {
  readonly transitionId: string;
  readonly rule: string;
  readonly detail: string;
}

const observed = (source: string) => ({ source, confidence: "observed" as const });
const declared = (source: string) => ({ source, confidence: "declared" as const });

function known<T>(value: T, source: string): Field<T> {
  return k(value, observed(source));
}

function declaredField<T>(value: T, source: string): Field<T> {
  return k(value, declared(source));
}

function unknown<T>(question: string): Field<T> {
  return u<T>("status-unknown", question);
}

function neverExisted<T>(question: string): Field<T> {
  return u<T>("never-existed", question);
}

function fieldKnown<T>(field: Field<T>): field is Extract<Field<T>, { kind: "known" }> {
  return field.kind === "known";
}

function nonEmptyKnown(field: Field<string>): boolean {
  return fieldKnown(field) && field.value.trim().length > 0;
}

/**
 * Structural validation only. It does not decide whether the underlying claim
 * is true; it checks whether a transition is attributable and recoverable
 * enough for the standing it claims.
 */
export function validateWitnessedTransition(
  envelope: WitnessedTransitionEnvelope,
): TransitionViolation[] {
  const violations: TransitionViolation[] = [];
  const fail = (rule: string, detail: string) =>
    violations.push({ transitionId: envelope.transitionId, rule, detail });

  if (envelope.contract !== WITNESSED_TRANSITION_CONTRACT) {
    fail("contract-version", `Unexpected contract tag: ${String(envelope.contract)}`);
  }
  if (!envelope.envelopeId.trim()) fail("identity", "envelopeId must be non-empty.");
  if (!envelope.transitionId.trim()) fail("identity", "transitionId must be non-empty.");
  if (!envelope.source.system.trim()) fail("source", "source.system must be non-empty.");

  if (fieldKnown(envelope.source.recoveryRoute) && !envelope.source.recoveryRoute.value.trim()) {
    fail("recovery", "A known recovery route cannot be blank.");
  }

  if (fieldKnown(envelope.evidenceRefs) && envelope.evidenceRefs.value.some((e) => !e.ref.trim())) {
    fail("evidence", "Evidence references must be non-empty.");
  }

  if (fieldKnown(envelope.relationshipRefs)) {
    for (const rel of envelope.relationshipRefs.value) {
      if (!rel.from.id.trim() || !rel.to.id.trim() || !rel.relation.trim()) {
        fail("relationship", "Known relationship references require non-empty endpoints and relation.");
      }
    }
  }

  if (envelope.authority.consequential) {
    if (!nonEmptyKnown(envelope.source.receipt)) {
      fail("source-receipt", "A consequential transition requires an attributable source receipt.");
    }
    if (!fieldKnown(envelope.actor.ref) || envelope.actor.standing === "unknown") {
      fail("actor", "A consequential transition requires an attributable actor/emitter.");
    }
    if (!fieldKnown(envelope.relationshipRefs)) {
      fail(
        "relationship",
        "A consequential transition must either name its relationships or explicitly establish an assessed empty set.",
      );
    }
    if (!fieldKnown(envelope.evidenceRefs) || envelope.evidenceRefs.value.length === 0) {
      fail("evidence", "A consequential transition requires at least one evidence reference.");
    }
    if (
      envelope.authority.standing === "unknown" ||
      envelope.authority.standing === "not_required" ||
      !nonEmptyKnown(envelope.authority.permissionRef)
    ) {
      fail(
        "authority",
        "A consequential transition requires explicit present-tense authority evidence.",
      );
    }
    if (!nonEmptyKnown(envelope.source.recoveryRoute)) {
      fail(
        "recovery",
        "A consequential transition cannot be V2-grade while its source representation is unrecoverable.",
      );
    }
  }

  return violations;
}

export interface SystemEventTransitionOptions {
  readonly consequential?: boolean;
  readonly authorityPermissionRef?: string;
  readonly predecessorRefs?: readonly TransitionRef[];
  readonly relationshipRefs?: readonly TransitionRelationshipRef[];
  readonly outcomeRefs?: readonly TransitionRef[];
  readonly sourceDigest?: string;
  readonly recoveryRoute?: string;
}

/**
 * Pure projection from the canonical system event spine.
 * The event payload is deliberately not copied into the envelope.
 */
export function systemEventToWitnessedTransition(
  row: SystemEventRow,
  options: SystemEventTransitionOptions = {},
): WitnessedTransitionEnvelope {
  const transitionRef: TransitionRef = { kind: "system_event", id: row.id };
  const affected =
    row.cell_kind && row.cell_id ? [`${row.cell_kind}:${row.cell_id}`] : null;

  const inferredRelationships: readonly TransitionRelationshipRef[] | null = affected
    ? [
        {
          from: transitionRef,
          to: { kind: "identity", id: affected[0]! },
          relation: "affects",
          standing: "observed",
        },
      ]
    : null;

  const consequential = options.consequential ?? false;
  const permissionRef = options.authorityPermissionRef?.trim();

  return {
    contract: WITNESSED_TRANSITION_CONTRACT,
    envelopeId: `wte:system_event:${row.id}`,
    transitionId: row.id,
    source: {
      system: "atlas.system_events",
      receipt: known(`system_events:id=${row.id}`, "system_events.id"),
      digest: options.sourceDigest
        ? known(options.sourceDigest, "caller-supplied source digest")
        : unknown("system_events does not store a content digest for this row."),
      recoveryRoute: known(
        options.recoveryRoute ?? `system_events:id=${row.id}`,
        options.recoveryRoute ? "caller-supplied recovery route" : "system_events primary-key selector",
      ),
    },
    actor: {
      ref: row.actor_user_id
        ? known(row.actor_user_id, "system_events.actor_user_id")
        : unknown("system_events.actor_user_id is null for this event."),
      standing: row.actor_user_id ? "identified" : "unknown",
    },
    affectedIdentityRefs: affected
      ? known(affected, "system_events.cell_kind + cell_id")
      : unknown("This system event does not identify an affected cell."),
    occurredAt: known(row.occurred_at, "system_events.occurred_at"),
    observedAt: known(row.created_at, "system_events.created_at"),
    predecessorRefs: options.predecessorRefs
      ? declaredField(options.predecessorRefs, "caller-supplied predecessor references")
      : unknown("No predecessor relation was supplied; occurrence order is not inferred from arrival order."),
    priorStateDigest: unknown("system_events does not expose a prior-state digest on this row."),
    contentDigest: options.sourceDigest
      ? known(options.sourceDigest, "caller-supplied source digest")
      : unknown("No source content digest was supplied."),
    relationshipRefs: options.relationshipRefs
      ? declaredField(options.relationshipRefs, "caller-supplied relationship references")
      : inferredRelationships
        ? known(inferredRelationships, "system_events cell relationship")
        : unknown("No relationship could be derived from cell_kind/cell_id."),
    evidenceRefs: known(
      [
        {
          kind: "source_record",
          ref: `system_events:${row.id}`,
          standing: "observed",
          note: "Canonical Atlas event row; payload remains in the source record.",
        },
      ],
      "system_events row",
    ),
    authority: {
      consequential,
      standing: consequential ? (permissionRef ? "evidenced" : "unknown") : "not_required",
      permissionRef: consequential
        ? permissionRef
          ? declaredField(permissionRef, "caller-supplied present authority")
          : unknown("Consequential event has no present-tense authority reference.")
        : neverExisted("Non-consequential projection does not require an authority grant."),
    },
    uncertainty: [
      ...(row.actor_user_id ? [] : ["Actor identity is not present on the source event."]),
      ...(affected ? [] : ["Affected identity is not represented by cell_kind/cell_id."]),
      ...(options.sourceDigest ? [] : ["Source content digest is unavailable on the event row."]),
    ],
    outcomeRefs: options.outcomeRefs
      ? declaredField(options.outcomeRefs, "caller-supplied outcome references")
      : unknown("No outcome/consequence references were supplied."),
  };
}

export interface WitnessEntryTransitionOptions {
  readonly consequential?: boolean;
  readonly authorityPermissionRef?: string;
  /** Exact store/bundle selector capable of reacquiring the full entry. */
  readonly recoveryRoute?: string;
  readonly outcomeRefs?: readonly TransitionRef[];
}

/**
 * Pure projection from a tamper-evident Witness ledger entry.
 * recordedAt is preserved as observation time; it is never promoted into
 * represented-world occurrence time.
 */
export function witnessEntryToWitnessedTransition(
  entry: LedgerEntry,
  options: WitnessEntryTransitionOptions = {},
): WitnessedTransitionEnvelope {
  const currentRef: TransitionRef = { kind: "witness_entry", id: entry.entryId };
  const predecessorRefs: readonly TransitionRef[] = entry.previousEntryHash
    ? [{ kind: "witness_hash", id: entry.previousEntryHash }]
    : [];

  const relationships: readonly TransitionRelationshipRef[] = entry.previousEntryHash
    ? [
        {
          from: currentRef,
          to: { kind: "witness_hash", id: entry.previousEntryHash },
          relation: "follows",
          standing: "observed",
        },
      ]
    : [];

  const consequential = options.consequential ?? false;
  const permissionRef = options.authorityPermissionRef?.trim();
  const signaturePresent = !entry.signature.absent;

  return {
    contract: WITNESSED_TRANSITION_CONTRACT,
    envelopeId: `wte:witness_entry:${entry.entryId}`,
    transitionId: entry.entryId,
    source: {
      system: "witness",
      receipt: known(`witness-entry:${entry.entryId}`, "Witness LedgerEntry.entryId"),
      digest: known(entry.entryHash, "Witness LedgerEntry.entryHash"),
      recoveryRoute: options.recoveryRoute
        ? declaredField(options.recoveryRoute, "caller-supplied Witness recovery route")
        : unknown("The containing Witness store/bundle recovery selector was not supplied."),
    },
    actor: {
      ref: known(entry.deviceId, "Witness LedgerEntry.deviceId"),
      standing: signaturePresent ? "device_attested" : "identified",
    },
    affectedIdentityRefs: unknown(
      "Witness subjects are observation labels, not automatically Atlas identity references.",
    ),
    occurredAt: unknown(
      "Witness recordedAt is observation/recording time and cannot be promoted to occurrence time.",
    ),
    observedAt: known(entry.recordedAt, "Witness LedgerEntry.recordedAt"),
    predecessorRefs: known(predecessorRefs, "Witness previousEntryHash"),
    priorStateDigest: unknown(
      "Witness previousEntryHash identifies the predecessor entry, not the represented prior state.",
    ),
    contentDigest: known(entry.entryHash, "Witness entry hash"),
    relationshipRefs: known(relationships, "Witness hash-chain relation"),
    evidenceRefs: known(
      [
        {
          kind: "source_record",
          ref: `witness-entry:${entry.entryId}`,
          standing: "observed",
        },
        {
          kind: "content_digest",
          ref: entry.entryHash,
          standing: "observed",
        },
        ...(signaturePresent
          ? [
              {
                kind: "witness_chain" as const,
                ref: `device:${entry.deviceId}`,
                standing: "observed" as const,
                note: "Entry carries a device signature; chain verification remains a separate operation.",
              },
            ]
          : []),
      ],
      "Witness ledger entry",
    ),
    authority: {
      consequential,
      standing: consequential ? (permissionRef ? "evidenced" : "unknown") : "not_required",
      permissionRef: consequential
        ? permissionRef
          ? declaredField(permissionRef, "caller-supplied present authority")
          : unknown("Consequential transition has no present-tense authority reference.")
        : neverExisted("Observation-only Witness entries do not require mutation authority."),
    },
    uncertainty: signaturePresent
      ? []
      : ["Witness entry identifies a device but carries typed absence for its signature."],
    outcomeRefs: options.outcomeRefs
      ? declaredField(options.outcomeRefs, "caller-supplied outcome references")
      : unknown("Witness entry carries no Atlas outcome projection by itself."),
  };
}

/** Bounded evidence projection from a Witness export. No entries/media are copied. */
export function evidenceRefsFromWitnessBundle(
  bundle: EvidenceBundle,
): readonly TransitionEvidenceRef[] {
  return [
    {
      kind: "witness_chain",
      ref: `witness-bundle:${bundle.bundleId}`,
      standing: bundle.verification.intact ? "observed" : "contested",
      note: bundle.verification.intact
        ? `Verified chain with ${bundle.verification.entryCount} entries.`
        : `Verification reported ${bundle.verification.findings.length} finding(s).`,
    },
    ...(bundle.headHash
      ? [
          {
            kind: "content_digest" as const,
            ref: bundle.headHash,
            standing: bundle.verification.intact ? ("observed" as const) : ("contested" as const),
            note: "Witness bundle head hash.",
          },
        ]
      : []),
  ];
}

export interface GitObjectReceipt {
  readonly repository: string;
  readonly kind: "commit" | "blob" | "tree";
  readonly oid: string;
  readonly path?: string;
}

/** Git object identity becomes source/provenance reference, never copied content. */
export function gitReceiptToTransitionSource(receipt: GitObjectReceipt): {
  readonly source: TransitionSource;
  readonly evidence: TransitionEvidenceRef;
  readonly ref: TransitionRef;
} {
  const kind: TransitionRefKind =
    receipt.kind === "commit" ? "git_commit" : receipt.kind === "blob" ? "git_blob" : "git_tree";
  const selector = `${receipt.repository}@${receipt.oid}${receipt.path ? `:${receipt.path}` : ""}`;
  return {
    source: {
      system: "git",
      receipt: known(selector, "Git object receipt"),
      digest: known(receipt.oid, "Git object identity"),
      recoveryRoute: known(selector, "Git repository/object selector"),
    },
    evidence: {
      kind: "git_receipt",
      ref: selector,
      standing: "observed",
    },
    ref: { kind, id: selector },
  };
}

export interface MaterializedMutationReceipt {
  readonly mutationId: string;
  readonly sourceSystem: string;
  readonly receipt: Field<string>;
  readonly consequential: boolean;
}

export type OrphanStanding = "witnessed" | "orphaned" | "indeterminate";

export interface OrphanProjection {
  readonly mutationId: string;
  readonly standing: OrphanStanding;
  readonly transitionId: string | null;
  readonly reason: string;
}

/**
 * Read-only orphan detector. It compares supplied materialized mutation
 * receipts to supplied envelopes and stores nothing.
 */
export function projectOrphanedTransitions(
  mutations: readonly MaterializedMutationReceipt[],
  envelopes: readonly WitnessedTransitionEnvelope[],
): readonly OrphanProjection[] {
  return mutations.map((mutation) => {
    const byId = envelopes.find((e) => e.transitionId === mutation.mutationId);
    if (byId) {
      return {
        mutationId: mutation.mutationId,
        standing: "witnessed" as const,
        transitionId: byId.transitionId,
        reason: "Transition identity is present in the witnessed envelope set.",
      };
    }

    if (!fieldKnown(mutation.receipt)) {
      return {
        mutationId: mutation.mutationId,
        standing: "indeterminate" as const,
        transitionId: null,
        reason: "Mutation receipt is typed unknown, so absence cannot be distinguished from lookup failure.",
      };
    }

    const byReceipt = envelopes.find(
      (e) => fieldKnown(e.source.receipt) && e.source.receipt.value === mutation.receipt.value,
    );
    if (byReceipt) {
      return {
        mutationId: mutation.mutationId,
        standing: "witnessed" as const,
        transitionId: byReceipt.transitionId,
        reason: "Source receipt resolves to a witnessed envelope.",
      };
    }

    return {
      mutationId: mutation.mutationId,
      standing: "orphaned" as const,
      transitionId: null,
      reason: mutation.consequential
        ? "Consequential materialized mutation has a source receipt but no witnessed envelope."
        : "Materialized mutation has a source receipt but no witnessed envelope.",
    };
  });
}

export interface ContinuitySignal {
  readonly identityRef: string;
  readonly transitionIds: readonly string[];
  readonly eventCount: number;
  readonly sourceSystems: readonly string[];
  readonly relationshipCount: number;
  /**
   * A signal only. True means recurrence spans distinct declared source
   * systems and may be handed to incubation for review. Distinct systems are
   * not automatically independent evidence. This never creates/promotes a
   * registry or identity.
   */
  readonly candidateSignal: boolean;
}

/** Read-only raw-event continuity clustering. No registry creation. */
export function projectContinuitySignals(
  envelopes: readonly WitnessedTransitionEnvelope[],
): readonly ContinuitySignal[] {
  const grouped = new Map<
    string,
    { transitionIds: string[]; sources: Set<string>; relationshipCount: number }
  >();

  for (const envelope of envelopes) {
    if (!fieldKnown(envelope.affectedIdentityRefs)) continue;
    const relationshipCount = fieldKnown(envelope.relationshipRefs)
      ? envelope.relationshipRefs.value.length
      : 0;
    for (const identityRef of envelope.affectedIdentityRefs.value) {
      const current = grouped.get(identityRef) ?? {
        transitionIds: [],
        sources: new Set<string>(),
        relationshipCount: 0,
      };
      current.transitionIds.push(envelope.transitionId);
      current.sources.add(envelope.source.system);
      current.relationshipCount += relationshipCount;
      grouped.set(identityRef, current);
    }
  }

  return [...grouped.entries()]
    .map(([identityRef, value]) => ({
      identityRef,
      transitionIds: [...value.transitionIds].sort(),
      eventCount: value.transitionIds.length,
      sourceSystems: [...value.sources].sort(),
      relationshipCount: value.relationshipCount,
      candidateSignal: value.transitionIds.length >= 2 && value.sources.size >= 2,
    }))
    .sort((a, b) => a.identityRef.localeCompare(b.identityRef));
}

export type WitnessIntegrityStanding = "witnessed" | "degraded" | "unobserved";

export interface WitnessIntegrityProjection {
  readonly standing: WitnessIntegrityStanding;
  readonly heartbeat: HeartbeatReading;
  readonly violations: readonly TransitionViolation[];
}

/**
 * Heartbeat integration proof: reuse the existing liveness derivation over the
 * envelope's observation time, then layer transition-integrity standing beside
 * it. No clock or liveness store is created here.
 */
export function deriveWitnessIntegrity(
  envelope: WitnessedTransitionEnvelope,
  policy: HeartbeatPolicy,
  now?: Date,
): WitnessIntegrityProjection {
  const observedAt = fieldKnown(envelope.observedAt) ? envelope.observedAt.value : null;
  const heartbeat = deriveHeartbeat({ lastObservedAt: observedAt, policy, now });
  const violations = validateWitnessedTransition(envelope);
  const standing: WitnessIntegrityStanding = !observedAt
    ? "unobserved"
    : violations.length > 0
      ? "degraded"
      : "witnessed";
  return { standing, heartbeat, violations };
}
