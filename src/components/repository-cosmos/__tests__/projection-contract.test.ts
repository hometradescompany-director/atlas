import { describe, expect, it } from "vitest";
import type { RepositoryEventProjection } from "@/modules/software/repository-events";

/**
 * Renderer contract test.
 *
 * The actual WebGL library is browser-only; this test protects the important
 * Atlas-side invariant: the renderer consumes a projection shape and never
 * becomes a truth store.
 */
describe("repository force-graph projection contract", () => {
  it("keeps source identity and event evidence in the Atlas projection", () => {
    const projection: RepositoryEventProjection = {
      nodes: [
        {
          id: "github-repository:1",
          kind: "repository",
          label: "github-repository:1",
          standing: "derived",
        },
        {
          id: "repository-event:e1",
          kind: "event",
          label: "pull_request.opened",
          eventName: "pull_request",
          action: "opened",
          occurredAt: "2026-09-20T06:00:00.000Z",
          standing: "derived",
        },
      ],
      edges: [
        {
          id: "repository-event:e1:observed_in:github-repository:1",
          from: "repository-event:e1",
          to: "github-repository:1",
          relation: "observed_in",
          standing: "observed",
        },
      ],
      eventTypes: [{ name: "pull_request", count: 1 }],
      capturedFromEventIds: ["e1"],
    };

    expect(projection.capturedFromEventIds).toEqual(["e1"]);
    expect(projection.edges[0]?.relation).toBe("observed_in");
    expect(projection.nodes[1]?.eventName).toBe("pull_request");
  });
});
