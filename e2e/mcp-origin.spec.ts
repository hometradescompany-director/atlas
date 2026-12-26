import { createServer, request } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BASE_URL } from "./harness/page";

const publicOrigin = "https://atlas.example.test";
let proxy: ReturnType<typeof createServer>;
let proxyUrl: string;

describe("MCP public origin through an untrusted proxy", () => {
  beforeAll(async () => {
    proxy = createServer((incoming, outgoing) => {
      const upstream = request(
        BASE_URL,
        { path: incoming.url, method: incoming.method, headers: incoming.headers },
        (response) => {
          outgoing.writeHead(response.statusCode ?? 502, response.headers);
          response.pipe(outgoing);
        },
      );
      upstream.on("error", () => {
        outgoing.writeHead(502);
        outgoing.end();
      });
      incoming.pipe(upstream);
    });
    await new Promise<void>((resolve) => proxy.listen(0, "127.0.0.1", resolve));
    const address = proxy.address();
    if (!address || typeof address === "string") throw new Error("Proxy did not bind a TCP port");
    proxyUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      proxy.close((error) => (error ? reject(error) : resolve())),
    );
  });

  async function throughProxy(path: string) {
    return fetch(`${proxyUrl}${path}`, {
      headers: {
        host: "attacker.example.test",
        "x-forwarded-host": "forwarded.attacker.test",
        "x-forwarded-proto": "http",
      },
    });
  }

  it("serves metadata for the configured resource", async () => {
    const response = await throughProxy("/.well-known/oauth-protected-resource");
    const body = await response.text();
    expect(response.status).toBe(200);
    expect(JSON.parse(body).resource).toBe(`${publicOrigin}/mcp`);
    expect(body).not.toContain("attacker");
  });

  it.each(["/mcp", "/.mcp/list-tools", "/.mcp/invoke-tool/list-jobs"])(
    "keeps the %s challenge on the configured origin",
    async (path) => {
      const response = await throughProxy(path);
      const challenge = response.headers.get("www-authenticate") ?? "";
      expect(response.status).toBe(401);
      expect(challenge).toContain(
        `resource_metadata="${publicOrigin}/.well-known/oauth-protected-resource"`,
      );
      expect(challenge).not.toContain("attacker");
    },
  );
});
