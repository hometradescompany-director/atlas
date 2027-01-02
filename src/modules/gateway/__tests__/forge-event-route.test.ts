import { beforeEach, describe, expect, it, vi } from "vitest";
import { forgeEvent } from "./forge-event.fixture";

// Only the external database is replaced: use the actual route, token lookup,
// capability gate, event parser, durable insert/dedup logic and audit wrapper.
const boundary = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: boundary }));
import { Route } from "@/routes/api/public/v1/events";
import { hashToken } from "../lib/pipeline.server";

const token = "atlas_gw_fixture_only_not_a_production_secret";
type Row = Record<string, any>;
let tables: Record<string, Row[]>;
let queries: { table: string; action: string }[];
let raceInsert: ((row: Row) => Row) | undefined;

beforeEach(async () => {
  queries = [];
  raceInsert = undefined;
  tables = {
    gateway_tokens: [{ id: "token-1", client_id: "client-1", token_hash: await hashToken(token), revoked_at: null, expires_at: null }],
    gateway_clients: [{ id: "client-1", slug: "world-weaver", status: "active" }],
    gateway_capabilities: [{ client_id: "client-1", verb: "observe", subject_kind: "event", revoked_at: null, expires_at: null }],
    system_events: [], gateway_requests: [],
  };
  boundary.from.mockImplementation((table: string) => {
    let action = "select";
    let payload: Row = {};
    const filters: [string, unknown][] = [];
    let executed: { data: any; error: { message: string } | null } | undefined;
    const execute = (single = false) => {
      if (executed) return executed;
      queries.push({ table, action });
      if (!(table in tables)) throw new Error(`Unexpected table ${table}`);
      let selected = tables[table].filter((row) => filters.every(([key, value]) => row[key] === value));
      if (action === "insert") {
        const row: Row = { id: crypto.randomUUID(), ...payload };
        if (table === "system_events" && row.name === "world_weaver.media.handoff" && raceInsert) {
          tables[table].push(raceInsert(row));
          raceInsert = undefined;
          executed = { data: null, error: { message: "duplicate key" } };
          return executed;
        }
        tables[table].push(row);
        selected = [row];
      } else if (action === "update") {
        selected.forEach((row) => Object.assign(row, payload));
      }
      executed = { data: single ? selected[0] ?? null : selected, error: null };
      return executed;
    };
    const query = {
      select: (_columns?: string) => query,
      eq: (key: string, value: unknown) => { filters.push([key, value]); return query; },
      insert: (row: Row) => { action = "insert"; payload = row; return query; },
      update: (row: Row) => { action = "update"; payload = row; return query; },
      maybeSingle: async () => execute(true),
      single: async () => execute(true),
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) => Promise.resolve(execute()).then(resolve, reject),
    };
    return query;
  });
});

