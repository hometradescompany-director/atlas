import { FORGE_MEDIA_PRODUCER, validateForgeMediaHandoff } from "@/contracts/forge-media-handoff/v1";
import type { EventIngestRequest } from "./event-ingest";

export const FORGE_EVENT_NAME = "world_weaver.media.handoff";
export const FORGE_EVENT_CLIENT_SLUG = FORGE_MEDIA_PRODUCER;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * The gateway transports the existing Forge contract; it does not create a
 * second media schema or promote provenance into authority. Exact fields close
 * the export boundary that the additive domain validator intentionally leaves
 * open. Other consumers retain their existing event behavior.
 */
export function validateForgeEventEnvelope(raw: Record<string, unknown>, occurredAt: string): string[] {
  const payload = isRecord(raw.payload) ? raw.payload : {};
  const handoff = payload.handoff;
  const violations = validateForgeMediaHandoff(handoff);
  const exact = (value: unknown, allowed: string[], path: string) => {
    if (isRecord(value) && Object.keys(value).some((key) => !allowed.includes(key))) {
      violations.push(`unexpected fields in ${path}`);
    }
  };
  exact(raw, ["contract", "event_id", "name", "occurred_at", "subject_ref", "atlas_entity_id", "source_sequence", "payload"], "event envelope");
  exact(payload, ["handoff"], "payload");
  if (!isRecord(handoff)) return violations;
  exact(handoff, ["contract", "producerSoftwareId", "handoffId", "artifactRef", "parentRefs", "transformationCount",
    "manifestDigest", "sidecarDigests", "rightsStanding", "likenessRightsEvidence", "protectedRegionStatuses",
    "recordedAt", "privacy", "grantsAuthority"], "handoff");
  const digest = (value: unknown, path: string) => {
    if (!isRecord(value)) return;
    exact(value, value.kind === "known" ? ["kind", "value", "algorithm"]
      : value.kind === "unknown" ? ["kind", "reason"] : ["kind"], path);
  };
  digest(handoff.manifestDigest, "manifestDigest");
  if (Array.isArray(handoff.sidecarDigests)) handoff.sidecarDigests.forEach((value) => digest(value, "sidecarDigests"));
  exact(handoff.privacy, ["containsRawMedia", "containsPromptText", "containsPii"], "privacy");
  const time = handoff.recordedAt;
  if (isRecord(time)) exact(time, time.kind === "known" ? ["kind", "value"] : ["kind", "reason"], "recordedAt");
  if (!isRecord(time) || time.kind !== "known" || typeof time.value !== "string"
    || !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(time.value)
    || Number.isNaN(Date.parse(time.value)) || new Date(time.value).toISOString() !== occurredAt) {
    violations.push("recordedAt must be a known timestamp with timezone matching occurred_at");
  }
  const likeness = handoff.likenessRightsEvidence;
  if (isRecord(likeness)) {
    exact(likeness, ["standing", "evidenceRef", "subjectCount", "assessedAt"], "likenessRightsEvidence");
    const ref = likeness.evidenceRef;
    if (isRecord(ref)) exact(ref, ref.kind === "known" ? ["kind", "ref", "sourceType"]
      : ref.kind === "unknown" ? ["kind", "reason"] : ["kind"], "likenessRightsEvidence.evidenceRef");
  }
  return violations;
}

function ordered(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(ordered);
  if (isRecord(value)) return Object.fromEntries(Object.keys(value).sort().map((key) => [key, ordered(value[key])]));
  return value;
}

/** JSONB reorders keys. It must not turn a genuine replay into a conflict. */
export function isIdenticalForgeReplay(stored: Record<string, unknown>, event: EventIngestRequest): boolean {
  if (stored.name !== event.name || typeof stored.occurred_at !== "string"
    || Number.isNaN(Date.parse(stored.occurred_at))
    || new Date(stored.occurred_at).toISOString() !== event.occurred_at
    || !isRecord(stored.payload)) return false;
  const previous = stored.payload;
  const previousEventId = previous.source_event_id;
  if (typeof previousEventId !== "string") return false;
  const previousEnvelope = {
    contract: previous.contract, eventId: previousEventId.toLowerCase(),
    sourceSequence: previous.source_sequence ?? null, subjectRef: previous.subject_ref ?? null,
    atlasEntityId: previous.atlas_entity_id ?? null, body: previous.body,
  };
  const currentEnvelope = {
    contract: event.contract, eventId: event.event_id.toLowerCase(),
    sourceSequence: event.source_sequence, subjectRef: event.subject_ref,
    atlasEntityId: event.atlas_entity_id, body: event.payload,
  };
  return JSON.stringify(ordered(previousEnvelope)) === JSON.stringify(ordered(currentEnvelope));
}
