import type { ApprovalRequestRow } from "../types";

export type ApprovalDecisionStatus = "approved" | "rejected";

export interface ApprovalStanding {
  id: string;
  requested_by: string;
  status: string;
  /**
   * Owning business (MIG-0087). Required: authority is the actor's
   * business-scoped standing, never a global role. NULL, empty or omitted
   * fails closed; there is no legacy global-role path.
   */
  organisation_id: string | null;
}

export type ApprovalBoundaryRefusalCode =
  | "request-not-pending"
  | "self-approval-forbidden"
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
  /**
   * Result of can_decide_approval_in(request.organisation_id) for the actor.
   * Only a literal `true` grants authority.
   */
  decisionActorBusinessAuthority: boolean;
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

  // Fail closed on omitted, null or empty business identity. Untyped callers
  // that drop the field get the same refusal as a legacy row.
  const organisationId: unknown = (input.request as Partial<ApprovalStanding>).organisation_id;
  if (typeof organisationId !== "string" || organisationId.trim() === "") {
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
 * Evaluate permission-lookup standing as an advisory preflight only.
 *
 * This helper is not an enforcement path: existing can() and
 * requirePermission() do not invoke it. It receives no approval receipt or
 * approval-state input and cannot recognise a granted approval. A conditional
 * lookup remains blocked here; callers must use the separate business-scoped
 * approval path and its independent execution checks. A positive result here
 * alone is not sufficient evidence that a specific action is authorised.
 * Ported from draft #69 through #333.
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
  "A permission that requires approval is not execution authority; this advisory helper does not enforce the existing permission paths or recognise an approved request.",
];
