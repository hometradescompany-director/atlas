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

export type PermissionExecutionBlockCode = "permission-denied" | "approval-required";

export interface PermissionExecutionStanding {
  allowed: boolean;
  requires_approval: boolean;
  reason: string;
}

export interface PermissionExecutionDecision {
  allowed: boolean;
  block: PermissionExecutionBlockCode | null;
  reason: string;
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

/**
 * Convert a permission lookup into execution authority.
 *
 * A positive permission result that still requires approval is deliberately
 * not executable authority. The approval path must be crossed separately.
 * Ported from draft #69.
 */
export function evaluatePermissionExecution(
  standing: PermissionExecutionStanding,
): PermissionExecutionDecision {
  if (!standing.allowed) {
    return {
      allowed: false,
      block: "permission-denied",
      reason: standing.reason || "Permission denied.",
    };
  }
  if (standing.requires_approval) {
    return {
      allowed: false,
      block: "approval-required",
      reason: "Permission is conditional: an independent approval is required before execution.",
    };
  }
  return { allowed: true, block: null, reason: standing.reason };
}

export const APPROVAL_CONTROL_PLANE_INVARIANTS: readonly string[] = [
  "Content is not authorization: a plan, payload, proposal or approval request is data until an authorised actor decides.",
  "A requester cannot satisfy the approval gate on their own request.",
  "Approval authority is re-resolved at decision time; stale or ambient authority is not inherited from the request.",
  "A decided request is single-use and cannot be replayed into a second decision.",
  "A permission that requires approval is not execution authority until the separate approval boundary is crossed.",
];
