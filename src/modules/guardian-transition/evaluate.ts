// Guardian transition evaluator (G-ST-001).
//
// A pure adjudicator in the same posture as `@/modules/constitution`, the
// Diamond Threshold Guardian and the Self-Provenance Guardian: given a
// proposal and a requested step it returns a judgement and nothing else. It
// performs no I/O, writes no row, grants no capability and promotes nothing
// on its own authority.
//
// Hard rules this evaluator enforces:
//
//   - Fail closed. Unknown state, unknown kind, unknown subject, missing
//     provenance or ungoverned domain are refusals, never inferences.
//   - No autonomous promotion. `approved` and `applied` require recorded,
//     bound approvals from someone other than the proposer.
//   - Approvals do not widen. An approval is bound to proposal id, target
//     status and revision; a mismatch, an edit, an expiry or a scope change
//     voids it.
//   - Connection is never authority. Permission evidence corroborates a
//     decision; it never substitutes for approval, and a denied decision
//     always refuses.
//   - No irreversible autonomy. `applied` and `rejected` are terminal; the
//     only way forward from `approved` is a witnessed apply or a superseding
//     proposal. Nothing here is ever deleted.
//   - Elysium stays proposed. Kinds touching ungoverned domains may be
//     recorded and held; they can never be approved or applied.
//
// Trust boundary: every input here — approvals, permission evidence, witness
// refs, the clock — is caller-supplied and untrusted. An approval record is
// evidence of a claimed decision, not proof that the approver held authority;
// an authenticated server adapter must verify the approver and the approval's
// provenance before this judgement is relied on. `permitted: true` means
// "consistent with the contract given this evidence"; it is not executable
// permission and must never be used as a capability or authorisation check.

import {
  DOMAIN_GOVERNANCE,
  GUARDIAN_TRANSITION_KINDS,
  GUARDIAN_TRANSITIONS,
  type GuardianApprovalRecord,
  type GuardianEvaluationOutcome,
  type GuardianIdentityRef,
  type GuardianRefusal,
  type GuardianTransitionEvaluation,
  type GuardianTransitionKind,
  type GuardianTransitionProposal,
  type GuardianTransitionRequest,
  type GuardianTransitionStatus,
} from "./types";

const KNOWN_STATUSES = new Set<GuardianTransitionStatus>(
  Object.keys(GUARDIAN_TRANSITIONS) as GuardianTransitionStatus[],
);
const KNOWN_KINDS = new Set<GuardianTransitionKind>(GUARDIAN_TRANSITION_KINDS);

const FAIL_CLOSED =
  "Guardian transitions fail closed: the step is refused and the refusal itself is the record. Nothing was promoted, applied or erased.";

function refusal(code: GuardianRefusal["code"], message: string): GuardianRefusal {
  return { code, message };
}

function evaluation(
  permitted: boolean,
  outcome: GuardianEvaluationOutcome,
  from: GuardianTransitionStatus | "unknown",
  to: GuardianTransitionStatus,
  refusals: GuardianRefusal[],
  satisfied: string[],
  reason: string,
): GuardianTransitionEvaluation {
  return {
    permitted,
    outcome,
    from,
    to,
    refusals,
    satisfied,
    terminal: KNOWN_STATUSES.has(to as GuardianTransitionStatus)
      ? GUARDIAN_TRANSITIONS[to as GuardianTransitionStatus].length === 0
      : false,
    reason,
  };
}

/** The domain a kind speaks to. Kinds and domains are fixed pairs. */
export function domainForKind(kind: GuardianTransitionKind): keyof typeof DOMAIN_GOVERNANCE {
  switch (kind) {
    case "register_availability":
    case "identity_correction":
      return "atlas_register";
    case "mythic_halls_admission":
      return "mythic_halls";
    case "elysium_consideration":
      return "elysium";
  }
}

/**
 * Validate one approval against this proposal and step. Returns refusals; an
 * approval that fails any check counts for nothing.
 */
