// Atlas provenance intake — source-bridge pulse projection (pure).
//
// This is a liveness/evidence projection, not a source connector, event store or
// authority surface. It keeps source-reported delivery state distinct from
// Atlas-receipted custody so transport optimism cannot become false provenance.

import {
  deriveHeartbeat,
  type HeartbeatPolicy,
  type HeartbeatReading,
} from "@/modules/auditability/lib/heartbeat";
import type { ChatTurnCaptureReceipt } from "./chat-turn";

export const SOURCE_BRIDGE_PULSE_KIND = "SourceBridgePulse/v0" as const;

export type SourceBridgePulseStanding =
  | "atlas_receipted"
  | "backlogged"
  | "source_reports_failure"
  | "source_reports_delivery_unverified"
  | "unknown";

export type AtlasReceiptStanding =
  | "observed"
  | "not_confirmed"
  | "absent";

export interface SourceBridgePulseInput {
  bridgeRef: string;
  gatewayClientRef: string | null;
  observedAt: string;
  backlogCount: number | null;
  lastAttemptAt: string | null;
  lastSourceReportedSuccessAt: string | null;
  lastSourceReportedFailureAt: string | null;
  latestAtlasReceipt: ChatTurnCaptureReceipt | null;
  /**
   * Optional declared expectation for how often this bridge should pulse.
   * Null means Atlas has not justified an interval and therefore must not invent
   * a healthy/stale judgement.
   */
  heartbeatPolicy?: HeartbeatPolicy | null;
}

export interface SourceBridgePulse {
  kind: typeof SOURCE_BRIDGE_PULSE_KIND;
  bridgeRef: string;
  gatewayClientRef: string | null;
  observedAt: string;
  backlogCount: number | null;
  lastAttemptAt: string | null;
  lastSourceReportedSuccessAt: string | null;
  lastSourceReportedFailureAt: string | null;
  latestAtlasReceipt: ChatTurnCaptureReceipt | null;
  receiptStanding: AtlasReceiptStanding;
  standing: SourceBridgePulseStanding;
  heartbeat: HeartbeatReading | null;
  endToEndCaptureEvidenced: boolean;
  typedAbsences: string[];
}

function isoOrNull(value: string | null, field: string): string | null {
  if (value === null) return null;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new Error(`${field} must be ISO-8601 or null`);
  return new Date(ms).toISOString();
}

function requiredIso(value: string, field: string): string {
  const parsed = isoOrNull(value, field);
  if (parsed === null) throw new Error(`${field} is required`);
  return parsed;
}

function requireRef(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 256 || /\s/.test(trimmed)) {
    throw new Error(`${field} must be an opaque non-whitespace ref up to 256 characters`);
  }
  return trimmed;
}

function latestFailureDominates(
  successAt: string | null,
  failureAt: string | null,
): boolean {
  if (!failureAt) return false;
  if (!successAt) return true;
  return Date.parse(failureAt) >= Date.parse(successAt);
}

function latestObservedPulse(
  latestAtlasReceipt: ChatTurnCaptureReceipt | null,
  lastAttemptAt: string | null,
): string | null {
  const candidates = [
    latestAtlasReceipt?.capturedAt ?? null,
    lastAttemptAt,
  ].filter((value): value is string => Boolean(value));

  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
}

export function projectSourceBridgePulse(input: SourceBridgePulseInput): SourceBridgePulse {
  if (!input || typeof input !== "object") throw new Error("source bridge pulse input is required");

  const bridgeRef = requireRef(input.bridgeRef, "bridgeRef");
  const gatewayClientRef =
    input.gatewayClientRef === null
      ? null
      : requireRef(input.gatewayClientRef, "gatewayClientRef");

  if (
    input.backlogCount !== null &&
    (!Number.isInteger(input.backlogCount) || input.backlogCount < 0)
  ) {
    throw new Error("backlogCount must be a non-negative integer or null");
  }

  const observedAt = requiredIso(input.observedAt, "observedAt");
  const lastAttemptAt = isoOrNull(input.lastAttemptAt, "lastAttemptAt");
  const lastSourceReportedSuccessAt = isoOrNull(
    input.lastSourceReportedSuccessAt,
    "lastSourceReportedSuccessAt",
  );
  const lastSourceReportedFailureAt = isoOrNull(
    input.lastSourceReportedFailureAt,
    "lastSourceReportedFailureAt",
  );

  const receiptStanding: AtlasReceiptStanding =
    input.latestAtlasReceipt === null
      ? "absent"
      : input.latestAtlasReceipt.eventEmission === "recorded_or_duplicate"
        ? "observed"
        : "not_confirmed";

  const endToEndCaptureEvidenced = receiptStanding === "observed";

  let standing: SourceBridgePulseStanding;
  if (endToEndCaptureEvidenced) {
    standing = "atlas_receipted";
  } else if ((input.backlogCount ?? 0) > 0) {
    standing = "backlogged";
  } else if (
    latestFailureDominates(
      lastSourceReportedSuccessAt,
      lastSourceReportedFailureAt,
    )
  ) {
    standing = "source_reports_failure";
  } else if (lastSourceReportedSuccessAt) {
    standing = "source_reports_delivery_unverified";
  } else {
    standing = "unknown";
  }

  const heartbeatPolicy = input.heartbeatPolicy ?? null;
  const heartbeat = heartbeatPolicy
    ? deriveHeartbeat({
        lastObservedAt: latestObservedPulse(input.latestAtlasReceipt, lastAttemptAt),
        policy: heartbeatPolicy,
        now: new Date(observedAt),
      })
    : null;

  const typedAbsences: string[] = [];
  if (gatewayClientRef === null) typedAbsences.push("gateway_client:not_observed");
  if (input.backlogCount === null) typedAbsences.push("source_backlog_count:not_exposed");
  if (input.latestAtlasReceipt === null) typedAbsences.push("atlas_receipt:not_observed");
  if (receiptStanding === "not_confirmed") typedAbsences.push("atlas_receipt:custody_not_confirmed");
  if (lastAttemptAt === null) typedAbsences.push("source_last_attempt:not_exposed");
  if (heartbeatPolicy === null) typedAbsences.push("heartbeat_interval:not_declared");

  return {
    kind: SOURCE_BRIDGE_PULSE_KIND,
    bridgeRef,
    gatewayClientRef,
    observedAt,
    backlogCount: input.backlogCount,
    lastAttemptAt,
    lastSourceReportedSuccessAt,
    lastSourceReportedFailureAt,
    latestAtlasReceipt: input.latestAtlasReceipt,
    receiptStanding,
    standing,
    heartbeat,
    endToEndCaptureEvidenced,
    typedAbsences,
  };
}
