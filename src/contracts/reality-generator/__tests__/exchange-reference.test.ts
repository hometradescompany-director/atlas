import { describe, expect, it } from "vitest";
import {
  append,
  create,
  replay,
  initial,
  price,
  stateDigest,
  transition,
  MAX_TURNS,
  GOODS,
} from "../../../../scripts/reality-generator/exchange";
const a = { lineage: "shared", instance: "alpha", seed: 73 };
const b = { ...a, instance: "beta" };
const buy = { kind: "acquire", good: "energy", quantity: 2 } as const;
const move = { kind: "travel", place: "forge" } as const;
const sell = { kind: "exchange", good: "energy", quantity: 1 } as const;
const run = (g: typeof a) =>
  [buy, move, sell].reduce((t, c) => append(g, t, c), create(g));
describe("Reality Generator V1.1 local reference", () => {
  it("replays independently from serialized genesis and commands", () => {
    const t = run(a),
      rebuilt = run(a);
    expect(t).toEqual(rebuilt);
    expect(replay(a, JSON.parse(JSON.stringify(t)))).toEqual(
      replay(a, rebuilt),
    );
  });
  it("shares market lineage, not identity or evidence", () => {
    const x = replay(a, run(a)),
      y = replay(b, run(b));
    expect(x.state.cargo).toEqual(y.state.cargo);
    expect(x.state.credits).toBe(y.state.credits);
    expect(GOODS.map((g) => price(x.state, g))).toEqual(
      GOODS.map((g) => price(y.state, g)),
    );
    expect(x.head).not.toBe(y.head);
    expect(stateDigest(x.state)).not.toBe(stateDigest(y.state));
  });
  it("diverges without changing the twin", () => {
    const x = run(a),
      y = run(b),
      before = JSON.stringify(y);
    const changed = append(a, x, { kind: "incubate" });
    expect(replay(a, changed).state.turn).toBe(4);
    expect(replay(b, y).state.turn).toBe(3);
    expect(JSON.stringify(y)).toBe(before);
  });
  it("rejects foreign genesis and transplanted events", () => {
    expect(() => replay(b, run(a))).toThrow("Genesis mismatch");
    expect(() => replay(b, { ...run(a), genesis: b })).toThrow(
      "History mismatch",
    );
  });
  it("rejects command tampering, reordered history, and forged digest", () => {
    const t = run(a);
    expect(() =>
      replay(a, {
        ...t,
        entries: [{ ...t.entries[0], command: { ...buy, quantity: 1 } }],
      }),
    ).toThrow("History mismatch");
    expect(() =>
      replay(a, { ...t, entries: [...t.entries].reverse() }),
    ).toThrow();
    expect(() =>
      replay(a, { ...t, entries: [{ ...t.entries[0], digest: "forged" }] }),
    ).toThrow("History mismatch");
  });
  it("preserves prior history on invalid trade", () => {
    const t = create(a),
      before = JSON.stringify(t);
    expect(() => append(a, t, sell)).toThrow("Insufficient cargo");
    expect(JSON.stringify(t)).toBe(before);
  });
  it("enforces quantity and exact schema", () => {
    for (const quantity of [-1, 0, 1.5, NaN, 41, "2"])
      expect(() => append(a, create(a), { ...buy, quantity })).toThrow();
    expect(() => append(a, create(a), { ...buy, authority: "atlas" })).toThrow(
      "Unexpected fields",
    );
  });
  it("charges exact integer credits, sells at observed market", () => {
    const start = initial(a);
    const next = transition(start, buy);
    expect(next.credits).toBe(start.credits - price(start, "energy") * 2);
    const end = transition(next, sell);
    expect(end.credits).toBe(next.credits + price(next, "energy"));
    expect(end.cargo.energy).toBe(1);
  });
  it("rejects insufficient credits and excess capacity", () => {
    const g = initial(a);
    const expensive = GOODS.find((good) => price(g, good) > 5);
    expect(expensive).toBeDefined();
    expect(() =>
      transition(g, { kind: "acquire", good: expensive!, quantity: 40 }),
    ).toThrow("Insufficient credits");
    const full = { ...g, credits: 10000, cargo: { ...g.cargo, memory: 40 } };
    expect(() => transition(full, buy)).toThrow("Cargo full");
  });
  it("bounds turns and imported history", () => {
    const s = { ...initial(a), turn: MAX_TURNS };
    expect(() => transition(s, { kind: "incubate" })).toThrow(
      "Session complete",
    );
    expect(() =>
      replay(a, { ...create(a), entries: Array(MAX_TURNS + 1).fill({}) }),
    ).toThrow("Invalid history length");
  });
  it("rejects unknown versions, extra fields and malformed genesis", () => {
    expect(() => replay(a, { ...create(a), schema: "unknown" })).toThrow();
    expect(() => replay(a, { ...create(a), state: {} })).toThrow();
    expect(() => create({ ...a, seed: -1 })).toThrow();
    expect(() => create({ ...a, instance: "" })).toThrow();
  });
  it("exposes frozen independent state and transcript", () => {
    const t = run(a),
      state = replay(a, t).state;
    expect(Object.isFrozen(t.entries)).toBe(true);
    expect(Object.isFrozen(t.entries[0].command)).toBe(true);
    expect(Object.isFrozen(state.cargo)).toBe(true);
    expect(Object.isFrozen(state.genesis)).toBe(true);
  });
});