export function approvalRefusals(
  approval: GuardianApprovalRecord,
  proposal: GuardianTransitionProposal,
  toStatus: GuardianTransitionStatus,
  nowMs: number,
): GuardianRefusal[] {
  const refusals: GuardianRefusal[] = [];
  if (typeof approval.approverId !== "string" || !approval.approverId.trim()) {
    refusals.push(
      refusal(
        "approval-malformed",
        "Approval names no approver. An anonymous approval cannot be distinguished from self-approval and fails closed.",
      ),
    );
  }
  if (!Number.isFinite(nowMs)) {
    refusals.push(
      refusal(
        "approval-malformed",
        `Approval by '${approval.approverId}' cannot be checked for issue or expiry time: the evaluation clock is invalid.`,
      ),
    );
  }
  if (approval.proposalId !== proposal.proposalId) {
    refusals.push(
      refusal(
        "approval-mismatch",
        `Approval by '${approval.approverId}' belongs to proposal '${approval.proposalId}' and cannot authorise '${proposal.proposalId}'.`,
      ),
    );
  }
  if (approval.toStatus !== toStatus) {
    refusals.push(
      refusal(
        "approval-mismatch",
        `Approval by '${approval.approverId}' authorises '${approval.toStatus}' and cannot authorise '${toStatus}'. Approvals do not widen.`,
      ),
    );
  }
  if (approval.proposalRevision !== proposal.revision) {
    refusals.push(
      refusal(
        "approval-superseded",
        `Approval by '${approval.approverId}' was recorded at revision ${approval.proposalRevision}; the proposal is now at revision ${proposal.revision}. An edited proposal needs fresh approval.`,
      ),
    );
  }
  if ((approval.organisationId ?? null) !== (proposal.organisationId ?? null)) {
    refusals.push(
      refusal(
        "approval-scope-mismatch",
        `Approval by '${approval.approverId}' speaks for scope '${approval.organisationId ?? "unscoped"}' and cannot authorise a proposal scoped '${proposal.organisationId ?? "unscoped"}'. Approval never crosses tenancy.`,
      ),
    );
  }
  const issuedMs = Date.parse(approval.approvedAt);
  if (Number.isNaN(issuedMs)) {
    refusals.push(
      refusal(
        "approval-malformed",
        `Approval by '${approval.approverId}' has a malformed issue timestamp; malformed approvals fail closed.`,
      ),
    );
  } else if (issuedMs > nowMs) {
    refusals.push(
      refusal(
        "approval-malformed",
        `Approval by '${approval.approverId}' is future-dated; it cannot be used before its stated issue time.`,
      ),
    );
  }
  if (approval.expiresAt !== undefined) {
    const expiresMs = Date.parse(approval.expiresAt);
    if (Number.isNaN(expiresMs)) {
      refusals.push(
        refusal(
          "approval-malformed",
          `Approval by '${approval.approverId}' has a malformed expiry; malformed approvals fail closed.`,
        ),
      );
    } else if (expiresMs <= nowMs) {
      refusals.push(
        refusal(
          "approval-expired",
          `Approval by '${approval.approverId}' expired at ${approval.expiresAt}. A fresh approval is required.`,
        ),
      );
    }
  }
  if (!approval.provenanceRef?.trim()) {
    refusals.push(
      refusal(
        "approval-provenance-missing",
        `Approval by '${approval.approverId}' records no provenanceRef; an unwitnessed approval is an opinion, not an approval.`,
      ),
    );
  }
  return refusals;
}

/**
 * Pure judgement over one requested step. No I/O, no grant, no side effect.
 */
