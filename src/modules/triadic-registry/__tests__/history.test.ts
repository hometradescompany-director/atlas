import { describe, expect, it } from "vitest";
import { allocateChild, initialNodes } from "../registry";
import { CHILD_ALLOCATED, INITIALIZED, replayHistory, validateRequest } from "../history";

const uuid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const init = () => ({
  id: uuid(1),
  name: INITIALIZED,
  actorUserId: uuid(100),
  occurredAt: "2026-10-12T20:00:00+00:00",
  payload: {
    version: 1,
    sequence: 1,
    requestId: uuid(10),
    evidenceRefs: ["episode:opaque"],
    nodes: initialNodes().map((node) => ({ ...node, path: [...node.path] })),
  },
});
const child = () => ({
  id: uuid(2),
  name: CHILD_ALLOCATED,
  actorUserId: uuid(100),
  occurredAt: "2026-10-12T20:00:00+00:00",
  payload: {
    version: 1,
    sequence: 2,
    requestId: uuid(20),
    evidenceRefs: [],
    node: { ...allocateChild(initialNodes(), "atlas:1", 10), path: [1, 10] },
  },
});

describe("strict event-sourced experimental lineage", () => {
  it("replays attributable receipts without timestamp tie ambiguity or copied evidence", () => {
    const result = replayHistory([init(), child()]);
    expect(result.nodes.at(-1)?.id).toBe("atlas:1.10");
    expect(result.events[0].payload.evidenceRefs).toEqual(["episode:opaque"]);
    expect(replayHistory([])).toEqual({ nodes: [], events: [] });
  });
  it("replays a long allocation history incrementally", () => {
    const allocations = Array.from({ length: 1000 }, (_, index) => {
      const sequence = index + 2;
      const segment = index + 10;
      const node = allocateChild(initialNodes(), "atlas:1", segment);
      return {
        id: uuid(sequence),
        name: CHILD_ALLOCATED,
        actorUserId: uuid(100),
        occurredAt: "2026-10-12T20:00:00+00:00",
        payload: {
          version: 1,
          sequence,
          requestId: uuid(index + 2000),
          evidenceRefs: [],
          node: { ...node, path: [...node.path] },
        },
      };
    });
    const result = replayHistory([init(), ...allocations]);
    expect(result.events).toHaveLength(1001);
    expect(result.nodes).toHaveLength(1004);
    expect(result.nodes.at(-1)?.id).toBe("atlas:1.1009");
  });
  it("rejects absent initialization, repeated initialization and duplicate allocation", () => {
    expect(() => replayHistory([child()])).toThrow();
    expect(() =>
      replayHistory([
        init(),
        {
          ...init(),
          id: uuid(3),
          payload: { ...init().payload, sequence: 2, requestId: uuid(30) },
        },
      ]),
    ).toThrow();
    expect(() =>
      replayHistory([
        init(),
        child(),
        {
          ...child(),
          id: uuid(3),
          payload: { ...child().payload, sequence: 3, requestId: uuid(30) },
        },
      ]),
    ).toThrow();
  });
  it("rejects unknown versions, sequence corruption and malformed payloads", () => {
    for (const change of [
      { version: 2 },
      { sequence: 0 },
      { sequence: 3 },
      { sequence: "1" },
      { requestId: "bad" },
      { evidenceRefs: [""] },
      { evidenceRefs: ["x", "x"] },
      { evidenceRefs: ["has space"] },
      { evidenceRefs: [null] },
      { evidenceRefs: {} },
      { nodes: [] },
      { extra: true },
    ]) {
      expect(() =>
        replayHistory([{ ...init(), payload: { ...init().payload, ...change } }]),
      ).toThrow();
    }
    for (const change of [
      { name: "registry.promoted" },
      { actorUserId: null },
      { actorUserId: "bad" },
      { id: "bad" },
      { occurredAt: "yesterday" },
      { occurredAt: "2026-02-31T20:00:00Z" },
      { occurredAt: "2026-10-12T24:00:00Z" },
      { payload: null },
      { extra: true },
    ]) {
      expect(() => replayHistory([{ ...init(), ...change }])).toThrow();
    }
    expect(() => replayHistory([child(), init()])).toThrow();
    expect(() => replayHistory([init(), { ...child(), id: uuid(1) }])).toThrow();
    expect(() =>
      replayHistory([init(), { ...child(), payload: { ...child().payload, requestId: uuid(10) } }]),
    ).toThrow();
    for (const input of [null, {}, [null], Array(1)]) expect(() => replayHistory(input)).toThrow();
  });
  it("rejects noncanonical or conflicting nodes and seed hypotheses", () => {
    for (const change of [
      { id: "atlas:1.010" },
      { root: "twin-steward" },
      { parentId: "missing" },
      { path: [2, 10] },
      { path: Object.assign(Array(3), { 0: 1, 2: 10 }) },
      { schemaVersion: 2 },
      { extra: true },
    ]) {
      expect(() =>
        replayHistory([
          init(),
          {
            ...child(),
            payload: { ...child().payload, node: { ...child().payload.node, ...change } },
          },
        ]),
      ).toThrow();
    }
    const corrupted = init();
    corrupted.payload.nodes[1].root = "twin-steward";
    expect(() => replayHistory([corrupted])).toThrow();
  });
  it("detaches and freezes receipts and nodes from caller input", () => {
    const initialization = init();
    const input = [initialization, child()];
    const before = JSON.stringify(input);
    const result = replayHistory(input);
    expect(JSON.stringify(input)).toBe(before);
    initialization.payload.evidenceRefs.push("later");
    expect(result.events[0].payload.evidenceRefs).toEqual(["episode:opaque"]);
    expect(Object.isFrozen(result.events[0].payload.nodes?.[1].path)).toBe(true);
    expect(Object.isFrozen(result.nodes)).toBe(true);
  });
  it("validates bounded opaque evidence and actor/request attribution", () => {
    for (const refs of [
      ["x".repeat(513)],
      ["line\nbreak"],
      ["\u007f"],
      Array(1),
      Array.from({ length: 33 }, (_, index) => `episode:${index}`),
    ]) {
      expect(() => validateRequest(uuid(1), uuid(2), refs)).toThrow();
    }
    expect(() =>
      validateRequest(
        uuid(1),
        uuid(2),
        Array.from({ length: 32 }, (_, index) => `episode:${index}`),
      ),
    ).not.toThrow();
    expect(() => validateRequest(uuid(1), uuid(2), ["😀".repeat(512)])).not.toThrow();
    expect(() => validateRequest(uuid(1), "staff", [])).toThrow();
  });
  it("rejects histories that exceed the complete replay bound", () => {
    expect(() => replayHistory(Array(1025))).toThrow("History exceeds replay limit");
  });
});
