// Atlas provenance intake — source-bridge pulse projection (pure).
//
// This is a liveness/evidence projection, not a source connector, event store or
// authority surface. It keeps source-reported delivery state distinct from
// Atlas-receipted custody so transport optimism cannot become false provenance.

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
  /** Opaque adapter/bridge identity. This is not an account email or person name. */
  bridgeRef: string;
  /** Existing Atlas Gateway client identity when provisioned, otherwise explicit absence. */
  gatewayClientRef: string | null;
  /** When this pulse was observed/projected. */
  observedAt: string;
  /** Source-side queued deliveries. Null means the source does not expose backlog count. */
  backlogCount: number | null;
  /** Source-reported transport attempt time. */
  lastAttemptAt: string | null;
  /** Source-reported successful transport time. Not proof of Atlas custody by itself. */
  lastSourceReportedSuccessAt: string | null;
  /** Source-reported failed transport time. */
  lastSourceReportedFailureAt: string | null;
  /** Latest Atlas custody receipt when one has actually been observed. */
  latestAtlasReceipt: ChatTurnCaptureReceipt | null;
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
  /**
   * True only when Atlas has evidence-bearing custody confirmation.
   * Source-reported success never sets this to true.
   */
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

  const typedAbsences: string[] = [];
  if (gatewayClientRef === null) typedAbsences.push("gateway_client:not_observed");
  if (input.backlogCount === null) typedAbsences.push("source_backlog_count:not_exposed");
  if (input.latestAtlasReceipt === null) typedAbsences.push("atlas_receipt:not_observed");
  if (receiptStanding === "not_confirmed") typedAbsences.push("atlas_receipt:custody_not_confirmed");
  if (lastAttemptAt === null) typedAbsences.push("source_last_attempt:not_exposed");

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
    endToEndCaptureEvidenced,
    typedAbsences,
  };
}
