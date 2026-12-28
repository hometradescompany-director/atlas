// Software Hub — GitHub repository-event normalization and topology projection.
//
// This module is deliberately pure:
// - no network calls;
// no new tables or registries;
// no GitHub mutation;
// no raw webhook payload retention.
//
// Steward/system_events remains the canonical append-only event spine.
// This adapter only turns an observed GitHub delivery into one bounded
// SystemEventInput, then derives a read-only topology projection from rows.

import type {
  JsonValue,
  SystemEventInput,
  SystemEventRow,
} from "@/modules/steward/types";

export const GITHUB_REPOSITORY_EVENT_CONTRACT =
  "github-repository-event/v1" as const;
export const REPOSITORY_EVENT_NAME = "repository.event.observed" as const;

type JsonObject = Record<string, unknown>;

export interface GithubRepositoryDelivery {
  /** X-GitHub-Delivery. Stable provider delivery identity used for dedup. */
  deliveryId: string;
  /** X-GitHub-Event. Kept open so future provider event families survive. */
  eventName: string;
  /** Parsed webhook body. Raw payload is inspected, never retained. */
  payload: unknown;
  /** Atlas observation time. Required so fallback timing stays deterministic. */
  receivedAt: string;
}

export interface RepositoryEventProjectionNode {
  id: string;
  kind: "repository" | "event" | "subject" | "actor" | "installation";
  label: string;
  occurredAt?: string;
  eventName?: string;
  action?: string | null;
  standing: "derived";
}

export interface RepositoryEventProjectionEdge {
  id: string;
  from: string;
  to: string;
  relation:
    | "observed_in"
    | "about"
    | "reported_sender"
    | "through_installation";
  standing: "observed" | "derived";
}

export interface RepositoryEventProjection {
  nodes: RepositoryEventProjectionNode[];
  edges: RepositoryEventProjectionEdge[];
  eventTypes: Array<{ name: string; count: number }>;
  capturedFromEventIds: string[];
}

const SUBJECT_KEYS: ReadonlyArray<[string, string]> = [
  ["pull_request", "pull_request"],
  ["issue", "issue"],
  ["discussion", "discussion"],
  ["discussion_comment", "discussion_comment"],
  ["release", "release"],
  ["workflow_run", "workflow_run"],
  ["workflow_job", "workflow_job"],
  ["check_run", "check_run"],
  ["check_suite", "check_suite"],
  ["deployment", "deployment"],
  ["deployment_status", "deployment_status"],
  ["commit_comment", "commit_comment"],
  ["issue_comment", "issue_comment"],
  ["pull_request_review", "review"],
  ["pull_request_review_comment", "comment"],
  ["create", "ref"],
  ["delete", "ref"],
];

function asObject(value: unknown): JsonObject | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function asId(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string" && value.trim()) return value.trim();
  return null;
}

function validIso(value: unknown): string | null {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return null;
  return new Date(value).toISOString();
}

function boundedToken(value: string, field: string): string {
  const token = value.trim();
  if (!token || token.length > 180 || !/^[A-Za-z0-9._:/-]+$/.test(token)) {
    throw new Error(`repository event: invalid ${field}`);
  }
  return token;
}

function githubRef(kind: string, id: string | null): string | null {
  return id ? `github-${kind}:${id}` : null;
}

function primarySubject(
  eventName: string,
  payload: JsonObject,
): { kind: string; value: JsonObject } | null {
  for (const [event, key] of SUBJECT_KEYS) {
    if (event !== eventName) continue;
    const value = asObject(payload[key]);
    if (value) return { kind: key, value };
  }

  // Future GitHub event families commonly expose an object under the event
  // name itself. This preserves unknown/future types without pretending we
  // understand more than the provider supplied.
  const sameNamed = asObject(payload[eventName]);
  return sameNamed ? { kind: eventName, value: sameNamed } : null;
}

function inferOccurredAt(
  eventName: string,
  payload: JsonObject,
  receivedAt: string,
): { occurredAt: string; basis: "provider-object" | "delivery-received" } {
  const subject = primarySubject(eventName, payload);
  const candidateObjects = [
    subject?.value ?? null,
    asObject(payload["head_commit"]),
    asObject(payload["repository"]),
    payload,
  ].filter(Boolean) as JsonObject[];

  const keys = [
    "updated_at",
    "created_at",
    "published_at",
    "started_at",
    "completed_at",
    "submitted_at",
    "timestamp",
    "pushed_at",
  ];

  for (const object of candidateObjects) {
    for (const key of keys) {
      const iso = validIso(object[key]);
      if (iso) return { occurredAt: iso, basis: "provider-object" };
    }
  }

  const fallback = validIso(receivedAt);
  if (!fallback) {
    throw new Error("repository event: receivedAt must be ISO-8601");
  }
  return { occurredAt: fallback, basis: "delivery-received" };
}

function subjectRef(
  eventName: string,
  payload: JsonObject,
  repositoryId: string,
): string | null {
  const subject = primarySubject(eventName, payload);
  const id = subject ? asId(subject.value["id"]) : null;
  if (subject && id) return `github-${subject.kind}:${repositoryId}:${id}`;

  // Push/create/delete events may have no object id. A Git ref is a useful
  // repository-local subject, but it remains a relationship target, not truth.
  const ref = asNonEmptyString(payload["ref"]);
  if (ref) return `github-ref:${repositoryId}:${ref}`;
  return null;
}

