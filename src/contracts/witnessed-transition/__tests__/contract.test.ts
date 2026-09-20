import { describe, expect, it } from "vitest";
import { absent, present } from "@/witness/protocol/absence";
import type { LedgerEntry } from "@/witness/protocol/types";
import type { SystemEventRow } from "@/modules/steward/types";
import {
  WITNESSED_TRANSITION_CONTRACT,
  deriveWitnessIntegrity,
  evidenceRefsFromWitnessBundle,
  gitReceiptToTransitionSource,
  projectContinuitySignals,
  projectOrphanedTransitions,
  systemEventToWitnessedTransition,
  validateWitnessedTransition,
  witnessEntryToWitnessedTransition,
} from "@/contracts/witnessed-transition/v1";

const event = (over: Partial<SystemEventRow> = {}): SystemEventRow => ({
  id: "evt-1",
  name: "thing.changed",
  pillar: "operations",
  actor_user_id: "user-1",
  cell_kind: "thing",
  cell_id: "thing-1",
  payload: { ignored: "source stays canonical" },
  occurred_at: "2026-09-20T06:00:00.000Z",
  created_at: "2026-09-20T06:00:01.000Z",
  dedup_key: "thing:1",
  ...over,
});

const witnessEntry = (over: Partial<LedgerEntry> = {}): LedgerEntry =>
  ({
    protocolVersion: "witness/0.1",
    type: "OBSERVATION",
    entryId: "went-1",
    sequence: 1,
    previousEntryHash: "a".repeat(64),
    recordedAt: "2026-09-20T06:01:00.000Z",
    recorderVersion: "witness-recorder/0.1.0",
    deviceId: "device-1",
    entryHash: "b".repeat(64),
    signature: present({
      suite: "ECDSA-P256-SHA256",
      deviceId: "device-1",
      value: "sig",
    }),
    observation: {
      subject: present("Observed thing"),
      note: absent("STATUS_UNKNOWN", "No note supplied", "2026-09-20T06:01:00.000Z"),
      location: absent("NOT_LOCATED", "No location", "2026-09-20T06:01:00.000Z"),
      artifacts: [],
      tags: [],
    },
    ...over,
  }) as LedgerEntry;

