import { describe, expect, it } from "vitest";
import {
  APPROVAL_CONTROL_PLANE_INVARIANTS,
  evaluateApprovalDecision,
  evaluatePermissionExecution,
} from "../approval-boundary";

const pending = {
  id: "approval-1",
  requested_by: "requester-1",
  status: "pending",
};

describe("approval control-plane boundary", () => {
  it("permits a distinct owner to decide a pending request", () => {
    const result = evaluateApprovalDecision({
      request: pending,
      decisionActorId: "owner-1",
      decisionActorRoles: ["owner"],
    });
    expect(result.allowed).toBe(true);
    expect(result.refusals).toEqual([]);
  });

  it("refuses self-approval even when the requester is an owner", () => {
    const result = evaluateApprovalDecision({
      request: pending,
      decisionActorId: "requester-1",
      decisionActorRoles: ["owner"],
    });
    expect(result.allowed).toBe(false);
    expect(result.refusals.some((r) => r.code === "self-approval-forbidden")).toBe(true);
  });

  it("refuses a non-approver even when they are distinct from the requester", () => {
    const result = evaluateApprovalDecision({
      request: pending,
      decisionActorId: "office-1",
      decisionActorRoles: ["office"],
    });
    expect(result.allowed).toBe(false);
    expect(result.refusals.some((r) => r.code === "approver-role-required")).toBe(true);
  });

  it("refuses replay after a request has already been decided", () => {
    const result = evaluateApprovalDecision({
      request: { ...pending, status: "approved" },
      decisionActorId: "admin-1",
      decisionActorRoles: ["admin"],
    });
    expect(result.allowed).toBe(false);
    expect(result.refusals.some((r) => r.code === "request-not-pending")).toBe(true);
  });

  it("does not treat approval-gated permission as execution authority", () => {
    expect(evaluatePermissionExecution({
      allowed: true,
      requires_approval: true,
      reason: "granted via role",
    })).toEqual({
      allowed: false,
      block: "approval-required",
      reason: "Permission is conditional: an independent approval is required before execution.",
    });
  });

  it("still allows unconditional permission and refuses ordinary denial", () => {
    expect(evaluatePermissionExecution({
      allowed: true,
      requires_approval: false,
      reason: "owner override",
    }).allowed).toBe(true);

    expect(evaluatePermissionExecution({
      allowed: false,
      requires_approval: false,
      reason: "No role grants invoice.send",
    }).block).toBe("permission-denied");
  });

  it("states the data-plane/control-plane invariant explicitly", () => {
    expect(APPROVAL_CONTROL_PLANE_INVARIANTS.join(" ")).toMatch(/Content is not authorization/i);
    expect(APPROVAL_CONTROL_PLANE_INVARIANTS.join(" ")).toMatch(/requester cannot satisfy/i);
    expect(APPROVAL_CONTROL_PLANE_INVARIANTS.join(" ")).toMatch(/not execution authority/i);
  });
});
