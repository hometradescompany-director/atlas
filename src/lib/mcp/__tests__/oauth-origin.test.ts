import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Route as metadataRoute } from "../../../routes/[.well-known]/oauth-protected-resource";
import { Route as listToolsRoute } from "../../../routes/[.mcp]/list-tools";

describe("MCP route generation", () => {
  it("disables forwarded-host trust in the Vite plugin", () => {
    const config = readFileSync(
      new URL("../../../../vite.config.ts", import.meta.url),
      "utf8",
    );
    expect(config).toMatch(
      /^\s*mcpPlugin\(\s*\{\s*trustForwardedHost:\s*false\s*,?\s*\}\s*\),?\s*$/m,
    );
  });
});

const publicOrigin = "https://atlas.example.test";
const forgedHost = "attacker.example.test";

function handlerFor(route: unknown) {
  return (
    route as {
      options: {
        server: {
          handlers: {
            ANY: (options: { request: Request }) => Promise<Response>;
          };
        };
      };
    }
  ).options.server.handlers.ANY;
}

describe("MCP OAuth origin handling", () => {
  it("does not use X-Forwarded-Host for protected-resource metadata", async () => {
    const response = await handlerFor(metadataRoute)({
      request: new Request(`${publicOrigin}/.well-known/oauth-protected-resource`, {
        headers: { "X-Forwarded-Host": forgedHost },
      }),
    });
    const metadata = await response.json();

    expect(response.status).toBe(200);
    expect(metadata.resource).toBe(`${publicOrigin}/mcp`);
    expect(metadata.authorization_servers).toHaveLength(1);
    expect(metadata.authorization_servers[0]).toMatch(/^https:\/\/[^/]+\.supabase\.co\/auth\/v1$/);
    expect(JSON.stringify(metadata)).not.toContain(forgedHost);
  });

  it("keeps the list-tools OAuth challenge bound to the request origin", async () => {
    const response = await handlerFor(listToolsRoute)({
      request: new Request(`${publicOrigin}/.mcp/list-tools`, {
        headers: { "X-Forwarded-Host": forgedHost },
      }),
    });
    const challenge = response.headers.get("WWW-Authenticate") ?? "";

    expect(response.status).toBe(401);
    expect(challenge).toContain(
      `resource_metadata="${publicOrigin}/.well-known/oauth-protected-resource"`,
    );
    expect(challenge).not.toContain(forgedHost);
  });
});
