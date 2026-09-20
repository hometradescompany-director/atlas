// Approval control-plane boundary.
//
// Plans, payloads and approval requests are data. None of them may promote
// themselves into authority. A consequential decision needs a distinct,
// currently-authorised human actor at decision time.

export type ApprovalDecisionStatus = "approved" | "rejected";

export interface ApprovalStanding {
  id: string;
  requested_by: string;
  status: string;
}

export type ApprovalBoundaryRefusalCode =
  | "request-not-pending"
  | "self-approval-forbidden"
  | "approver-role-required";

export interface ApprovalBoundaryRefusal {
  code: ApprovalBoundaryRefusalCode;
  reason: string;
}

export interface ApprovalBoundaryDecision {
  allowed: boolean;
  refusals: readonly ApprovalBoundaryRefusal[];
}

const APPROVER_ROLES = new Set(["owner", "admin"]);

/**
 * Decide whether an approval request may cross from requested -> decided.
 *
 * This is intentionally pure. Database/RLS remains the enforcement substrate,
 * while this function makes the semantic/control-plane boundary explicit and
 * regression-testable.
 */
export function evaluateApprovalDecision(input: {
  request: ApprovalStanding;
  decisionActorId: string;
  decisionActorRoles: readonly string[];
}): ApprovalBoundaryDecision {
  const refusals: ApprovalBoundaryRefusal[] = [];

  if (input.request.status !== "pending") {
    refusals.push({
      code: "request-not-pending",
      reason: `Approval request ${input.request.id} is already '${input.request.status}' and cannot be decided again.`,
    });
  }

  if (input.request.requested_by === input.decisionActorId) {
    refusals.push({
      code: "self-approval-forbidden",
      reason: "The actor who requested an approval may not approve or reject that same request.",
    });
  }

  if (!input.decisionActorRoles.some((role) => APPROVER_ROLES.has(role))) {
    refusals.push({
      code: "approver-role-required",
      reason: "Approval decisions require an owner or admin role resolved at decision time.",
    });
  }

  return { allowed: refusals.length === 0, refusals };
}

export const APPROVAL_CONTROL_PLANE_INVARIANTS: readonly string[] = [
  "Content is not authorization: a plan, payload, proposal or approval request is data until an authorised actor decides.",
  "A requester cannot satisfy the approval gate on their own request.",
  "Approval authority is re-resolved at decision time; stale or ambient authority is not inherited from the request.",
  "A decided request is single-use and cannot be replayed into a second decision.",
];