export function evaluateGuardianTransition(
  request: GuardianTransitionRequest,
): GuardianTransitionEvaluation {
  const { proposal, toStatus } = request;
  const refusals: GuardianRefusal[] = [];
  const satisfied: string[] = [];

  // ---- the clock must be valid before any temporal evidence is weighed -----
  const nowMs =
    request.now === undefined
      ? Date.now()
      : typeof request.now === "string"
        ? Date.parse(request.now)
        : Number.NaN;
  if (!Number.isFinite(nowMs)) {
    return evaluation(
      false,
      "unknown",
      KNOWN_STATUSES.has(proposal.status) ? proposal.status : "unknown",
      toStatus,
      [
        refusal(
          "invalid-evaluation-time",
          `Evaluation time '${String(request.now)}' is malformed. Issue and expiry of approvals cannot be judged against an invalid clock; nothing was adjudicated.`,
        ),
      ],
      satisfied,
      FAIL_CLOSED,
    );
  }

  // ---- fail closed on anything unrecognised ------------------------------
  if (!KNOWN_STATUSES.has(toStatus)) {
    return evaluation(
      false,
      "unknown",
      KNOWN_STATUSES.has(proposal.status) ? proposal.status : "unknown",
      toStatus,
      [
        refusal(
          "unknown-state",
          `Unrecognised target status '${String(toStatus)}'. Statuses are declared, never inferred: ${[...KNOWN_STATUSES].join(", ")}.`,
        ),
      ],
      satisfied,
      FAIL_CLOSED,
    );
  }
  const from: GuardianTransitionStatus | "unknown" = KNOWN_STATUSES.has(proposal.status)
    ? proposal.status
    : "unknown";
  if (from === "unknown") {
    refusals.push(
      refusal(
        "unknown-state",
        `Current state is unknown (declared '${String(proposal.status)}'). Unknown stays unknown; it is never adjudicated into a guess.`,
      ),
    );
  }
  if (!KNOWN_KINDS.has(proposal.kind)) {
    return evaluation(
      false,
      "unknown",
      from,
      toStatus,
      [
        ...refusals,
        refusal(
          "unknown-kind",
          `Unrecognised transition kind '${String(proposal.kind)}'. Kinds are declared: ${GUARDIAN_TRANSITION_KINDS.join(", ")}.`,
        ),
      ],
      satisfied,
      FAIL_CLOSED,
    );
  }
  const kind = proposal.kind;

  // ---- subject identity: present, typed, never conflated ------------------
  const subject: GuardianIdentityRef = proposal.subject ?? {};
  if (!subject.entityId?.trim() && !subject.entityCode?.trim() && !subject.slug?.trim()) {
    refusals.push(
      refusal(
        "unknown-subject",
        "The proposal names no identity. A Guardian transition is always about a named existing identity — UUID primary, cultural code corroborating — never an unnamed one.",
      ),
    );
  } else {
    satisfied.push(
      `Subject identity is typed (${[
        subject.entityId ? "uuid" : null,
        subject.entityCode ? `code ${subject.entityCode}` : null,
        subject.slug ? `slug ${subject.slug}` : null,
      ]
        .filter(Boolean)
        .join(", ")}); identifiers are referenced, never renumbered.`,
    );
  }

  // ---- lifecycle legality ---------------------------------------------------
  if (from !== "unknown") {
    if (GUARDIAN_TRANSITIONS[from].length === 0) {
      refusals.push(
        refusal(
          "illegal-transition",
          `'${from}' is terminal. The record stands as history; no step may leave it.`,
        ),
      );
    } else if (!GUARDIAN_TRANSITIONS[from].includes(toStatus)) {
      refusals.push(
        refusal(
          "illegal-transition",
          `'${from}' → '${toStatus}' is not a declared transition. Legal steps from '${from}': ${GUARDIAN_TRANSITIONS[from].join(", ")}.`,
        ),
      );
    } else {
      satisfied.push(`'${from}' → '${toStatus}' is a declared transition.`);
    }
  }

  // ---- domain governance: Elysium stays proposed -----------------------------
  const domain = DOMAIN_GOVERNANCE[domainForKind(kind)];
  if (!domain.approved) {
    if (toStatus === "approved" || toStatus === "applied") {
      refusals.push(
        refusal(
          "ungoverned-domain",
          `${domainForKind(kind)} has no approved governance. ${domain.note} The proposal may be recorded and held; it may not be approved or applied.`,
        ),
      );
    } else {
      satisfied.push(
        `${domainForKind(kind)} is a proposed domain; the step '${toStatus}' records consideration without admission. ${domain.note}`,
      );
    }
  } else {
    satisfied.push(`Domain '${domainForKind(kind)}' has live governance.`);
  }

  // ---- witness provenance -----------------------------------------------------
  if (!proposal.witness?.provenanceRef?.trim()) {
    refusals.push(
      refusal(
        "missing-provenance",
        "The proposal records no witness provenanceRef. Missing evidence fails closed; intent is not evidence.",
      ),
    );
  } else {
    satisfied.push(`Witness provenance recorded: ${proposal.witness.provenanceRef}.`);
  }

  // ---- no self-approval ---------------------------------------------------------
  const proposer = typeof proposal.proposedBy === "string" ? proposal.proposedBy.trim() : "";
  if (
    proposal.approvals.some(
      (a) =>
        a.proposalId === proposal.proposalId &&
        typeof a.approverId === "string" &&
        a.approverId.trim() === proposer,
    )
  ) {
    refusals.push(
      refusal(
        "self-approval",
        `Proposer '${proposal.proposedBy}' may not approve their own proposal. Self-approval is void.`,
      ),
    );
  }

  // ---- approval burden ---------------------------------------------------------
  const needsApproval = toStatus === "approved" || toStatus === "applied";
  if (needsApproval) {
    const usable = proposal.approvals.filter(
      (a) => approvalRefusals(a, proposal, toStatus, nowMs).length === 0,
    );
    if (usable.length === 0) {
      refusals.push(
        refusal(
          "no-approval",
          `No recorded approval authorises '${toStatus}' at revision ${proposal.revision}. No autonomous promotion: the step waits for a witnessed approval.`,
        ),
      );
    } else {
      satisfied.push(
        `${usable.length} bound approval(s) authorise '${toStatus}' at revision ${proposal.revision}.`,
      );
    }
  }

  // ---- permission evidence: corroboration, never authority --------------------
  if (proposal.permission) {
    switch (proposal.permission.decision) {
      case "denied":
        refusals.push(
          refusal(
            "permission-denied",
            `The permission spine denied this step${proposal.permission.permissionKey ? ` for key '${proposal.permission.permissionKey}'` : ""}: ${proposal.permission.reason ?? "no reason recorded"}. A denial is never overridden here.`,
          ),
        );
        break;
      case "requires_approval":
        if (!proposal.permission.approvalRequestId) {
          refusals.push(
            refusal(
              "permission-unknown",
              `The permission spine requires an approval request${proposal.permission.permissionKey ? ` for key '${proposal.permission.permissionKey}'` : ""}, and none is referenced.`,
            ),
          );
        } else {
          satisfied.push(
            `Permission requires approval; approval request '${proposal.permission.approvalRequestId}' is referenced from the existing approval_requests spine.`,
          );
        }
        break;
      case "allowed":
        satisfied.push(
          `Permission evidence recorded as 'allowed'${proposal.permission.permissionKey ? ` for key '${proposal.permission.permissionKey}'` : ""}. Recorded as corroboration only — it is not an authority grant.`,
        );
        break;
      case "unknown":
        refusals.push(
          refusal(
            "permission-unknown",
            "Permission evidence is 'unknown'. Where a permission decision is claimed at all, unknown fails closed.",
          ),
        );
        break;
      default:
        refusals.push(
          refusal(
            "permission-unknown",
            `Permission evidence carries an unrecognised decision '${String((proposal.permission as { decision?: unknown }).decision)}'. Decisions are declared (allowed, denied, requires_approval, unknown); anything else fails closed.`,
          ),
        );
    }
  } else {
    satisfied.push(
      "No permission evidence was attached; the adjudication stands on approval and provenance alone.",
    );
  }

  if (refusals.length > 0) {
    return evaluation(
      false,
      from === "unknown" ? "unknown" : "rejected",
      from,
      toStatus,
      refusals,
      satisfied,
      FAIL_CLOSED,
    );
  }

  const outcome: GuardianEvaluationOutcome =
    toStatus === "held" ? "held" : toStatus === "rejected" ? "rejected" : "permitted";
  return evaluation(
    true,
    outcome,
    from,
    toStatus,
    [],
    satisfied,
    toStatus === "held"
      ? "Deliberation is held pending evidence or review. Held is a pause, never a verdict."
      : toStatus === "rejected"
        ? "Rejection is recorded and terminal. The record is kept; the identity is untouched."
        : `Step '${from}' → '${toStatus}' is permitted and must be witnessed onto the audit record.`,
  );
}

