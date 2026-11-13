import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INITIALIZED } from "../history";
import { initialNodes, allocateChild } from "../registry";

const { rpc, getClaims, getRequest } = vi.hoisted(() => ({
  rpc: vi.fn(),
  getClaims: vi.fn(),
  getRequest: vi.fn(),
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc } }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({ auth: { getClaims } })),
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequest }));
import { persistentRegistry } from "../persistence.server";

const authenticatedActorId = "00000000-0000-0000-0000-000000000200";
const request = {
  requestId: "00000000-0000-0000-0000-000000000010",
  evidenceRefs: ["episode:opaque"],
};
const initialization = (actorUserId = authenticatedActorId) => ({
  id: "00000000-0000-0000-0000-000000000001",
  name: INITIALIZED,
  actorUserId,
  occurredAt: "2026-10-12T20:00:00Z",
  payload: {
    version: 1,
    sequence: 1,
    requestId: request.requestId,
    evidenceRefs: request.evidenceRefs,
    nodes: initialNodes(),
  },
});

describe("explicit server persistence", () => {
  beforeEach(() => {
    rpc.mockReset();
    getClaims.mockReset().mockResolvedValue({
      data: { claims: { sub: authenticatedActorId } },
      error: null,
    });
    getRequest.mockReset().mockReturnValue({
      headers: new Headers({
        authorization: `${["Be", "arer"].join("")} ${["verified", "test", "token"].join("-")}`,
      }),
    });
    vi.stubEnv("SUPABASE_URL", "https://supabase.example");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "publishable-test-key");
  });
  afterEach(() => vi.unstubAllEnvs());
  it("does not initialize on import or read, and validates complete history", async () => {
    expect(rpc).not.toHaveBeenCalled();
    rpc.mockResolvedValue({ data: [], error: null });
    expect(await persistentRegistry.history()).toEqual({ nodes: [], events: [] });
    expect(rpc).toHaveBeenCalledWith("triadic_registry_history");
    rpc.mockResolvedValue({ data: null, error: null });
    await expect(persistentRegistry.history()).rejects.toThrow("Invalid history");
  });
  it("initializes with the verified principal and opaque references", async () => {
    rpc.mockResolvedValue({ data: [initialization()], error: null });
    const receipt = await persistentRegistry.initialize(request);
    expect(receipt.payload.requestId).toBe(request.requestId);
    expect(rpc).toHaveBeenCalledWith("triadic_registry_write", {
      _operation: "initialize",
      _request_id: request.requestId,
      _actor_user_id: authenticatedActorId,
      _evidence_refs: request.evidenceRefs,
      _parent_id: null,
      _segment: null,
    });
    expect(await persistentRegistry.initialize(request)).toEqual(receipt);
  });
  it("does not let a caller-supplied staff actor ID override the authenticated principal", async () => {
    const forgedStaffId = "00000000-0000-0000-0000-000000000001";
    const forgedRequest = { ...request, actorUserId: forgedStaffId };
    const forbidden = { code: "P0001", message: "not staff" };
    getClaims.mockResolvedValue({
      data: { claims: { sub: authenticatedActorId } },
      error: null,
    });
    rpc.mockResolvedValue({ data: null, error: forbidden });

    await expect(persistentRegistry.initialize(forgedRequest)).rejects.toBe(forbidden);

    expect(rpc).toHaveBeenCalledWith(
      "triadic_registry_write",
      expect.objectContaining({ _actor_user_id: authenticatedActorId }),
    );
    expect(rpc.mock.calls[0][1]._actor_user_id).not.toBe(forgedStaffId);
  });
  it("requires a verifiable bearer principal before invoking the privileged RPC", async () => {
    const callerSuppliedActor = { ...request, actorUserId: authenticatedActorId };
    getRequest.mockReturnValue({ headers: new Headers() });

    await expect(persistentRegistry.initialize(callerSuppliedActor)).rejects.toThrow(
      "Authenticated principal is required",
    );
    expect(rpc).not.toHaveBeenCalled();
  });
  it("propagates durable RPC failures without success receipts", async () => {
    const error = { code: "P0001", message: "conflicting request" };
    rpc.mockResolvedValue({ data: null, error });
    await expect(persistentRegistry.initialize(request)).rejects.toBe(error);
    await expect(persistentRegistry.history()).rejects.toBe(error);
    await expect(
      persistentRegistry.allocate({ ...request, parentId: "atlas:1", segment: 4 }),
    ).rejects.toBe(error);
  });
  it("replays allocations and rejects fake or mismatched receipts", async () => {
    const allocation = {
      ...request,
      requestId: "00000000-0000-0000-0000-000000000020",
      parentId: "atlas:1",
      segment: 4,
    };
    const receipt = {
      ...initialization(),
      id: "00000000-0000-0000-0000-000000000002",
      name: "triadic_registry.child_allocated",
      payload: {
        version: 1,
        sequence: 2,
        requestId: allocation.requestId,
        evidenceRefs: allocation.evidenceRefs,
        node: allocateChild(initialNodes(), "atlas:1", 4),
      },
    };
    rpc.mockResolvedValue({ data: [initialization(), receipt], error: null });
    expect((await persistentRegistry.allocate(allocation)).payload.node?.id).toBe("atlas:1.4");
    await expect(persistentRegistry.allocate({ ...allocation, segment: 5 })).rejects.toThrow(
      "receipt mismatch",
    );
    rpc.mockResolvedValue({ data: [], error: null });
    await expect(persistentRegistry.initialize(request)).rejects.toThrow("receipt mismatch");
    rpc.mockResolvedValue({
      data: [{ ...initialization(), payload: { version: 2 } }],
      error: null,
    });
    await expect(persistentRegistry.initialize(request)).rejects.toThrow();
    rpc.mockResolvedValue({ data: [initialization()], error: null });
    await expect(persistentRegistry.initialize({ ...request, evidenceRefs: [] })).rejects.toThrow(
      "receipt mismatch",
    );
  });
  it("rejects malformed requests before any privileged call", async () => {
    await expect(
      persistentRegistry.allocate({ ...request, parentId: "atlas:01", segment: 1 }),
    ).rejects.toThrow();
    await expect(
      persistentRegistry.allocate({ ...request, parentId: "atlas:1", segment: 2147483648 }),
    ).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
  });
});