/**
 * Normalize any GitHub repository webhook delivery into the existing Steward
 * event spine. Known and future X-GitHub-Event values take the same path.
 *
 * Privacy boundary: names, logins, email addresses, URLs and the raw provider
 * payload are intentionally not copied. Stable numeric/provider ids become
 * opaque references suitable for cross-boundary topology.
 */
export function normalizeGithubRepositoryDelivery(
  delivery: GithubRepositoryDelivery,
): SystemEventInput {
  const deliveryId = boundedToken(delivery.deliveryId, "deliveryId");
  const eventName = boundedToken(delivery.eventName, "eventName");
  const payload = asObject(delivery.payload);
  if (!payload) throw new Error("repository event: payload must be an object");

  const repository = asObject(payload["repository"]);
  const repositoryId = repository ? asId(repository["id"]) : null;
  if (!repositoryId) {
    throw new Error("repository event: payload.repository.id is required");
  }

  const action = asNonEmptyString(payload["action"]);
  const sender = asObject(payload["sender"]);
  const installation = asObject(payload["installation"]);
  const senderId = sender ? asId(sender["id"]) : null;
  const installationId = installation ? asId(installation["id"]) : null;
  const occurrence = inferOccurredAt(eventName, payload, delivery.receivedAt);

  const repositoryRef = `github-repository:${repositoryId}`;
  const safePayload: Record<string, JsonValue> = {
    contract: GITHUB_REPOSITORY_EVENT_CONTRACT,
    provider: "github",
    provider_event: eventName,
    action,
    delivery_id: deliveryId,
    repository_ref: repositoryRef,
    subject_ref: subjectRef(eventName, payload, repositoryId),
    actor_ref: githubRef("user", senderId),
    installation_ref: githubRef("installation", installationId),
    ref: asNonEmptyString(payload["ref"]),
    ref_type: asNonEmptyString(payload["ref_type"]),
    before: asNonEmptyString(payload["before"]),
    after: asNonEmptyString(payload["after"]),
    occurred_at_basis: occurrence.basis,
    raw_payload_retained: false,
    unknown_fields_omitted: true,
  };

  return {
    name: REPOSITORY_EVENT_NAME,
    pillar: "intelligence",
    cellKind: "repository",
    cellId: repositoryRef,
    occurredAt: occurrence.occurredAt,
    dedupKey: `github.delivery:${deliveryId}`,
    payload: safePayload,
  };
}

function eventPayload(row: SystemEventRow): Record<string, JsonValue> | null {
  return row.payload && typeof row.payload === "object" && !Array.isArray(row.payload)
    ? row.payload
    : null;
}

function payloadString(
  payload: Record<string, JsonValue>,
  key: string,
): string | null {
  const value = payload[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

/**
 * Read-only projection for Cosmos/public topology. It never writes state and
 * never upgrades temporal adjacency or semantic proximity into causality.
 */
export function projectRepositoryEventTopology(
  rows: readonly SystemEventRow[],
): RepositoryEventProjection {
  const nodes = new Map<string, RepositoryEventProjectionNode>();
  const edges = new Map<string, RepositoryEventProjectionEdge>();
  const counts = new Map<string, number>();
  const capturedFromEventIds: string[] = [];

  for (const row of rows) {
    if (row.name !== REPOSITORY_EVENT_NAME) continue;
    const payload = eventPayload(row);
    if (!payload || payloadString(payload, "provider") !== "github") continue;

    const repositoryRef =
      payloadString(payload, "repository_ref") ?? row.cell_id ?? null;
    if (!repositoryRef) continue;

    const providerEvent =
      payloadString(payload, "provider_event") ?? "unknown";
    const action = payloadString(payload, "action");
    const eventNodeId = `repository-event:${row.id}`;

    capturedFromEventIds.push(row.id);
    counts.set(providerEvent, (counts.get(providerEvent) ?? 0) + 1);

    nodes.set(repositoryRef, {
      id: repositoryRef,
      kind: "repository",
      label: repositoryRef,
      standing: "derived",
    });
    nodes.set(eventNodeId, {
      id: eventNodeId,
      kind: "event",
      label: action ? `${providerEvent}.${action}` : providerEvent,
      occurredAt: row.occurred_at,
      eventName: providerEvent,
      action,
      standing: "derived",
    });

    const observedIn = `${eventNodeId}:observed_in:${repositoryRef}`;
    edges.set(observedIn, {
      id: observedIn,
      from: eventNodeId,
      to: repositoryRef,
      relation: "observed_in",
      standing: "observed",
    });

    const related: Array<[
      "subject_ref" | "actor_ref" | "installation_ref",
      RepositoryEventProjectionNode["kind"],
      RepositoryEventProjectionEdge["relation"],
    ]> = [
      ["subject_ref", "subject", "about"],
      ["actor_ref", "actor", "reported_sender"],
      ["installation_ref", "installation", "through_installation"],
    ];

    for (const [payloadKey, kind, relation] of related) {
      const ref = payloadString(payload, payloadKey);
      if (!ref) continue;
      nodes.set(ref, {
        id: ref,
        kind,
        label: ref,
        standing: "derived",
      });
      const edgeId = `${eventNodeId}:${relation}:${ref}`;
      edges.set(edgeId, {
        id: edgeId,
        from: eventNodeId,
        to: ref,
        relation,
        standing: "derived",
      });
    }
  }

  return {
    nodes: [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id)),
    edges: [...edges.values()].sort((a, b) => a.id.localeCompare(b.id)),
    eventTypes: [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    capturedFromEventIds,
  };
}
