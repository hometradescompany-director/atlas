import { describe, expect, it } from "vitest";
import { evaluateApprovalDecision, updatePendingApprovalDecision } from "../approval-boundary";
import type { ApprovalRequestRow } from "../../types";

const pending = {
  id: "approval-1",
  requested_by: "requester-1",
  status: "pending",
  organisation_id: "business-x",
};

describe("approval decision boundary", () => {
  it("allows a distinct actor with business authority to decide a pending request", () => {
    expect(
      evaluateApprovalDecision({
        request: pending,
        decisionActorId: "owner-1",
        decisionActorBusinessAuthority: true,
      }),
    ).toEqual({ allowed: true, refusals: [] });
  });

  it("refuses self-approval even with business authority", () => {
    const decision = evaluateApprovalDecision({
      request: pending,
      decisionActorId: "requester-1",
      decisionActorBusinessAuthority: true,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.map(({ code }) => code)).toContain("self-approval-forbidden");
  });

  it("refuses already-decided requests", () => {
    const decision = evaluateApprovalDecision({
      request: { ...pending, status: "rejected" },
      decisionActorId: "admin-1",
      decisionActorBusinessAuthority: true,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.map(({ code }) => code)).toContain("request-not-pending");
  });

  it("allows only one of two concurrent pending-only decisions", async () => {
    const row: ApprovalRequestRow = {
      ...pending,
      status: "pending",
      approver_id: null,
      organisation_id: "business-x",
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

describe("business-scoped approval decisions (MIG-0087)", () => {
  const scoped = { ...pending, organisation_id: "business-x" };

  it("allows an independent actor with authority in the request's business", () => {
    expect(
      evaluateApprovalDecision({
        request: scoped,
        decisionActorId: "owner-x",
        decisionActorBusinessAuthority: true,
      }),
    ).toEqual({ allowed: true, refusals: [] });
  });

  it("does not let a global owner/admin role stand in for business authority", () => {
    const decision = evaluateApprovalDecision({
      request: scoped,
      decisionActorId: "global-admin",
      decisionActorBusinessAuthority: false,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.map(({ code }) => code)).toEqual(["business-approver-required"]);
  });

  it("treats missing authority as no authority", () => {
    const decision = evaluateApprovalDecision({
      request: scoped,
      decisionActorId: "owner-x",
    } as unknown as Parameters<typeof evaluateApprovalDecision>[0]);
    expect(decision.refusals.map(({ code }) => code)).toEqual(["business-approver-required"]);
  });

  it("fails closed on a legacy request with no business", () => {
    const decision = evaluateApprovalDecision({
      request: { ...pending, organisation_id: null },
      decisionActorId: "owner-x",
      decisionActorBusinessAuthority: true,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.refusals.map(({ code }) => code)).toEqual(["business-identity-required"]);
  });

  it("keeps requester and approver separate inside the business", () => {
    const decision = evaluateApprovalDecision({
      request: scoped,
      decisionActorId: "requester-1",
      decisionActorBusinessAuthority: true,
    });
    expect(decision.refusals.map(({ code }) => code)).toEqual(["self-approval-forbidden"]);
  });

  it.each([
    ["omitted", (({ organisation_id: _omit, ...rest }) => rest)(scoped)],
    ["undefined", { ...scoped, organisation_id: undefined }],
    ["empty", { ...scoped, organisation_id: "" }],
    ["blank", { ...scoped, organisation_id: "   " }],
  ])(
    "fails closed when business identity is %s, with no global-role fallback",
    (_label, request) => {
      const decision = evaluateApprovalDecision({
        request: request as unknown as typeof scoped,
        decisionActorId: "global-admin",
        decisionActorBusinessAuthority: true,
        // A stray roles field from an old caller must not reopen the global path.
        decisionActorRoles: ["owner", "admin"],
      } as unknown as Parameters<typeof evaluateApprovalDecision>[0]);
      expect(decision.allowed).toBe(false);
      expect(decision.refusals.map(({ code }) => code)).toEqual(["business-identity-required"]);
    },
  );

  it("grants nothing for truthy non-boolean authority", () => {
    const decision = evaluateApprovalDecision({
      request: scoped,
      decisionActorId: "owner-x",
      decisionActorBusinessAuthority: "true",
    } as unknown as Parameters<typeof evaluateApprovalDecision>[0]);
    expect(decision.refusals.map(({ code }) => code)).toEqual(["business-approver-required"]);
  });
});
