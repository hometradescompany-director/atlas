import type { ApprovalRequestRow } from "../types";

export type ApprovalDecisionStatus = "approved" | "rejected";

export interface ApprovalStanding {
  id: string;
  requested_by: string;
  status: string;
}

export type ApprovalBoundaryRefusalCode =
  "request-not-pending" | "self-approval-forbidden" | "approver-role-required";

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
