import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../../cloud/providers/google/auth.server", () => ({
  authMethodInUse: () => "service_account_key", projectId: () => "test-project",
  region: () => "australia-southeast1", accessToken: async () => "synthetic-token",
}));
import { ensureCustodyBucket } from "../cloud-provision.server";
const policy = { name: "test-project-atlas-provenance-custody", location: "AUSTRALIA-SOUTHEAST1", storageClass: "STANDARD",
  iamConfiguration: { uniformBucketLevelAccess: { enabled: true }, publicAccessPrevention: "enforced" } };
beforeEach(() => { vi.stubEnv("GOOGLE_CLOUD_PROJECT", "test-project"); vi.stubEnv("GCS_BUCKET", undefined); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
describe("private custody provisioning", () => {
  it("preview is a plan, not proof of existence; no provider calls", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    expect((await ensureCustodyBucket(true)).state).toBe("planned"); expect(fetch).not.toHaveBeenCalled();
  });
  it("verifies the exact bucket belongs to the configured project and is private", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response("{}", { status: 200 })).mockResolvedValueOnce(Response.json({ items: [policy] }));
    vi.stubGlobal("fetch", fetch);
    expect((await ensureCustodyBucket(false)).state).toBe("created");
    expect(fetch.mock.calls[0]?.[1].method).toBe("POST"); expect(fetch.mock.calls[1]?.[1].method).toBe("GET");
  });
  it("does not accept a global name conflict as ownership evidence", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("{}", { status: 409 })).mockResolvedValueOnce(Response.json({ items: [] })));
    expect((await ensureCustodyBucket(false)).state).toBe("verification_required");
  });
  it("refuses a differently configured runtime bucket", async () => {
    vi.stubEnv("GCS_BUCKET", "different-bucket"); const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    expect((await ensureCustodyBucket(false)).state).toBe("configuration_mismatch"); expect(fetch).not.toHaveBeenCalled();
  });
});
