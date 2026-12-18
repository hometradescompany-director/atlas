import { afterEach, describe, expect, it } from "vitest";
import { startSupabaseFixture, type SupabaseFixture } from "./supabase-fixture";

describe("Supabase E2E fixture", () => {
  let fixture: SupabaseFixture | undefined;

  afterEach(async () => {
    await fixture?.close();
    fixture = undefined;
  });

  it("returns a trusted fixture identity for server-function claim checks", async () => {
    fixture = await startSupabaseFixture();
    const response = await fetch(`${fixture.url}/auth/v1/user`, {
      headers: { authorization: "Bearer e2e-token" },
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      id: "00000000-0000-4000-8000-0000000000e2",
      role: "authenticated",
    });
  });

  it("returns empty PostgREST collections with a zero count", async () => {
    fixture = await startSupabaseFixture();
    const response = await fetch(`${fixture.url}/rest/v1/system_events?select=*`);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-range")).toBe("0-0/0");
    await expect(response.json()).resolves.toEqual([]);
  });

  it("honours PostgREST single-object responses", async () => {
    fixture = await startSupabaseFixture();
    const response = await fetch(`${fixture.url}/rest/v1/profiles?id=eq.test`, {
      headers: { accept: "application/vnd.pgrst.object+json" },
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({});
  });
});