describe("WitnessedTransition/v1", () => {
  it("projects a system event deterministically without copying payload truth", () => {
    const a = systemEventToWitnessedTransition(event());
    const b = systemEventToWitnessedTransition(event());

    expect(a).toEqual(b);
    expect(a.contract).toBe(WITNESSED_TRANSITION_CONTRACT);
    expect(a.transitionId).toBe("evt-1");
    expect(JSON.stringify(a)).not.toContain("source stays canonical");
    expect(a.source.receipt.kind).toBe("known");
    expect(a.source.recoveryRoute.kind).toBe("known");
  });

  it("never infers a fake predecessor from event arrival order", () => {
    const envelope = systemEventToWitnessedTransition(event());
    expect(envelope.predecessorRefs.kind).toBe("unknown");
  });

  it("fails closed when a consequential event lacks present authority", () => {
    const envelope = systemEventToWitnessedTransition(event(), {
      consequential: true,
    });
    const violations = validateWitnessedTransition(envelope);
    expect(violations.some((v) => v.rule === "authority")).toBe(true);
  });

  it("accepts a consequential event when authority and recovery are explicit", () => {
    const envelope = systemEventToWitnessedTransition(event(), {
      consequential: true,
      authorityPermissionRef: "delegation:abc",
      relationshipRefs: [],
      sourceDigest: "sha256:abc",
    });
    expect(validateWitnessedTransition(envelope)).toEqual([]);
  });

  it("keeps Witness recordedAt as observation time, not occurrence time", () => {
    const envelope = witnessEntryToWitnessedTransition(witnessEntry(), {
      recoveryRoute: "witness-store:bundle-1#entry=went-1",
    });
    expect(envelope.observedAt.kind).toBe("known");
    expect(envelope.occurredAt.kind).toBe("unknown");
    expect(envelope.predecessorRefs.kind).toBe("known");
  });

  it("surfaces missing Witness recovery as an explicit V2 integrity gap", () => {
    const envelope = witnessEntryToWitnessedTransition(witnessEntry(), {
      consequential: true,
      authorityPermissionRef: "delegation:witness",
    });
    const violations = validateWitnessedTransition(envelope);
    expect(violations.some((v) => v.rule === "recovery")).toBe(true);
  });

  it("projects Git object identity as a receipt without copying repository content", () => {
    const receipt = gitReceiptToTransitionSource({
      repository: "owner/repo",
      kind: "commit",
      oid: "abc123",
    });
    expect(receipt.ref).toEqual({ kind: "git_commit", id: "owner/repo@abc123" });
    expect(receipt.source.digest).toMatchObject({ kind: "known", value: "abc123" });
  });

  it("classifies materialized mutations as witnessed, orphaned, or indeterminate", () => {
    const envelope = systemEventToWitnessedTransition(event());
    const projected = projectOrphanedTransitions(
      [
        {
          mutationId: "evt-1",
          sourceSystem: "atlas",
          receipt: { kind: "known", value: "system_events:id=evt-1", provenance: { source: "test", confidence: "observed" } },
          consequential: true,
        },
        {
          mutationId: "evt-2",
          sourceSystem: "atlas",
          receipt: { kind: "known", value: "system_events:id=evt-2", provenance: { source: "test", confidence: "observed" } },
          consequential: true,
        },
        {
          mutationId: "evt-3",
          sourceSystem: "atlas",
          receipt: { kind: "unknown", absence: "status-unknown", question: "lookup failed" },
          consequential: false,
        },
      ],
      [envelope],
    );

    expect(projected.map((p) => p.standing)).toEqual([
      "witnessed",
      "orphaned",
      "indeterminate",
    ]);
  });

  it("suggests continuity only after recurrence across independent source systems", () => {
    const one = systemEventToWitnessedTransition(event());
    const two = {
      ...systemEventToWitnessedTransition(event({ id: "evt-2" })),
      source: {
        ...systemEventToWitnessedTransition(event({ id: "evt-2" })).source,
        system: "external.product",
      },
    };

    const signals = projectContinuitySignals([one, two]);
    expect(signals).toHaveLength(1);
    expect(signals[0]?.identityRef).toBe("thing:thing-1");
    expect(signals[0]?.candidateSignal).toBe(true);
  });

  it("does not auto-promote recurrence from a single source", () => {
    const one = systemEventToWitnessedTransition(event());
    const two = systemEventToWitnessedTransition(event({ id: "evt-2" }));
    const signals = projectContinuitySignals([one, two]);
    expect(signals[0]?.candidateSignal).toBe(false);
  });

  it("derives integrity using the existing heartbeat instead of inventing liveness", () => {
    const envelope = systemEventToWitnessedTransition(event());
    const reading = deriveWitnessIntegrity(
      envelope,
      { expectedIntervalSeconds: 60, idleFactor: 3, staleFactor: 12 },
      new Date("2026-09-20T06:00:30.000Z"),
    );
    expect(reading.standing).toBe("witnessed");
    expect(reading.heartbeat.liveness).toBe("live");
  });

  it("summarises Witness bundles by refs and verification standing only", () => {
    const refs = evidenceRefsFromWitnessBundle({
      protocolVersion: "witness/0.1",
      bundleId: "bundle-1",
      exportedAt: "2026-09-20T06:02:00.000Z",
      exportedBy: "device-1",
      entries: [],
      devices: [],
      artifacts: [],
      headHash: "c".repeat(64),
      verification: {
        protocolVersion: "witness/0.1",
        verifiedAt: "2026-09-20T06:02:00.000Z",
        entryCount: 0,
        headHash: "c".repeat(64),
        intact: true,
        signaturesChecked: 0,
        findings: [],
      },
    });

    expect(refs.map((r) => r.kind)).toEqual(["witness_chain", "content_digest"]);
    expect(JSON.stringify(refs)).not.toContain('"entries"');
  });
});
