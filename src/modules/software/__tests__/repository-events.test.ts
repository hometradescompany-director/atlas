import { describe, expect, it } from "vitest";
import type { SystemEventRow } from "@/modules/steward/types";
import {
  REPOSITORY_EVENT_NAME,
  normalizeGithubRepositoryDelivery,
  projectRepositoryEventTopology,
} from "../repository-events";

const receivedAt = "2026-09-20T06:00:00.000Z";

describe("GitHub repository event normalization", () => {
  it("normalizes a pull_request delivery without retaining PII or raw payload", () => {
    const event = normalizeGithubRepositoryDelivery({
      deliveryId: "8f17c2aa-1111-4222-8333-aaaaaaaaaaaa",
      eventName: "pull_request",
      receivedAt,
      payload: {
        action: "opened",
        repository: { id: 1350249152, full_name: "private-owner/private-repo" },
        sender: { id: 42, login: "human-login", email: "private@example.com" },
        installation: { id: 99 },
        pull_request: {
          id: 7001,
          created_at: "2026-09-20T05:59:00Z",
          title: "Private title",
        },
      },
    });

    expect(event.name).toBe(REPOSITORY_EVENT_NAME);
    expect(event.cellKind).toBe("repository");
    expect(event.cellId).toBe("github-repository:1350249152");
    expect(event.dedupKey).toBe(
      "github.delivery:8f17c2aa-1111-4222-8333-aaaaaaaaaaaa",
    );
    expect(event.occurredAt).toBe("2026-09-20T05:59:00.000Z");
    expect(event.payload).toMatchObject({
      provider: "github",
      provider_event: "pull_request",
      action: "opened",
      repository_ref: "github-repository:1350249152",
      subject_ref: "github-pull_request:1350249152:7001",
      actor_ref: "github-user:42",
      installation_ref: "github-installation:99",
      raw_payload_retained: false,
    });

    const serialized = JSON.stringify(event);
    expect(serialized).not.toContain("human-login");
    expect(serialized).not.toContain("private@example.com");
    expect(serialized).not.toContain("Private title");
    expect(serialized).not.toContain("private-owner/private-repo");
  });

  it("accepts a future unknown GitHub event family through the generic path", () => {
    const event = normalizeGithubRepositoryDelivery({
      deliveryId: "future-event-001",
      eventName: "quantum_merge_train",
      receivedAt,
      payload: {
        action: "synchronized",
        repository: { id: 1350249152 },
        sender: { id: 42 },
        quantum_merge_train: {
          id: 123,
          updated_at: "2026-09-20T05:58:30Z",
          confidential_future_field: "not retained",
        },
      },
    });

    expect(event.payload).toMatchObject({
      provider_event: "quantum_merge_train",
      action: "synchronized",
      subject_ref: "github-quantum_merge_train:1350249152:123",
      unknown_fields_omitted: true,
    });
    expect(JSON.stringify(event)).not.toContain("confidential_future_field");
  });

  it("falls back to receivedAt when no provider occurrence timestamp exists", () => {
    const event = normalizeGithubRepositoryDelivery({
      deliveryId: "push-001",
      eventName: "push",
      receivedAt,
      payload: {
        repository: { id: 1350249152 },
        sender: { id: 42 },
        ref: "refs/heads/main",
        before: "1111111",
        after: "2222222",
      },
    });

    expect(event.occurredAt).toBe(receivedAt);
    expect(event.payload?.["occurred_at_basis"]).toBe("delivery-received");
    expect(event.payload?.["subject_ref"]).toBe(
      "github-ref:1350249152:refs/heads/main",
    );
  });

  it("is idempotent on the GitHub delivery id", () => {
    const input = {
      deliveryId: "same-delivery",
      eventName: "repository",
      receivedAt,
      payload: {
        action: "edited",
        repository: { id: 1350249152, updated_at: receivedAt },
        sender: { id: 42 },
      },
    };
    expect(normalizeGithubRepositoryDelivery(input).dedupKey).toBe(
      normalizeGithubRepositoryDelivery(input).dedupKey,
    );
  });
});

describe("repository event topology projection", () => {
  it("projects repository/event/subject relations without inventing causality", () => {
    const normalized = normalizeGithubRepositoryDelivery({
      deliveryId: "pr-001",
      eventName: "pull_request",
      receivedAt,
      payload: {
        action: "closed",
        repository: { id: 1350249152 },
        sender: { id: 42 },
        pull_request: { id: 7001, updated_at: receivedAt },
      },
    });

    const row: SystemEventRow = {
      id: "atlas-event-1",
      name: normalized.name,
      pillar: normalized.pillar,
      actor_user_id: null,
      cell_kind: normalized.cellKind ?? null,
      cell_id: normalized.cellId ?? null,
      payload: normalized.payload ?? {},
      occurred_at: normalized.occurredAt ?? receivedAt,
      created_at: receivedAt,
      dedup_key: normalized.dedupKey ?? null,
    };

    const topology = projectRepositoryEventTopology([row]);

    expect(topology.nodes.map((node) => node.kind)).toEqual(
      expect.arrayContaining(["repository", "event", "subject", "actor"]),
    );
    expect(topology.edges.map((edge) => edge.relation)).toEqual(
      expect.arrayContaining(["observed_in", "about", "reported_sender"]),
    );
    expect(
      topology.edges.some((edge) =>
        ["causes", "caused_by", "triggered"].includes(edge.relation),
      ),
    ).toBe(false);
    expect(topology.eventTypes).toEqual([{ name: "pull_request", count: 1 }]);
  });
});