/**
 * Canonical replay fingerprint of a request: every security-relevant field of
 * the intent, in a fixed order, with absent values typed as null. The caller's
 * clock (`now`) is excluded — a retry happens later by definition. Approvals
 * are order-insensitive; everything else is compared exactly, never trimmed or
 * normalised, so any material change is a different intent.
 */
export function replayFingerprint(request: GuardianTransitionRequest): string {
  const p = request.proposal;
  const approvals = (Array.isArray(p.approvals) ? p.approvals : [])
    .map((a) =>
      JSON.stringify([
        a.approverId ?? null,
        a.proposalId ?? null,
        a.toStatus ?? null,
        a.proposalRevision ?? null,
        a.organisationId ?? null,
        a.provenanceRef ?? null,
        a.approvedAt ?? null,
        a.expiresAt ?? null,
      ]),
    )
    .sort();
  return JSON.stringify([
    "guardian-transition/replay/v1",
    p.clientRequestRef ?? null,
    p.proposalId ?? null,
    p.revision ?? null,
    p.status ?? null,
    request.toStatus ?? null,
    p.kind ?? null,
    [p.subject?.entityId ?? null, p.subject?.entityCode ?? null, p.subject?.slug ?? null],
    p.organisationId ?? null,
    p.requestedAvailability ?? null,
    p.supersedes ?? null,
    p.proposedBy ?? null,
    approvals,
    p.permission
      ? [
          p.permission.decision ?? null,
          p.permission.permissionKey ?? null,
          p.permission.approvalRequestId ?? null,
        ]
      : null,
    [p.witness?.provenanceRef ?? null, p.witness?.eventRef ?? null],
  ]);
}

/** What the ledger keeps for replay comparison. */
export interface GuardianReplayRecord {
  clientRequestRef: string;
  fingerprint: string;
}

/**
 * Replay check for the ledger. A retried step carrying the same
 * clientRequestRef must be identical in its complete security-relevant intent
 * (see `replayFingerprint`); an exact retry is acknowledged with no new
 * effect, and any divergence — or a reference that is missing or does not
 * match — is a replay conflict, refused outright.
 */
export function classifyReplay(
  request: GuardianTransitionRequest,
  recorded: GuardianReplayRecord | null,
): "fresh" | "idempotent-replay" | "replay-conflict" {
  if (!recorded) return "fresh";
  const ref = request.proposal.clientRequestRef;
  if (
    typeof ref !== "string" ||
    !ref.trim() ||
    typeof recorded.clientRequestRef !== "string" ||
    recorded.clientRequestRef !== ref
  ) {
    return "replay-conflict";
  }
  return recorded.fingerprint === replayFingerprint(request)
    ? "idempotent-replay"
    : "replay-conflict";
}
