import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

const TEST_USER_ID = "00000000-0000-4000-8000-0000000000e2";

function json(response: ServerResponse, body: unknown, status = 200) {
  response.writeHead(status, {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "GET,HEAD,POST,PATCH,DELETE,OPTIONS",
    "content-type": "application/json",
  });
  response.end(JSON.stringify(body));
}

function handle(request: IncomingMessage, response: ServerResponse) {
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "GET,HEAD,POST,PATCH,DELETE,OPTIONS",
    });
    response.end();
    return;
  }

  const url = new URL(request.url ?? "/", "http://supabase.test");
  if (url.pathname === "/auth/v1/user") {
    json(response, {
      id: TEST_USER_ID,
      aud: "authenticated",
      role: "authenticated",
      email: "e2e@example.test",
      app_metadata: { provider: "email" },
      user_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
    });
    return;
  }

  if (url.pathname === "/auth/v1/.well-known/jwks.json") {
    json(response, { keys: [] });
    return;
  }

  if (url.pathname.startsWith("/rest/v1/")) {
    const singleObject = request.headers.accept?.includes("application/vnd.pgrst.object+json");
    response.writeHead(200, {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "GET,HEAD,POST,PATCH,DELETE,OPTIONS",
      "content-range": "0-0/0",
      "content-type": "application/json",
    });
    if (request.method === "HEAD") response.end();
    else response.end(singleObject ? "{}" : "[]");
    return;
  }

  json(response, {});
}

export interface SupabaseFixture {
  url: string;
  close: () => Promise<void>;
}

export async function startSupabaseFixture(): Promise<SupabaseFixture> {
  const server = createServer(handle);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    throw new Error("Supabase fixture did not bind to a TCP port");
  }

  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}
