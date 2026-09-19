import { describe, expect, it } from "vitest";
import {
  SOURCE_BRIDGE_PULSE_KIND,
  projectSourceBridgePulse,
  type SourceBridgePulseInput,
} from "../bridge-pulse";
import type { ChatTurnCaptureReceipt } from "../chat-turn";

const receipt = (
  eventEmission: ChatTurnCaptureReceipt["eventEmission"] = "recorded_or_duplicate",
): ChatTurnCaptureReceipt => ({
  kind: "AtlasChatTurnCapture/v0",
  eventName: "self_provenance.chat_turn_captured",
  source: {
    provider: "chatgpt",
    accountRef: "acct:primary",
    conversationRef: "conv:abc123",
    messageRef: "msg:001",
    previousMessageRef: null,
    identityStanding: "source_native",
  },
  role: "user",
  occurredAt: "2026-09-19T01:00:00.000Z",
  observedAt: "2026-09-19T01:00:01.000Z",
  capturedAt: "2026-09-19T01:00:02.000Z",
  sourceTimeStanding: "source_asserted",
  contentSha256: "a".repeat(64),
  contentSizeBytes: 12,
  custodyObjectPath: "raw/chatgpt/acct/conv/msg.json",
  eventEmission,
});

const base = (): SourceBridgePulseInput => ({
  bridgeRef: "bridge:chatgpt-primary",
  gatewayClientRef: "gateway:chatgpt-provenance",
  observedAt: "2026-09-19T01:01:00+00:00",
  backlogCount: 0,
  lastAttemptAt: "2026-09-19T01:00:02+00:00",
  lastSourceReportedSuccessAt: "2026-09-19T01:00:02+00:00",
  lastSourceReportedFailureAt: null,
  latestAtlasReceipt: null,
});

describe("source bridge pulse projection", () => {
  it("treats an observed Atlas custody receipt as end-to-end evidence", () => {
    const pulse = projectSourceBridgePulse({ ...base(), latestAtlasReceipt: receipt() });
    expect(pulse.kind).toBe(SOURCE_BRIDGE_PULSE_KIND);
    expect(pulse.receiptStanding).toBe("observed");
    expect(pulse.standing).toBe("atlas_receipted");
    expect(pulse.endToEndCaptureEvidenced).toBe(true);
  });

  it("never upgrades source-reported success into Atlas custody evidence", () => {
    const pulse = projectSourceBridgePulse(base());
    expect(pulse.standing).toBe("source_reports_delivery_unverified");
    expect(pulse.endToEndCaptureEvidenced).toBe(false);
    expect(pulse.typedAbsences).toContain("atlas_receipt:not_observed");
  });

  it("surfaces backlog ahead of optimistic source success", () => {
    const pulse = projectSourceBridgePulse({ ...base(), backlogCount: 7 });
    expect(pulse.standing).toBe("backlogged");
    expect(pulse.endToEndCaptureEvidenced).toBe(false);
  });

  it("surfaces a newer source-reported failure", () => {
    const pulse = projectSourceBridgePulse({
      ...base(),
      lastSourceReportedFailureAt: "2026-09-19T01:00:03+00:00",
    });
    expect(pulse.standing).toBe("source_reports_failure");
  });

  it("keeps an unconfirmed Atlas receipt non-authoritative", () => {
    const pulse = projectSourceBridgePulse({
      ...base(),
      latestAtlasReceipt: receipt("not_confirmed"),
    });
    expect(pulse.receiptStanding).toBe("not_confirmed");
    expect(pulse.endToEndCaptureEvidenced).toBe(false);
    expect(pulse.typedAbsences).toContain("atlas_receipt:custody_not_confirmed");
  });

  it("does not invent liveness when no heartbeat interval has been declared", () => {
    const pulse = projectSourceBridgePulse(base());
    expect(pulse.heartbeat).toBeNull();
    expect(pulse.typedAbsences).toContain("heartbeat_interval:not_declared");
  });

  it("uses the universal heartbeat ladder when a policy is explicitly declared", () => {
    const pulse = projectSourceBridgePulse({
      ...base(),
      observedAt: "2026-09-19T01:10:02.000Z",
      heartbeatPolicy: {
        expectedIntervalSeconds: 60,
        idleFactor: 3,
        staleFactor: 12,
      },
    });

    expect(pulse.heartbeat?.liveness).toBe("stale");
    expect(pulse.heartbeat?.ageSeconds).toBe(600);
    expect(pulse.typedAbsences).not.toContain("heartbeat_interval:not_declared");
  });

  it("uses the newest Atlas-observed transition for universal heartbeat", () => {
    const pulse = projectSourceBridgePulse({
      ...base(),
      latestAtlasReceipt: receipt(),
      observedAt: "2026-09-19T01:01:02.000Z",
      heartbeatPolicy: {
        expectedIntervalSeconds: 120,
        idleFactor: 3,
        staleFactor: 12,
      },
    });

    expect(pulse.heartbeat?.liveness).toBe("live");
    expect(pulse.heartbeat?.ageSeconds).toBe(60);
  });

  it("preserves unknowns as typed absences rather than inventing healthy state", () => {
    const pulse = projectSourceBridgePulse({
      ...base(),
      gatewayClientRef: null,
      backlogCount: null,
      lastAttemptAt: null,
      lastSourceReportedSuccessAt: null,
    });
    expect(pulse.standing).toBe("unknown");
    expect(pulse.typedAbsences).toContain("gateway_client:not_observed");
    expect(pulse.typedAbsences).toContain("source_backlog_count:not_exposed");
    expect(pulse.typedAbsences).toContain("source_last_attempt:not_exposed");
  });

  it("normalizes source times and rejects invalid backlog counts", () => {
    const pulse = projectSourceBridgePulse(base());
    expect(pulse.observedAt).toBe("2026-09-19T01:01:00.000Z");
    expect(pulse.lastAttemptAt).toBe("2026-09-19T01:00:02.000Z");

    expect(() =>
      projectSourceBridgePulse({ ...base(), backlogCount: -1 }),
    ).toThrow("backlogCount");
  });
});
