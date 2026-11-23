// Capability matching — pure, testable, deny-by-default.
import type {
  GatewayCapabilityRow,
  GatewayResourceScope,
  GatewayVerb,
  RefusalShape,
} from "../types";

export function capabilityLabel(verb: string, subjectKind: string): string {
  return `${verb}:${subjectKind}`;
}

export function isCapabilityActive(cap: GatewayCapabilityRow, now = new Date()): boolean {
  if (cap.revoked_at) return false;
  if (cap.expires_at && new Date(cap.expires_at).getTime() <= now.getTime()) return false;
  return true;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isGatewayResourceScope(value: unknown): value is GatewayResourceScope {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const scope = value as Record<string, unknown>;
  if (
    Object.keys(scope).length !== 2 ||
    typeof scope["id"] !== "string" ||
    !scope["id"].trim() ||
    scope["id"] !== scope["id"].trim()
  ) {
    return false;
  }
  if (scope["kind"] === "client" || scope["kind"] === "tenant") {
    return UUID_PATTERN.test(scope["id"]);
  }
  return scope["kind"] === "knowledge" && /^[a-z][a-z0-9_.-]{0,59}$/.test(scope["id"]);
}

function sameScope(capabilityScope: unknown, resourceScope: unknown): boolean {
  return (
    isGatewayResourceScope(capabilityScope) &&
    isGatewayResourceScope(resourceScope) &&
    capabilityScope.kind === resourceScope.kind &&
    capabilityScope.id === resourceScope.id
  );
}

/**
 * A grant matches only when verb, subject kind and the single explicit resource
 * scope match exactly. Missing, malformed and unknown scopes never match.
 */
export function matchCapability(
  caps: GatewayCapabilityRow[],
  verb: GatewayVerb,
  subjectKind: string,
  resourceScope: GatewayResourceScope | null | undefined,
  now = new Date(),
): GatewayCapabilityRow | null {
  if (!isGatewayResourceScope(resourceScope)) return null;
  const active = caps.filter((c) => isCapabilityActive(c, now) && c.verb === verb);
  return (
    active.find((c) => c.subject_kind === subjectKind && sameScope(c.scope, resourceScope)) ??
    active.find((c) => c.subject_kind === "*" && sameScope(c.scope, resourceScope)) ??
    null
  );
}

export function refuseMissingCapability(verb: GatewayVerb, subjectKind: string): RefusalShape {
  return {
    reason: `no active capability for ${capabilityLabel(verb, subjectKind)}`,
    stage: "capability",
    missingCapability: capabilityLabel(verb, subjectKind),
  };
}

/**
 * Doctrine and autobiographical material never leave through the gate and can
 * never be rewritten through it. Structural exclusion, not late filtering.
 */
export const SEALED_SUBJECT_KINDS = [
  "doctrine",
  "constitution",
  "kernel",
  "autobiography",
  "steward_oath",
  "identity_coherence",
] as const;

export function isSealedSubject(subjectKind: string): boolean {
  const k = subjectKind.toLowerCase();
  return SEALED_SUBJECT_KINDS.some(
    (s) => k === s || k.startsWith(`${s}.`) || k.startsWith(`${s}_`),
  );
}

/** Proposal kinds no external caller may ever submit. */
export const PROHIBITED_PROPOSAL_KINDS = [
  "doctrine",
  "constitution",
  "kernel",
  "capability_grant",
  "permission",
  "role",
  "steward_standing",
] as const;

export function isProhibitedProposalKind(kind: string): boolean {
  const k = kind.toLowerCase();
  return PROHIBITED_PROPOSAL_KINDS.some((p) => k === p || k.startsWith(`${p}.`));
}

/** Simple, explainable risk read used to decide whether a human must look. */
export function assessProposalRisk(kind: string, payloadSize: number): "low" | "medium" | "high" {
  if (isProhibitedProposalKind(kind)) return "high";
  if (payloadSize > 8_000) return "high";
  if (kind.startsWith("observation") || kind.startsWith("note")) return "low";
  return "medium";
}
