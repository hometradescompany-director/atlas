// Guardian transition contract (G-ST-001) — shared types.
//
// This module governs one narrow question: may a *proposed* transition about
// an existing Atlas identity advance one step? It is an adjudication ledger
// contract, not a store of identity. The canonical identity record remains
// `public.entity_register` (UUID primary key, unique cultural `entity_code`);
// nothing here renumbers, migrates or duplicates it.
//
// Two vocabularies are deliberately kept apart:
//
//   Register availability — entity_register.status: 'active' | 'dormant'.
//     Whether an identity currently hangs in the hall. Existing, untouched.
//
//   Transition adjudication — GuardianTransitionStatus below. Whether a
//     proposal about an identity has been heard, answered or applied.
//     This module owns only the second one.
//
// A proposal can be *approved* without being *applied*: approval answers the
// question, application is a separate witnessed act. An approved register
// availability change never implies curatorial or commemorative admission.
// Domains (Mythic Halls; Elysium) are not truth stores — Elysium in
// particular remains a proposed curatorial/commemorative domain pending its
// own separate governance and evidence rules.

/** Adjudication lifecycle of a transition proposal. */
export type GuardianTransitionStatus =
  | "candidate" // drafted, never submitted; not yet adjudicatable
  | "proposed" // submitted; awaiting decision
  | "held" // deliberation paused for evidence or review; not a verdict
  | "approved" // decision recorded; still inert until an apply proposal lands
  | "rejected" // terminal refusal; the record is kept, never erased
  | "superseded" // replaced by a newer proposal; history, never edited
  | "applied"; // terminal: the approved change was witnessed onto the register

export const GUARDIAN_TRANSITION_STATUSES: readonly GuardianTransitionStatus[] = [
  "candidate",
  "proposed",
  "held",
  "approved",
  "rejected",
  "superseded",
  "applied",
];

/**
 * Every legal transition. Absence from this table is refusal: an unlisted
 * pair is never inferred, and the current state being *unknown* is itself a
 * refusal, never a guess.
 */
export const GUARDIAN_TRANSITIONS: Readonly<
  Record<GuardianTransitionStatus, readonly GuardianTransitionStatus[]>
> = {
  candidate: ["proposed"],
  proposed: ["held", "approved", "rejected", "superseded"],
  held: ["proposed", "superseded"], // released back, or superseded while paused
  approved: ["applied", "superseded"], // application requires its own proposal
  rejected: [], // terminal
  superseded: [], // terminal
  applied: [], // terminal
};

/** What a proposal is about. Admission is never availability, and vice versa. */
export type GuardianTransitionKind =
  | "register_availability" // entity_register active/dormant only
  | "mythic_halls_admission" // curatorial admission to the hall; no identity mint
  | "elysium_consideration" // consideration only: Elysium is a proposed domain
  | "identity_correction"; // name/epithet/prompt corrections; codes and UUIDs never change

export const GUARDIAN_TRANSITION_KINDS: readonly GuardianTransitionKind[] = [
  "register_availability",
  "mythic_halls_admission",
  "elysium_consideration",
  "identity_correction",
];

/**
 * Curatorial/commemorative domains a proposal may concern. `"atlas_register"`
 * is the existing register; the others are *proposed* domains only. Neither is
 * an identity store, and connection to either is never authority.
 */
export type GuardianDomain = "atlas_register" | "mythic_halls" | "elysium";

/**
 * Elysium has no approved governance or evidence rules. Until a separate,
 * reviewed decision establishes them, Elysium proposals may be recorded but
 * can never be approved or applied: consideration is recorded, admission is
 * refused. Mythic Halls is bounded the same way until its own governance is
 * ratified.
 */
export const DOMAIN_GOVERNANCE: Readonly<
  Record<GuardianDomain, { approved: boolean; note: string }>
> = {
  atlas_register: {
    approved: true,
    note: "The existing entity_register availability surface; the only domain with live governance.",
  },
  mythic_halls: {
    approved: false,
    note: "Curatorial domain; not the canonical identity store. Bounded pending ratified governance.",
  },
  elysium: {
    approved: false,
    note: "Proposed curatorial/commemorative domain. No governance or evidence rules are approved; consideration may be recorded, admission may not.",
  },
};

/** Existing register availability. `unknown` is typed, never inferred. */
export type RegisterAvailability = "active" | "dormant" | "unknown";

/**
 * Identity reference carried by a proposal. UUID is the primary key; the
 * cultural code (e.g. HEL-HIS-000001) is corroborating evidence. When both
 * are supplied they must agree with the register; either may be absent and
 * the absence is typed.
 */
export interface GuardianIdentityRef {
  entityId?: string;
  entityCode?: string;
  slug?: string;
}

/**
 * A recorded approval. Approvals are bound, scoped and expiring. In this pure
 * evaluator an approval is untrusted, caller-supplied evidence: nothing here
 * authenticates the approver or proves they held authority. An authenticated
 * server adapter must verify that before relying on any evaluation.
 */
