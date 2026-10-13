import { describe, expect, it, vi } from "vitest";
import { resolveGatewayTenantScope } from "../lib/pipeline.server";

const TENANT_ID = "11111111-1111-4111-8111-111111111111";

describe("gateway tenant scope resolution", () => {
  it("uses the entity resolver's persisted organisation, not a request-supplied tenant", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [{ status: "scoped", organisation_id: TENANT_ID }],
      error: null,
    });

    await expect(
      resolveGatewayTenantScope(
        { rpc } as unknown as Parameters<typeof resolveGatewayTenantScope>[0],
        "property",
        "resource-id",
      ),
    ).resolves.toEqual({ kind: "tenant", id: TENANT_ID });
    expect(rpc).toHaveBeenCalledWith("entity_scope", { _kind: "property", _id: "resource-id" });
  });

  it.each([
    { status: "unsupported_kind", organisation_id: null },
    { status: "missing_row", organisation_id: null },
    { status: "unresolved_owner", organisation_id: null },
    { status: "global", organisation_id: null },
    { status: "scoped", organisation_id: "not-a-uuid" },
  ])("denies an entity scope that is not a resolved tenant: %o", async (row) => {
    const admin = { rpc: vi.fn().mockResolvedValue({ data: [row], error: null }) };
    await expect(
      resolveGatewayTenantScope(
        admin as unknown as Parameters<typeof resolveGatewayTenantScope>[0],
        "unknown",
        "resource-id",
      ),
    ).resolves.toBeNull();
  });

  it("denies on resolver errors or a missing resource identifier", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: new Error("resolver unavailable") });
    const admin = { rpc };
    await expect(
      resolveGatewayTenantScope(
        admin as unknown as Parameters<typeof resolveGatewayTenantScope>[0],
        "property",
        "resource-id",
      ),
    ).resolves.toBeNull();
    await expect(
      resolveGatewayTenantScope(
        admin as unknown as Parameters<typeof resolveGatewayTenantScope>[0],
        "property",
        null,
      ),
    ).resolves.toBeNull();
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