function post(body: unknown, bearer = token): Promise<Response> {
  return (Route.options as any).server.handlers.POST({ request: new Request("https://atlas.example/api/public/v1/events", {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${bearer}` }, body: JSON.stringify(body),
  }) });
}
const landed = () => tables.system_events.filter((row) => row.name === "world_weaver.media.handoff");

describe("Forge event gateway route", () => {
  it("accepts and acknowledges one authenticated event, then deduplicates its replay under the same identity", async () => {
    const first = await post(forgeEvent());
    const firstBody = await first.json();
    expect(first.status).toBe(200);
    expect(firstBody).toMatchObject({ ok: true, data: {
      contract: "atlas-event/v1", event_id: forgeEvent().event_id, accepted: true, duplicate: false,
    } });
    expect(first.headers.get("x-atlas-request-id")).toBe(firstBody.request_id);
    expect(landed()).toHaveLength(1);
    expect(landed()[0]).toMatchObject({
      id: firstBody.data.atlas_event_id, cell_kind: "gateway_client", cell_id: "world-weaver",
      occurred_at: "2026-10-07T00:00:00.000Z", payload: { body: forgeEvent().payload },
    });
    const replay = await post(forgeEvent());
    expect(await replay.json()).toMatchObject({ ok: true, data: {
      event_id: forgeEvent().event_id, atlas_event_id: firstBody.data.atlas_event_id, accepted: false, duplicate: true,
    } });
    expect(landed()).toHaveLength(1);
    expect(tables.gateway_requests).toHaveLength(2);
    expect(tables.gateway_requests.every((row) => row.allowed && row.status_code === 200)).toBe(true);
  });

  it("refuses a different authenticated client before reading or writing Forge events", async () => {
    tables.gateway_clients[0].slug = "homeflow";
    const response = await post(forgeEvent());
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ ok: false, refusal: { stage: "client" } });
    expect(landed()).toEqual([]);
    expect(queries.some((query) => query.table === "system_events" && query.action === "select")).toBe(false);
    expect(tables.gateway_requests[0]).toMatchObject({ allowed: false, status_code: 403 });
  });

  it.each([
    ["rights", (event: any) => { event.payload.handoff.rightsStanding = "verified"; }],
    ["digest", (event: any) => { event.payload.handoff.manifestDigest.value = "sha256:changed"; }],
    ["occurrence", (event: any) => { event.occurred_at = "2026-10-08T00:00:00Z"; event.payload.handoff.recordedAt.value = event.occurred_at; }],
    ["subject", (event: any) => { event.subject_ref = "world:other-artifact"; }],
    ["sequence", (event: any) => { event.source_sequence = 1; }],
    ["array order", (event: any) => { event.payload.handoff.parentRefs.reverse(); }],
  ])("refuses a conflicting %s replay without overwriting its first receipt or evidence", async (_label, change) => {
    const original = forgeEvent();
    original.payload.handoff.parentRefs = ["art-0", "art-previous"];
    const first = await post(original);
    const firstReceipt = await first.json();
    const stored = structuredClone(landed()[0]);
    const altered = structuredClone(original);
    change(altered);
    const response = await post(altered);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ ok: false, refusal: { stage: "input" } });
    expect(landed()).toEqual([stored]);
    const unchangedReplay = await post(original);
    expect(await unchangedReplay.json()).toMatchObject({ ok: true, data: { atlas_event_id: firstReceipt.data.atlas_event_id, duplicate: true } });
  });

  it("recognizes identical evidence when JSONB object keys and timestamp representation differ", async () => {
    const firstReceipt = await (await post(forgeEvent())).json();
    const reorder = (value: any): any => Array.isArray(value) ? value.map(reorder)
      : value && typeof value === "object" ? Object.fromEntries(Object.keys(value).reverse().map((key) => [key, reorder(value[key])])) : value;
    // PostgreSQL JSONB does not preserve the sender's object key order.
    landed()[0].payload = reorder(landed()[0].payload);
    landed()[0].occurred_at = "2026-10-07T10:00:00+10:00";
    const response = await post(forgeEvent());
    expect(await response.json()).toMatchObject({ ok: true, data: { atlas_event_id: firstReceipt.data.atlas_event_id, duplicate: true } });
    expect(landed()).toHaveLength(1);
  });

  it("rejects conflicting evidence discovered after losing the concurrent insertion race", async () => {
    raceInsert = (row) => ({ ...row, payload: { ...row.payload, body: { handoff: { ...row.payload.body.handoff, rightsStanding: "verified" } } } });
    const response = await post(forgeEvent());
    expect(response.status).toBe(409);
    expect(landed()).toHaveLength(1);
    expect(landed()[0].payload.body.handoff.rightsStanding).toBe("verified");
    expect(tables.gateway_requests[0]).toMatchObject({ allowed: false, status_code: 409 });
  });

  it("acknowledges the existing identical event after losing the concurrent insertion race", async () => {
    raceInsert = (row) => row;
    const response = await post(forgeEvent());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, data: { atlas_event_id: landed()[0].id, accepted: false, duplicate: true } });
    expect(landed()).toHaveLength(1);
  });

  it("rejects private nested evidence and audits the refusal without persisting its value", async () => {
    const body = forgeEvent();
    (body.payload.handoff as any).secret = "never-record-this-private-value";
    const response = await post(body);
    expect(response.status).toBe(422);
    expect(landed()).toEqual([]);
    expect(JSON.stringify(tables)).not.toContain("never-record-this-private-value");
    expect(tables.gateway_requests[0]).toMatchObject({ allowed: false, status_code: 422 });
  });

  it("does not echo or audit a private value submitted as an unsupported envelope contract", async () => {
    const response = await post({ ...forgeEvent(), contract: "private-contract-canary-do-not-record" });
    expect(response.status).toBe(409);
    const receipt = await response.json();
    expect(receipt).toMatchObject({ ok: false, refusal: { stage: "input" } });
    expect(JSON.stringify(receipt)).not.toContain("private-contract-canary-do-not-record");
    expect(JSON.stringify(tables)).not.toContain("private-contract-canary-do-not-record");
    expect(landed()).toEqual([]);
  });

  it("retains capability authorization even for the correct producer", async () => {
    tables.gateway_capabilities = [];
    const response = await post(forgeEvent());
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ ok: false, refusal: { stage: "capability" } });
    expect(landed()).toEqual([]);
  });

  it("refuses an unknown token before event ingestion", async () => {
    const response = await post(forgeEvent(), "atlas_gw_unknown_fixture");
    expect(response.status).toBe(401);
    expect(landed()).toEqual([]);
  });

  it("does not change another product's existing event namespace", async () => {
    tables.gateway_clients[0].slug = "homeflow";
    const response = await post({ ...forgeEvent(), name: "homeflow.property.observed", payload: { status: "ready" } });
    expect(response.status).toBe(200);
    expect(tables.system_events.find((row) => row.name === "homeflow.property.observed")?.cell_id).toBe("homeflow");
  });
});

const swarmSource = process.env.SWARM_SOURCE_DIR;

it.skipIf(!swarmSource)("records a Swarm reporter result once and rejects delivery after revocation", async () => {
  const { resolve } = await import("node:path");
  const reporterFile = resolve(swarmSource!, "src/integrations/atlas/work-result.ts");
  const { AtlasWorkResultReporter } = await import(/* @vite-ignore */ reporterFile);
  tables.gateway_clients[0]!.slug = "swarm-fixture";
  const statuses: number[] = [];
  const reporter = new AtlasWorkResultReporter({
    baseUrl: "https://gateway.invalid",
    token,
    now: () => new Date("2026-12-09T00:00:00Z"),
    fetcher: async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      expect(request.method).toBe("POST");
      expect(new URL(request.url).pathname).toBe("/api/public/v1/events");
      const response = await (Route.options as any).server.handlers.POST({ request });
      statuses.push(response.status);
      return response;
    },
  });
  const work = {
    contract: "atlas-event/v1", name: "atlas.work.requested",
    eventId: "7794aa79-4aae-437e-9613-2016872b1c77",
    occurredAt: "2026-12-09T00:00:00Z", subjectRef: "agent:fixture",
    handoffContract: "atlas-swarm-handoff/v1", sourceSequence: null,
    workKind: "residence.prepare", parameters: {},
  };
  const first = await reporter.report(work, "completed");
  expect(first).toMatchObject({ accepted: true, duplicate: false, correlationEventId: work.eventId });
  expect(first.atlasRecordId).toMatch(/^[0-9a-f-]{36}$/i);
  const replay = await reporter.report(work, "completed");
  expect(replay).toMatchObject({
    accepted: false, duplicate: true, atlasRecordId: first.atlasRecordId,
    resultEventId: first.resultEventId,
  });
  const results = () => tables.system_events.filter(row => row.name === "swarm.work.result");
  expect(results()).toHaveLength(1);
  expect(results()[0]).toMatchObject({
    id: first.atlasRecordId, cell_id: "swarm-fixture",
    payload: { source_event_id: first.resultEventId, body: { correlation_event_id: work.eventId, outcome: "completed" } },
  });
  tables.gateway_tokens[0]!.revoked_at = new Date().toISOString();
  await expect(reporter.report(work, "completed")).rejects.toThrow(/revoked/i);
  expect(statuses).toEqual([200, 200, 401]);
  expect(results()).toHaveLength(1);
});
