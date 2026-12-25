import { describe, expect, it } from "vitest";
import {
  APPROVAL_CONTROL_PLANE_INVARIANTS,
  evaluateApprovalDecision,
  evaluatePermissionExecution,
  updatePendingApprovalDecision,
} from "../approval-boundary";
import type { ApprovalRequestRow } from "../../types";

const pending = {
  id: "approval-1",
  requested_by: "requester-1",
  status: "pending",
};

describe("approval decision boundary", () => {
  it("allows a distinct owner to decide a pending request", () => {
    expect(
      evaluateApprovalDecision({
        request: pending,
        decisionActorId: "owner-1",
        decisionActorRoles: ["owner"],
      }),
    ).toEqual({ allowed: true, refusals: [] });
  });

  it("allows a distinct admin to decide a pending request", () => {
    expect(
      evaluateApprovalDecision({
        request: pending,
        decisionActorId: "admin-1",
        decisionActorRoles: ["admin"],
      }),
    ).toEqual({ allowed: true, refusals: [] });
  });

  it("refuses self-approval even when the requester is an owner", () => {
    const decision = evaluateApprovalDecision({
      request: pending,
      decisionActorId: "requester-1",
      decisionActorRoles: ["owner"],
    });
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.map(({ code }) => code)).toContain("self-approval-forbidden");
  });

  it("requires a current owner or admin role", () => {
    const decision = evaluateApprovalDecision({
      request: pending,
      decisionActorId: "staff-1",
      decisionActorRoles: ["office"],
    });
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.map(({ code }) => code)).toContain("approver-role-required");
  });

  it("refuses already-decided requests", () => {
    const decision = evaluateApprovalDecision({
      request: { ...pending, status: "rejected" },
      decisionActorId: "admin-1",
      decisionActorRoles: ["admin"],
    });
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.map(({ code }) => code)).toContain("request-not-pending");
  });

  it("allows only one of two concurrent pending-only decisions", async () => {
    const row: ApprovalRequestRow = {
      ...pending,
      status: "pending",
      approver_id: null,
      permission_key: "approval.test",
      entity_type: null,
      entity_id: null,
      request_reason: null,
      decision_reason: null,
      requested_at: "2026-10-13T00:00:00Z",
      decided_at: null,
    };
    type Query = {
      eq(column: string, value: string): Query;
      select(columns?: string): Query;
      maybeSingle(): Promise<{ data: ApprovalRequestRow | null; error: null }>;
    };
    const supabase = {
      from: (table: "approval_requests") => {
        expect(table).toBe("approval_requests");
        return {
          update: (
            values: Pick<
              ApprovalRequestRow,
              "status" | "decision_reason" | "approver_id" | "decided_at"
            >,
          ) => {
            const filters: Array<[string, string]> = [];
            const query: Query = {
              eq: (column: string, value: string) => {
                filters.push([column, value]);
                return query;
              },
              select: () => query,
              maybeSingle: async () => {
                const matches = filters.every(
                  ([column, value]) => row[column as keyof typeof row] === value,
                );
                if (!matches) return { data: null, error: null };
                Object.assign(row, values);
                return { data: { ...row }, error: null };
              },
            };
            return query;
          },
        };
      },
    };

    const results = await Promise.allSettled([
      updatePendingApprovalDecision(supabase, "owner-1", pending.id, "approved", null),
      updatePendingApprovalDecision(supabase, "admin-1", pending.id, "rejected", "second decision"),
    ]);

    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    expect(results.filter(({ status }) => status === "rejected")).toHaveLength(1);
    expect(["approved", "rejected"]).toContain(row.status);
  });
});

describe("permission execution boundary", () => {
  it("does not treat approval-gated permission as execution authority", () => {
    expect(
      evaluatePermissionExecution({
        allowed: true,
        requires_approval: true,
        reason: "granted via role",
      }),
    ).toEqual({
      allowed: false,
      block: "approval-required",
      reason: "Permission is conditional: an independent approval is required before execution.",
    });
  });

  it("allows unconditional permission and refuses ordinary denial", () => {
    expect(
      evaluatePermissionExecution({
        allowed: true,
        requires_approval: false,
        reason: "owner override",
      }),
    ).toEqual({ allowed: true, block: null, reason: "owner override" });

    expect(
      evaluatePermissionExecution({
        allowed: false,
        requires_approval: false,
        reason: "No role grants invoice.send",
      }).block,
    ).toBe("permission-denied");
  });

  it("states the data-plane/control-plane invariants explicitly", () => {
    const text = APPROVAL_CONTROL_PLANE_INVARIANTS.join(" ");
    expect(text).toMatch(/Content is not authorization/i);
    expect(text).toMatch(/requester cannot satisfy/i);
    expect(text).toMatch(/not execution authority/i);
  });
});

describe("permissions public surface", () => {
  it("re-exports the approval boundary helpers", async () => {
    const surface = await import("../../index");
    expect(surface.evaluateApprovalDecision).toBe(evaluateApprovalDecision);
    expect(surface.evaluatePermissionExecution).toBe(evaluatePermissionExecution);
    expect(surface.APPROVAL_CONTROL_PLANE_INVARIANTS).toBe(APPROVAL_CONTROL_PLANE_INVARIANTS);
  });
});
