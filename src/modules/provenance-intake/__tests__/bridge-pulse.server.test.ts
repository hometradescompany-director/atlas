import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const requestMaybeSingle = vi.fn();
  const eventMaybeSingle = vi.fn();

  const chain = (final: ReturnType<typeof vi.fn>) => {
    const q: any = {};
    q.select = vi.fn(() => q);
    q.eq = vi.fn(() => q);
    q.order = vi.fn(() => q);
    q.limit = vi.fn(() => q);
    q.maybeSingle = final;
    return q;
  };

  return {
    requestMaybeSingle,
    eventMaybeSingle,
    requestChain: chain(requestMaybeSingle),
    eventChain: chain(eventMaybeSingle),
  };
});

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: vi.fn((table: string) => {
      if (table === "gateway_requests") return mocks.requestChain;
      if (table === "system_events") return mocks.eventChain;
      throw new Error(`unexpected table: ${table}`);
    }),
  },
}));

import { readSourceBridgePulse } from "../bridge-pulse.server";

describe("source bridge pulse read model", () => {
  it("reports Atlas-receipted only when a custody receipt exists", async () => {
    mocks.requestMaybeSingle.mockResolvedValueOnce({
      data: {
        client_id: "client-1",
        allowed: true,
        status_code: 200,
        created_at: "2026-09-19T03:00:00.000Z",
      },
      error: null,
    });
    mocks.eventMaybeSingle.mockResolvedValueOnce({
      data: {
        occurred_at: "2026-09-19T03:00:00.000Z",
        payload: {
          capture_receipt: {
            kind: "AtlasChatTurnCapture/v0",
            eventName: "self_provenance.chat_turn_captured",
            source: {
              provider: "chatgpt",
              accountRef: "acct:a",
              conversationRef: "conv:b",
              messageRef: "msg:c",
              previousMessageRef: null,
              identityStanding: "source_native",
            },
            role: "user",
            occurredAt: null,
            observedAt: "2026-09-19T03:00:00.000Z",
            capturedAt: "2026-09-19T03:00:01.000Z",
            sourceTimeStanding: "capture_time_only",
            contentSha256: "a".repeat(64),
            contentSizeBytes: 1,
            custodyObjectPath: "raw/x.txt",
            eventEmission: "recorded_or_duplicate",
          },
        },
      },
      error: null,
    });

    const pulse = await readSourceBridgePulse(
      () => new Date("2026-09-19T03:01:00.000Z"),
    );

    expect(pulse.standing).toBe("atlas_receipted");
    expect(pulse.endToEndCaptureEvidenced).toBe(true);
    expect(pulse.gatewayClientRef).toBe("client-1");
    expect(pulse.typedAbsences).toContain("source_backlog_count:not_exposed");
  });

  it("keeps a successful Gateway request unverified without custody evidence", async () => {
    mocks.requestMaybeSingle.mockResolvedValueOnce({
      data: {
        client_id: "client-1",
        allowed: true,
        status_code: 202,
        created_at: "2026-09-19T03:00:00.000Z",
      },
      error: null,
    });
    mocks.eventMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const pulse = await readSourceBridgePulse(
      () => new Date("2026-09-19T03:01:00.000Z"),
    );

    expect(pulse.standing).toBe("source_reports_delivery_unverified");
    expect(pulse.endToEndCaptureEvidenced).toBe(false);
    expect(pulse.typedAbsences).toContain("atlas_receipt:not_observed");
  });

  it("reports refusal/failure when the latest Gateway request was not allowed", async () => {
    mocks.requestMaybeSingle.mockResolvedValueOnce({
      data: {
        client_id: "client-1",
        allowed: false,
        status_code: 403,
        created_at: "2026-09-19T03:00:00.000Z",
      },
      error: null,
    });
    mocks.eventMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const pulse = await readSourceBridgePulse(
      () => new Date("2026-09-19T03:01:00.000Z"),
    );

    expect(pulse.standing).toBe("source_reports_failure");
    expect(pulse.endToEndCaptureEvidenced).toBe(false);
  });

  it("preserves complete absence when no request or receipt has ever been observed", async () => {
    mocks.requestMaybeSingle.mockResolvedValueOnce({ data: null, error: null });
    mocks.eventMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const pulse = await readSourceBridgePulse(
      () => new Date("2026-09-19T03:01:00.000Z"),
    );

    expect(pulse.standing).toBe("unknown");
    expect(pulse.gatewayClientRef).toBeNull();
    expect(pulse.typedAbsences).toContain("gateway_client:not_observed");
    expect(pulse.typedAbsences).toContain("atlas_receipt:not_observed");
    expect(pulse.typedAbsences).toContain("source_last_attempt:not_exposed");
  });

  it("fails closed on audit query errors", async () => {
    mocks.requestMaybeSingle.mockResolvedValueOnce({
      data: null,
      error: { message: "gateway audit unavailable" },
    });
    mocks.eventMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    await expect(readSourceBridgePulse()).rejects.toThrow("gateway audit unavailable");
  });
});
