import { describe, expect, it } from "vitest";

import { readFileSync } from "node:fs";
import { Route as GithubWatchRunRoute } from "@/routes/api/public/v1/github-watch-run";

function source(path: string): string {
  return readFileSync(new URL(`../../../../${path}`, import.meta.url), "utf8");
}

function declaration(code: string, name: string): string {
  const start = code.indexOf(`export const ${name}`);
  const end = code.indexOf("\nexport const", start + 1);
  return code.slice(start, end < 0 ? undefined : end);
}

describe("provider-backed assistance requires staff standing", () => {
  it("authenticates quote assistance and checks staff standing before provider access", () => {
    const code = source(
      "src/modules/trade-assistant/tools/improve-quote-wording/server.functions.ts",
    );
    expect(code).toMatch(/\.middleware\(\[requireSupabaseAuth\]\)/);
    expect(code).toMatch(/rpc\("is_staff"/);
    expect(code.indexOf('rpc("is_staff"')).toBeLessThan(code.indexOf('fetch("https://ai.gateway'));
  });

  it("authenticates Council status and round execution before resolving seats", () => {
    const code = source("src/modules/council/lib/council.functions.ts");
    expect(code).toMatch(/async function requireStaff/);
    expect(code).toMatch(/rpc\("is_staff"/);
    expect(code.match(/await requireStaff\(context\.supabase, context\.userId\)/g)).toHaveLength(2);
  });
});

describe("administrative reads and GitHub Watch scope", () => {
  it("guards gateway administrative list functions with admin or owner standing", () => {
    const code = source("src/modules/gateway/lib/admin.functions.ts");
    expect(code).toMatch(/async function requireAdmin/);
    expect(code).toMatch(/_role: "admin"/);
    expect(code).toMatch(/_role: "owner"/);
    for (const name of ["listGatewayClients", "listGatewayTraffic", "listGatewayProposals"]) {
      expect(declaration(code, name)).toContain("await requireAdmin");
    }
  });

  it("guards Watch state, schedule, manual-run, and acknowledgement paths", () => {
    const code = source("src/modules/software/github-watch.functions.ts");
    expect(code).toMatch(/async function requireWatchAdmin/);
    for (const name of [
      "getGithubWatchState",
      "saveGithubWatch",
      "runGithubWatchNow",
      "acknowledgeGithubWatchAlerts",
    ]) {
      expect(declaration(code, name)).toContain("await requireWatchAdmin");
    }
    expect(code).toMatch(/\.eq\("schedule_id", schedule\.id\)/);
  });

  it("does not accept the publishable key as the GitHub Watch scheduler credential", async () => {
    const oldSchedulerSecret = process.env["ATLAS_GITHUB_WATCH_SCHEDULER_SECRET"];
    process.env["ATLAS_GITHUB_WATCH_SCHEDULER_SECRET"] = "scheduler-test-only";
    try {
      const handler = (
        GithubWatchRunRoute.options as unknown as {
          server: { handlers: { POST: (input: { request: Request }) => Promise<Response> } };
        }
      ).server.handlers.POST;
      const response = await handler({
        request: new Request("https://atlas.example/api/public/v1/github-watch-run", {
          method: "POST",
          headers: { apikey: "publishable-test-only" },
        }),
      });
      expect(response.status).toBe(401);
    } finally {
      if (oldSchedulerSecret === undefined)
        delete process.env["ATLAS_GITHUB_WATCH_SCHEDULER_SECRET"];
      else process.env["ATLAS_GITHUB_WATCH_SCHEDULER_SECRET"] = oldSchedulerSecret;
    }
    const code = source("src/routes/api/public/v1/github-watch-run.ts");
    expect(code).toContain('request.headers.get("x-github-watch-secret")');
    expect(code).toContain('process.env["ATLAS_GITHUB_WATCH_SCHEDULER_SECRET"]');
    expect(code).not.toContain("SUPABASE_PUBLISHABLE_KEY");
  });
});

describe("property linking and portal imagery are scope-bound", () => {
  it("checks the caller's role and both records' active-organisation membership", () => {
    const code = source("src/modules/properties/lib/properties.functions.ts");
    expect(code).toMatch(/PROPERTY_LINK_ROLES = \[[\s\S]*?"office"/);
    const resolve = declaration(code, "resolveOrCreateProperty");
    expect(resolve).toContain("requireAnyRole");
    expect(resolve).toContain("resolve_or_create_property_for_active_org");
    expect(code).toContain("await assertCanLinkCustomerToProperty");
    const linkAuth = source("src/modules/properties/lib/property-link-auth.ts");
    expect(linkAuth).toMatch(/propOrgId !== custOrgId/);
    expect(linkAuth).toMatch(/in_active_org/);

    const migration = source(
      "supabase/migrations/20261207000000_property_transfer_and_device_owner_guard.sql",
    );
    expect(migration).toMatch(/active_organisation_id\(_user_id\)/);
    expect(migration).toMatch(/organisation_id, address_line1, suburb, state, postcode/);
    expect(migration).toMatch(/TO authenticated/);
  });

  it("derives the image address from the portal token before Maps requests", () => {
    const code = source("src/modules/customer-portal/lib/street-view.functions.ts");
    expect(code).toMatch(/token: z\.string\(\)\.uuid\(\)/);
    expect(code).toMatch(/rpc\(\s*"portal_customer_get"/);
    expect(code).toMatch(/derivedAddress = primary/);
    expect(code).not.toMatch(/address: z\.string/);
    expect(code.indexOf("portal_customer_get")).toBeLessThan(code.indexOf("const lovableKey"));
  });
});
