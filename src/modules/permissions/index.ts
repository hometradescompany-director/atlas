// Mr Permissions — public surface.
export * from "./types";
export {
  evaluateApprovalDecision,
  evaluatePermissionExecution,
  APPROVAL_CONTROL_PLANE_INVARIANTS,
} from "./lib/approval-boundary";
export type {
  ApprovalDecisionStatus,
  ApprovalStanding,
  ApprovalBoundaryRefusalCode,
  ApprovalBoundaryRefusal,
  ApprovalBoundaryDecision,
  PermissionExecutionBlockCode,
  PermissionExecutionStanding,
  PermissionExecutionDecision,
} from "./lib/approval-boundary";
export {
  can, requirePermission, explainPermissionDecision,
  requestApproval, approveRequest, rejectRequest,
  listPermissions, listRolePermissions, listPermissionsForActor,
  listRolesForActor, listApprovalRequests, listPermissionAudit,
  toggleRolePermission, assignUserRole, removeUserRole,
} from "./lib/permissions.functions";
export { usePermission } from "./hooks/usePermission";
export { PermissionGate } from "./components/PermissionGate";
export { PermissionButton } from "./components/PermissionButton";
