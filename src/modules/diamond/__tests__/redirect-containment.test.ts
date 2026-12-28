import { createServer, type RequestListener, type Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { defaultFetcher, executeRun, type RunPlan } from "../lib/executor";
import { DEFAULT_ENVELOPE } from "../types";

const servers: Server[] = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve, reject) => {
    server.closeAllConnections();
    server.close((error) => error ? reject(error) : resolve());
  })));
});

async function serve(handler: RequestListener): Promise<string> {
  const server = createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing test listener");
  return `http://127.0.0.1:${address.port}/`;
}

const plan = (): RunPlan => ({
  origin: "https://target.example.com",
  probeIds: ["headers.hsts"],
  actors: { operatorUserId: "operator", agentId: "agent.diamond.v1", operatorRoles: ["owner"] },
  target: {
    id: "target", label: "Redirect fixture", enabled: true,
    scope: { includeHosts: ["target.example.com"], excludeHosts: [], includePaths: ["/"], excludePaths: ["/private"] },
    attestation: { basis: "self_owned", statement: "Test-only target", attestedByUserId: "operator", attestedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() },
  },
  envelope: DEFAULT_ENVELOPE,
  emergencyStop: false,
});

describe("Diamond redirects are contained before outbound effects", () => {
  it.each([301, 302, 303, 307, 308])("never contacts a redirect destination (%s), even if a caller requests follow", async (status) => {
    let destinationRequests = 0;
    const destination = await serve((_request, response) => {
      destinationRequests++;
      response.writeHead(200, { "strict-transport-security": "max-age=31536000" });
      response.end("Destination body must remain unread");
    });
    const source = await serve((_request, response) => {
      response.writeHead(status, { location: destination });
      response.end();
    });
    const result = await defaultFetcher(source, { redirect: "follow", signal: AbortSignal.timeout(2_000) });
    expect(destinationRequests).toBe(0);
    expect(result.status).toBe(status);
    expect(result.finalUrl).toBe(source);
  });

  it("does not follow a same-origin path outside the authorized path", async () => {
    let privateRequests = 0;
    const source = await serve((request, response) => {
      if (request.url === "/private") { privateRequests++; response.writeHead(200); }
      else response.writeHead(302, { location: "/private" });
      response.end();
    });
    await defaultFetcher(source, { redirect: "follow", signal: AbortSignal.timeout(2_000) });
    expect(privateRequests).toBe(0);
  });

  it("passes manual redirect policy to injected transports and accounts for one request", async () => {
    let redirectPolicy: string | undefined;
    const result = await executeRun(plan(), async (url, init) => {
      redirectPolicy = init.redirect;
      return { status: 302, headers: { location: "/private", "strict-transport-security": "max-age=31536000" }, contentLength: null, finalUrl: url };
    });
    expect(redirectPolicy).toBe("manual");
    expect(result.state.requestsIssued).toBe(1);
    expect(result.results[0]?.outcome).toBe("inconclusive");
    expect(result.results[0]?.observation).toMatch(/not followed/i);
  });

  it("rejects evidence from an injected transport that changed even a same-origin path", async () => {
    const result = await executeRun(plan(), async () => ({ status: 200, headers: { "strict-transport-security": "max-age=31536000" }, contentLength: null, finalUrl: "https://target.example.com/private" }));
    expect(result.results[0]?.outcome).toBe("inconclusive");
    expect(result.results[0]?.absenceKind).toBe("rejected");
  });

  it("keeps an ordinary successful response interpretable", async () => {
    const result = await executeRun(plan(), async (url) => ({ status: 200, headers: { "strict-transport-security": "max-age=31536000" }, contentLength: null, finalUrl: url }));
    expect(result.results[0]?.outcome).toBe("pass");
  });

  it("refuses a transport response with no attributable final URL", async () => {
    const result = await executeRun(plan(), async () => ({ status: 200, headers: { "strict-transport-security": "max-age=31536000" }, contentLength: null, finalUrl: "" }));
    expect(result.results[0]?.outcome).toBe("inconclusive");
    expect(result.results[0]?.absenceKind).toBe("rejected");
  });

  it("observes an HTTP-to-HTTPS redirect without contacting its destination", async () => {
    const input = plan(); input.origin = "http://target.example.com"; input.probeIds = ["https.enforced"];
    let calls = 0;
    const result = await executeRun(input, async (url, init) => {
      calls++;
      expect(init.redirect).toBe("manual");
      return { status: 301, headers: { location: "https://target.example.com/" }, contentLength: null, finalUrl: url };
    });
    expect(calls).toBe(1);
    expect(result.results[0]?.outcome).toBe("pass");
  });

  it("does not pass an HTTPS-origin redirect that could downgrade the connection", async () => {
    const input = plan(); input.probeIds = ["https.enforced"];
    const result = await executeRun(input, async (url) => ({ status: 302, headers: { location: "http://target.example.com/" }, contentLength: null, finalUrl: url }));
    expect(result.results[0]?.outcome).toBe("inconclusive");
    expect(result.results[0]?.observation).toMatch(/not followed/i);
  });

  it.each(["https://foreign.example.net/", "https://target.example.com:8443/", "https://", "https://name:password@target.example.com/"])("does not promote a redirect to another or unattributable HTTPS service (%s)", async (location) => {
    const input = plan(); input.origin = "http://target.example.com"; input.probeIds = ["https.enforced"];
    const result = await executeRun(input, async (url) => ({ status: 302, headers: { location }, contentLength: null, finalUrl: url }));
    expect(result.results[0]?.outcome).toBe("inconclusive");
    expect(result.results[0]?.observation).toMatch(/not followed/i);
  });
});
