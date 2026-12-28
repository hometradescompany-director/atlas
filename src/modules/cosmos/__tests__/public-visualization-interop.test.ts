import { describe, expect, it, vi } from "vitest";
import {
  buildHorizonsVectorUrl,
  fetchHorizonsVectors,
  parseHorizonsVectorResult,
} from "../nasa-horizons";
import {
  toCosmographProjection,
  toNeo4jProjection,
  type InteropGraph,
} from "../public-visualization-interop";

const graph: InteropGraph = {
  nodes: [
    { id: "repo:atlas", kind: "repository", label: "Atlas" },
    {
      id: "event:1",
      kind: "event",
      label: "pull_request.opened",
      occurredAt: "2026-09-20T06:00:00.000Z",
    },
  ],
  edges: [
    {
      id: "edge:1",
      source: "event:1",
      target: "repo:atlas",
      relation: "observed_in",
    },
  ],
};

describe("public visualization interop", () => {
  it("projects the same Atlas graph into Cosmograph-compatible points/links", () => {
    const out = toCosmographProjection(graph);
    expect(out.points).toHaveLength(2);
    expect(out.links).toEqual([
      {
        id: "edge:1",
        source: "event:1",
        target: "repo:atlas",
        relation: "observed_in",
      },
    ]);
    expect(out.derivative).toBe(true);
    expect(out.grantsAuthority).toBe(false);
  });

  it("projects the same Atlas graph into Neo4j-neutral rows", () => {
    const out = toNeo4jProjection(graph);
    expect(out.nodes[0]?.labels).toContain("AtlasProjection");
    expect(out.relationships[0]?.type).toBe("OBSERVED_IN");
    expect(out.derivative).toBe(true);
    expect(out.grantsAuthority).toBe(false);
  });
});

describe("NASA/JPL Horizons adapter", () => {
  it("builds an official Horizons vector query", () => {
    const url = buildHorizonsVectorUrl({
      command: "499",
      startTime: "2026-09-20T00:00:00Z",
      stopTime: "2026-09-21T00:00:00Z",
      stepSize: "6 h",
    });
    expect(url).toContain("ssd.jpl.nasa.gov%2Fapi%2Fhorizons.api").toBe(false);
    expect(url).toContain("ssd.jpl.nasa.gov/api/horizons.api");
    expect(url).toContain("EPHEM_TYPE=VECTORS");
    expect(url).toContain("COMMAND=");
  });

  it("parses a CSV vector result block", () => {
    const result = `
header
$$SOE
2461303.500000000, A.D. 2026-Sep-20 00:00:00.0000, 1.0, 2.0, 3.0, 0, 0, 0,
2461303.750000000, A.D. 2026-Sep-20 06:00:00.0000, 4.0, 5.0, 6.0, 0, 0, 0,
$$EOE
footer
`;
    expect(parseHorizonsVectorResult(result)).toEqual([
      {
        epoch: "A.D. 2026-Sep-20 00:00:00.0000",
        x: 1,
        y: 2,
        z: 3,
      },
      {
        epoch: "A.D. 2026-Sep-20 06:00:00.0000",
        x: 4,
        y: 5,
        z: 6,
      },
    ]);
  });

  it("can perform the live adapter through an injected fetch boundary", async () => {
    const fakeFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          signature: { source: "NASA/JPL Horizons API", version: "1.3" },
          result: "$$SOE\n1, epoch, 1, 2, 3, 0, 0, 0,\n$$EOE",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    ) as typeof fetch;

    const out = await fetchHorizonsVectors(
      {
        command: "499",
        startTime: "2026-09-20T00:00:00Z",
        stopTime: "2026-09-21T00:00:00Z",
        stepSize: "6 h",
      },
      fakeFetch,
      new Date("2026-09-20T06:00:00Z"),
    );

    expect(fakeFetch).toHaveBeenCalledOnce();
    expect(out.provider).toBe("NASA/JPL Horizons");
    expect(out.sourceVersion).toBe("1.3");
    expect(out.samples).toEqual([{ epoch: "epoch", x: 1, y: 2, z: 3 }]);
    expect(out.grantsAuthority).toBe(false);
  });
});
