import { describe, it } from "vitest";
import assert from "node:assert/strict";
import {
  bindGenomeCoordinate,
  cellExpression,
  coordinateKey,
  DIRECTIONS,
  DIRECTION_YANG_HALL,
  HYPERBOLIC_PSEUDO_CONFIG,
  isTopologyCoordinate,
  MAX_CELL_GENERATION,
  moveTopology,
  SCALES,
  UNASSIGNED_YANG_HALLS,
  type Direction,
  type TopologyCoordinate,
} from "../genome-topology.ts";

const root: TopologyCoordinate = {
  path: [{ scale: "universal-alpha", ref: "root:endless-technologies" }],
  direction: "dynamis",
};

describe("Atlas Hyperbolic Pseudo / v0", () => {
  it("has eight unique directions and eight ordered scale slots", () => {
    assert.deepEqual(DIRECTIONS, ["dynamis", "geometri", "episteme", "potenti", "recursi", "logos", "poiesa", "kards"]);
    assert.equal(new Set(SCALES).size, 8);
    assert.equal(SCALES[0], "universal-alpha");
    assert.equal(SCALES[7], "cell");
    assert.equal(HYPERBOLIC_PSEUDO_CONFIG.runtimeActivation, false);
    assert.equal(HYPERBOLIC_PSEUDO_CONFIG.grantsAuthority, false);
    assert(Object.isFrozen(HYPERBOLIC_PSEUDO_CONFIG));
    assert(Object.isFrozen(DIRECTIONS));
    assert(Object.isFrozen(SCALES));
  });

  it("preserves the unresolved hall names and legacy spellings", () => {
    assert.equal(DIRECTION_YANG_HALL.geometri, "Geometria");
    assert.equal(DIRECTION_YANG_HALL.kards, null);
    assert.deepEqual(UNASSIGNED_YANG_HALLS, ["Harmonia", "Kairos"]);
  });

  it("accepts each recursive prefix and produces distinct direction keys", () => {
    const path = SCALES.map((scale, i) => ({ scale, ref: "synthetic:" + i }));
    const keys = new Set<string>();
    for (let length = 1; length <= SCALES.length; length++) {
      for (const direction of DIRECTIONS) {
        const coordinate = { path: path.slice(0, length), direction };
        assert(isTopologyCoordinate(coordinate));
        keys.add(coordinateKey(coordinate));
      }
    }
    assert.equal(keys.size, 64);
  });

  it("rejects malformed, skipped, reserved and excessive coordinate segments", () => {
    for (const invalid of [
      null, {}, { ...root, direction: "kairos" }, { ...root, path: [] },
      { ...root, path: [{ scale: "cell", ref: "x" }] },
      { ...root, path: [{ scale: "universal-alpha", ref: "x/y" }] },
      { ...root, path: [{ scale: "universal-alpha", ref: "x@y" }] },
      { ...root, path: [{ scale: "universal-alpha", ref: "x".repeat(97) }] },
      { ...root, path: Array(9).fill(root.path[0]) },
      { ...root, path: Array(1) },
    ]) assert.equal(isTopologyCoordinate(invalid), false);
  });

  it("accepts both pure poles and makes complementary integer sequences", () => {
    assert.deepEqual(cellExpression("yin", 0), { anchor: "yin", generation: 0, yin: 1, yang: 0, grantsAuthority: false });
    assert.deepEqual(cellExpression("yang", 0), { anchor: "yang", generation: 0, yin: 0, yang: 1, grantsAuthority: false });
    let first = 1;
    let second = 0;
    for (let generation = 0; generation <= MAX_CELL_GENERATION; generation++) {
      const yin = cellExpression("yin", generation);
      const yang = cellExpression("yang", generation);
      assert.deepEqual([yin.yin, yin.yang], [first, second]);
      assert.deepEqual([yang.yin, yang.yang], [second, first]);
      assert(Number.isSafeInteger(yin.yin));
      assert.equal(yin.grantsAuthority, false);
      [first, second] = [first + second, first];
    }
  });

  it("bounds the recurrence at all external inputs", () => {
    for (const generation of [-1, 1.5, NaN, Infinity, MAX_CELL_GENERATION + 1]) {
      assert.throws(() => cellExpression("yin", generation), RangeError);
    }
    assert.throws(() => cellExpression("neither" as "yin", 0), RangeError);
  });

  it("advances only on movement while preserving identity and previous state", () => {
    const initial = { coordinate: root, turn: 7 };
    assert.deepEqual(moveTopology(initial, "dynamis"), { ok: false, reason: "same_direction" });
    assert.deepEqual(moveTopology(initial, "unknown" as Direction), { ok: false, reason: "invalid_direction" });
    const moved = moveTopology(initial, "logos");
    assert(moved.ok);
    assert.equal(moved.state.turn, 8);
    assert.deepEqual(moved.state.coordinate.path, root.path);
    assert.notEqual(moved.state.coordinate.path, root.path);
    assert.equal(initial.coordinate.direction, "dynamis");
    assert.equal(initial.turn, 7);
    assert.deepEqual(moveTopology({ ...initial, turn: -1 }, "logos"), { ok: false, reason: "invalid_state" });
    assert.deepEqual(moveTopology({ ...initial, turn: Number.MAX_SAFE_INTEGER }, "logos"), { ok: false, reason: "turn_limit" });
  });

  it("binds only to existing Genome identities and preserves typed absence", () => {
    const node = { id: root.path[0]!.ref, kind: "root", grantsAuthority: false } as const;
    const missingNode = { ...node, kind: "typed-absence" };
    assert.deepEqual(bindGenomeCoordinate([node], root), {
      standing: "resolved",
      nodeRef: node.id,
      coordinate: coordinateKey(root),
      grantsAuthority: false,
    });
    assert.equal(bindGenomeCoordinate([missingNode], root).standing, "typed-absence");
    assert.equal(bindGenomeCoordinate([], root).standing, "unresolved");
    assert.throws(() => bindGenomeCoordinate([node, node], root), /duplicate/);
  });
});