export interface GuardianApprovalRecord {
  approverId: string;
  /** Proposal this approval belongs to. An approval for another proposal is void here. */
  proposalId: string;
  /** The decision this approval authorises. Approvals never authorise a different step. */
  toStatus: GuardianTransitionStatus;
  /** Proposal revision at approval time. Any later edit voids the approval. */
  proposalRevision: number;
  /** Organisation scope the approval speaks for; must match the proposal's scope. */
  organisationId?: string | null;
  /** Where the approval itself is recorded, so the decision can be re-derived. */
  provenanceRef?: string;
  approvedAt: string;
  expiresAt?: string;
  reason?: string;
}

/** Optional permission evidence, mirroring the existing Mr Permissions spine. */
export interface GuardianPermissionEvidence {
  decision: "allowed" | "denied" | "requires_approval" | "unknown";
  /** Existing permission key vocabulary, e.g. a companions module key. */
  permissionKey?: string;
  /** approval_requests row when the decision was granted through one. */
  approvalRequestId?: string;
  reason?: string;
}

/** Witness provenance for the step. Missing refs fail closed. */
export interface GuardianWitnessEvidence {
  provenanceRef?: string;
  /** system_events name when the step is witnessed onto the event spine. */
  eventRef?: string;
}

/** A proposal as recorded in the ledger. Records are append-only; edits arrive as superseding proposals with a bumped revision. */
export interface GuardianTransitionProposal {
  proposalId: string;
  /** 1 at first submission; each superseding proposal increments it. */
  revision: number;
  kind: GuardianTransitionKind;
  subject: GuardianIdentityRef;
  status: GuardianTransitionStatus;
  proposedBy: string;
  proposedAt: string;
  /** Organisation scope the proposal speaks to; null means unscoped, not universal. */
  organisationId?: string | null;
  reason?: string;
  /** For register_availability: the requested availability. */
  requestedAvailability?: Exclude<RegisterAvailability, "unknown">;
  /** The proposal this one replaces. Supersession is a reference, never an edit. */
  supersedes?: string;
  approvals: readonly GuardianApprovalRecord[];
  permission?: GuardianPermissionEvidence;
  witness?: GuardianWitnessEvidence;
  /** Idempotency handle supplied by the caller; retries never double-apply. */
  clientRequestRef?: string;
}

/** Why a step was refused. Codes are stable so callers can match on them. */
export type GuardianRefusalCode =
  | "unknown-state"
  | "unknown-kind"
  | "unknown-subject"
  | "illegal-transition"
  | "ungoverned-domain"
  | "self-approval"
  | "no-approval"
  | "approval-mismatch"
  | "approval-superseded"
  | "approval-expired"
  | "approval-malformed"
  | "approval-scope-mismatch"
  | "approval-provenance-missing"
  | "permission-denied"
  | "permission-unknown"
  | "missing-provenance"
  | "invalid-evaluation-time"
  | "replay-conflict";

export interface GuardianRefusal {
  code: GuardianRefusalCode;
  message: string;
}

export type GuardianEvaluationOutcome =
  | "permitted" // the step may be taken and recorded
  | "held" // decision paused awaiting evidence or review
  | "rejected" // refused on the merits; record kept
  | "unknown" // unrecognised input; nothing was adjudicated
  | "idempotent-replay"; // exact replay of a recorded step; no new effect

export interface GuardianTransitionEvaluation {
  /**
   * The step is consistent with the contract on the evidence supplied. This
   * is a judgement, not executable permission: it grants no capability and
   * must not be used as an authorisation check on its own.
   */
  permitted: boolean;
  outcome: GuardianEvaluationOutcome;
  from: GuardianTransitionStatus | "unknown";
  to: GuardianTransitionStatus;
  refusals: GuardianRefusal[];
  /** Constraints that were satisfied — the positive half of the record. */
  satisfied: string[];
  /** True when the target state is terminal after this step. */
  terminal: boolean;
  reason: string;
}

/**
 * What a caller may ask for. Note what is absent: no actor authority claims,
 * no "allowed" flag. Permission evidence arrives only as a decision recorded
 * by the existing permission spine; it is corroboration, never authority in
 * itself.
 */
export interface GuardianTransitionRequest {
  proposal: GuardianTransitionProposal;
  /** The status this step moves to. `applied` means witness the approved change. */
  toStatus: GuardianTransitionStatus;
  /** ISO-8601 evaluation time. Defaults to the current clock; a malformed value fails closed. */
  now?: string;
}

/** What the ledger answers with. Every attempt is recorded, permitted or not. */
export interface GuardianTransitionAuditRecord {
  requestId: string;
  clientRequestRef?: string;
  at: string;
  proposalId: string;
  revision: number;
  kind: GuardianTransitionKind | "unrecognised";
  subject: GuardianIdentityRef;
  organisationId?: string | null;
  from: GuardianTransitionStatus | "unknown";
  to: GuardianTransitionStatus;
  outcome: GuardianEvaluationOutcome;
  refusals: GuardianRefusal[];
  satisfied: string[];
  /** system_events ref when the step is witnessed; absence is typed. */
  eventRef?: string;
  /** How this record was kept. No durable table exists yet; say so honestly. */
  persistence: "durable" | "non-persistent-mock";
  persistenceNote: string;
}
