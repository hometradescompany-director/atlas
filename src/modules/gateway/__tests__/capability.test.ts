import { describe, expect, it } from "vitest";
import type { GatewayCapabilityRow, GatewayResourceScope } from "../types";
import { matchCapability } from "../lib/capability";

const tenantA: GatewayResourceScope = {
  kind: "tenant",
  id: "11111111-1111-4111-8111-111111111111",
};
const tenantB: GatewayResourceScope = {
  kind: "tenant",
  id: "22222222-2222-4222-8222-222222222222",
};

function capability(scope: unknown): GatewayCapabilityRow {
  return {
    id: "capability-1",
    client_id: "33333333-3333-4333-8333-333333333333",
    verb: "read",
    subject_kind: "property",
    scope: scope as GatewayCapabilityRow["scope"],
    granted_by: null,
    expires_at: null,
    revoked_at: null,
    created_at: "2026-01-01T00:00:00.000Z",
  };
}

describe("gateway capability resource scopes", () => {
  it("matches only the exact tenant scope", () => {
    expect(matchCapability([capability(tenantA)], "read", "property", tenantA)).not.toBeNull();
    expect(matchCapability([capability(tenantA)], "read", "property", tenantB)).toBeNull();
  });

  it("denies absent, empty, malformed and unknown scopes", () => {
    const cap = capability(tenantA);
    expect(matchCapability([cap], "read", "property", null)).toBeNull();
    expect(matchCapability([cap], "read", "property", undefined)).toBeNull();
    expect(matchCapability([capability({})], "read", "property", tenantA)).toBeNull();
    expect(
      matchCapability(
        [capability({ kind: "unknown", id: "scope-a" })],
        "read",
        "property",
        tenantA,
      ),
    ).toBeNull();
    expect(
      matchCapability([capability({ ...tenantA })], "read", "property", {
        kind: "unknown",
        id: "scope-a",
      } as unknown as GatewayResourceScope),
    ).toBeNull();
    expect(
      matchCapability([capability({ ...tenantA, other: "value" })], "read", "property", tenantA),
    ).toBeNull();
  });

  it("keeps a wildcard subject kind inside its exact resource scope", () => {
    const wildcard = { ...capability(tenantA), subject_kind: "*" };
    expect(matchCapability([wildcard], "read", "property", tenantA)).toBe(wildcard);
    expect(matchCapability([wildcard], "read", "property", tenantB)).toBeNull();
  });
});
