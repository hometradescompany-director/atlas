import type { ApprovalRequestRow } from "../types";

export type ApprovalDecisionStatus = "approved" | "rejected";

export interface ApprovalStanding {
  id: string;
  requested_by: string;
  status: string;
  /**
   * Owning business (MIG-0087). When present on the standing, authority is the
   * actor's business-scoped standing, never a global role. NULL fails closed.
   */
  organisation_id?: string | null;
}

export type ApprovalBoundaryRefusalCode =
  | "request-not-pending"
  | "self-approval-forbidden"
  | "approver-role-required"
  | "business-identity-required"
  | "business-approver-required";

export interface ApprovalBoundaryRefusal {
  code: ApprovalBoundaryRefusalCode;
  reason: string;
}

export interface ApprovalBoundaryDecision {
  allowed: boolean;
  refusals: readonly ApprovalBoundaryRefusal[];
}

const APPROVER_ROLES = new Set(["owner", "admin"]);

interface PendingDecisionQuery {
  eq(column: string, value: string): PendingDecisionQuery;
  select(columns?: string): PendingDecisionQuery;
  maybeSingle(): Promise<{
    data: ApprovalRequestRow | null;
    error: { message: string } | null;
  }>;
}

interface ApprovalDecisionClient {
  from(table: "approval_requests"): {
    update(
      values: Pick<ApprovalRequestRow, "status" | "decision_reason" | "approver_id" | "decided_at">,
    ): PendingDecisionQuery;
  };
}

export function evaluateApprovalDecision(input: {
  request: ApprovalStanding;
  decisionActorId: string;
  decisionActorRoles: readonly string[];
  /** Result of can_decide_approval_in(request.organisation_id) for the actor. */
  decisionActorBusinessAuthority?: boolean;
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

  if ("organisation_id" in input.request) {
    if (!input.request.organisation_id) {
      refusals.push({
        code: "business-identity-required",
        reason: `Approval request ${input.request.id} has no verifiable business and cannot be decided.`,
      });
    } else if (input.decisionActorBusinessAuthority !== true) {
      refusals.push({
        code: "business-approver-required",
        reason:
          "Approval decisions require owner/admin standing in the request's business as your active business, or an explicit delegation from it.",
      });
    }
  } else if (!input.decisionActorRoles.some((role) => APPROVER_ROLES.has(role))) {
    refusals.push({
      code: "approver-role-required",
      reason: "Approval decisions require an owner or admin role resolved at decision time.",
    });
  }

  return { allowed: refusals.length === 0, refusals };
}

export async function updatePendingApprovalDecision(
  supabase: ApprovalDecisionClient,
  userId: string,
  requestId: string,
  status: ApprovalDecisionStatus,
  reason: string | null,
) {
  const { data, error } = await supabase
    .from("approval_requests")
    .update({
      status,
      decision_reason: reason,
      approver_id: userId,
      decided_at: new Date().toISOString(),
    })
    .eq("id", requestId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data)
    throw new Error(
      "Approval request changed before the decision could be recorded; re-read and decide again.",
    );
  return data;
}
