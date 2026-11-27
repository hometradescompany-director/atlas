import { describe, expect, it } from "vitest";
import { EventContractError, parseEventIngest } from "../lib/event-ingest";

import { forgeEvent } from "./forge-event.fixture";

describe("Forge evidence in the Atlas event envelope", () => {
  it("accepts the original bounded handoff without promoting its rights or authority", () => {
    const event = forgeEvent();
    expect(parseEventIngest(event).payload).toEqual(event.payload);
  });

  it.each([
    ["raw media", { privacy: { containsRawMedia: true, containsPromptText: false, containsPii: false } }],
    ["authority", { grantsAuthority: true }],
    ["foreign producer", { producerSoftwareId: "diamond" }],
    ["unknown time", { recordedAt: { kind: "unknown", reason: "not supplied" } }],
    ["malformed time", { recordedAt: { kind: "known", value: "yesterday" } }],
    ["different source time", { recordedAt: { kind: "known", value: "2026-10-08T00:00:00Z" } }],
  ])("refuses nested %s before it can enter the event spine", (_name, change) => {
    const event = forgeEvent();
    expect(() => parseEventIngest({ ...event, payload: { handoff: { ...event.payload.handoff, ...change } } })).toThrow(EventContractError);
  });

  it.each([
    ["envelope", (e: any) => { e.story = "private narrative"; }],
    ["payload", (e: any) => { e.payload.world = "private graph"; }],
    ["handoff", (e: any) => { e.payload.handoff.promptText = "private prompt"; }],
    ["digest", (e: any) => { e.payload.handoff.manifestDigest.secret = "private credential"; }],
    ["sidecar", (e: any) => { e.payload.handoff.sidecarDigests[0].rawMedia = "private bytes"; }],
    ["recorded time", (e: any) => { e.payload.handoff.recordedAt.history = "private history"; }],
    ["privacy", (e: any) => { e.payload.handoff.privacy.owner = "private identity"; }],
    ["likeness evidence", (e: any) => { e.payload.handoff.likenessRightsEvidence = { standing: "unknown", evidenceRef: { kind: "unknown", reason: "not supplied", owner: "private identity" }, subjectCount: 0, assessedAt: "2026-10-07T00:00:00Z" }; }],
  ])("rejects unexpected %s fields rather than retaining hidden product data", (_name, mutate) => {
    const event = forgeEvent();
    mutate(event);
    expect(() => parseEventIngest(event)).toThrow(EventContractError);
  });

  it("keeps supported optional likeness rights evidence", () => {
    const event = forgeEvent();
    const handoff = { ...event.payload.handoff, likenessRightsEvidence: {
      standing: "verified", evidenceRef: { kind: "known", ref: "rights:subject-a", sourceType: "source_manifest" },
      subjectCount: 1, assessedAt: "2026-10-07T00:00:00Z",
    } };
    expect(parseEventIngest({ ...event, payload: { handoff } }).payload).toEqual({ handoff });
  });

  it("accepts equivalent source times after timezone normalization", () => {
    const event = forgeEvent();
    event.payload.handoff.recordedAt.value = "2026-10-07T10:00:00+10:00";
    expect(parseEventIngest(event).occurred_at).toBe("2026-10-07T00:00:00.000Z");
  });

  it("rejects timezone-less source history even when the envelope uses the same ambiguous time", () => {
    const event = forgeEvent();
    event.occurred_at = "2026-10-07T00:00:00";
    event.payload.handoff.recordedAt.value = "2026-10-07T00:00:00";
    expect(() => parseEventIngest(event)).toThrow(EventContractError);
  });

  it("preserves existing other-product event contracts", () => {
    expect(parseEventIngest({ ...forgeEvent(), name: "homeflow.property.observed", payload: { status: "ready" } }).payload).toEqual({ status: "ready" });
  });
});
