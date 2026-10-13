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

/**
 * Parse the supported ISO-8601 profile: extended calendar date and time,
 * seconds from 00–59, optional 1–3 digit fractional seconds, and an explicit
 * `Z` or ±HH:MM zone. Years are 0001–9999, calendar dates must exist, and
 * offsets are limited to ±14:00 (`-00:00` is rejected as an unknown offset).
 * Locale dates, zone-less values and Date.parse's implementation-specific
 * inputs are deliberately rejected.
 */
function parseIso8601Timestamp(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/.exec(
      value,
    );
  if (!match) return null;

  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction, zone] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (
    year < 1 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth[month - 1] ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return null;
  }

  let offsetMinutes = 0;
  if (zone !== "Z") {
    const offset = /^([+-])(\d{2}):(\d{2})$/.exec(zone);
    if (!offset) return null;
    const offsetHours = Number(offset[2]);
    const offsetRemainder = Number(offset[3]);
    if (
      offsetHours > 14 ||
      offsetRemainder > 59 ||
      (offsetHours === 14 && offsetRemainder !== 0) ||
      (offset[1] === "-" && offsetHours === 0 && offsetRemainder === 0)
    ) {
      return null;
    }
    const sign = offset[1] === "+" ? 1 : -1;
    offsetMinutes = sign * (offsetHours * 60 + offsetRemainder);
  }

  const milliseconds = Number((fraction ?? "").padEnd(3, "0").slice(0, 3));
  const utc = new Date(0);
  utc.setUTCFullYear(year, month - 1, day);
  utc.setUTCHours(hour, minute, second, milliseconds);
  return utc.getTime() - offsetMinutes * 60_000;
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
        "Approval has no approver identity; blank approver IDs fail closed.",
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
  const issuedMs = parseIso8601Timestamp(approval.approvedAt);
  if (issuedMs === null || !Number.isFinite(nowMs)) {
    refusals.push(
      refusal(
        "approval-malformed",
        `Approval by '${approval.approverId}' has a malformed issue timestamp or evaluation clock; malformed approvals fail closed.`,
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
    const expiresMs = parseIso8601Timestamp(approval.expiresAt);
    if (expiresMs === null) {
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
  const nowMs = parseIso8601Timestamp(
    request.now === undefined ? new Date().toISOString() : request.now,
  );
  const refusals: GuardianRefusal[] = [];
  const satisfied: string[] = [];

  if (nowMs === null) {
    return evaluation(
      false,
      "unknown",
      KNOWN_STATUSES.has(proposal.status) ? proposal.status : "unknown",
      toStatus,
      [
        refusal(
          "invalid-clock",
          "Evaluation clock must be a valid ISO-8601 timestamp with an explicit UTC or numeric offset.",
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
  if (
    proposal.approvals.some(
      (a) =>
        a.proposalId === proposal.proposalId &&
        typeof a.approverId === "string" &&
        typeof proposal.proposedBy === "string" &&
        a.approverId.trim() === proposal.proposedBy.trim(),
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
            `Permission evidence has an unrecognised decision '${String(proposal.permission.decision)}'. Unknown decisions fail closed.`,
          ),
        );
        break;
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
 * Replay check for the ledger. A retried step needs the same nonblank
 * clientRequestRef and versioned intent fingerprint; only the evaluation
 * clock and insignificant reason whitespace/Unicode normalization may differ.
 */
function stableReplayPayload(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) =>
    entry && typeof entry === "object" && !Array.isArray(entry)
      ? Object.fromEntries(Object.entries(entry).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : entry,
  );
}

function normalizeReason(reason: unknown): unknown {
  if (typeof reason !== "string") return reason;
  const normalized = reason.normalize("NFC").trim().replace(/\s+/gu, " ");
  return normalized || undefined;
}

/** A deterministic, versioned representation of all replay-relevant intent. */
export function replayFingerprint(request: GuardianTransitionRequest): string {
  const { now: _now, ...intent } = request;
  const approvals = [...intent.proposal.approvals].sort((a, b) =>
    stableReplayPayload(a) < stableReplayPayload(b)
      ? -1
      : stableReplayPayload(a) > stableReplayPayload(b)
        ? 1
        : 0,
  );
  return stableReplayPayload({
    version: "guardian-transition/replay/v1",
    request: {
      ...intent,
      proposal: {
        ...intent.proposal,
        reason: normalizeReason(intent.proposal.reason),
        approvals,
      },
    },
  });
}

export function classifyReplay(
  request: GuardianTransitionRequest,
  recorded: { clientRequestRef: string; fingerprint: string } | null,
): "fresh" | "idempotent-replay" | "replay-conflict" {
  if (!recorded) return "fresh";
  const requestRef = request.proposal.clientRequestRef;
  const same =
    typeof requestRef === "string" &&
    Boolean(requestRef.trim()) &&
    requestRef === recorded.clientRequestRef &&
    replayFingerprint(request) === recorded.fingerprint;
  return same ? "idempotent-replay" : "replay-conflict";
}
