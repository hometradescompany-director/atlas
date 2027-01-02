// Pure, synthetic reference implementation. No Atlas runtime or external I/O.
import { createHash } from "node:crypto";

export const GOODS = ["energy", "memory", "alloy", "compute"] as const;
export const PLACES = ["harbour", "forge", "observatory"] as const;
export type Good = (typeof GOODS)[number];
export type Place = (typeof PLACES)[number];
type Cargo = Record<Good, number>;
export type Genesis = Readonly<{
  lineage: string;
  instance: string;
  seed: number;
}>;
export type Command =
  | Readonly<{ kind: "acquire" | "exchange"; good: Good; quantity: number }>
  | Readonly<{ kind: "travel"; place: Place }>
  | Readonly<{ kind: "incubate" }>;
export type State = Readonly<{
  genesis: Genesis;
  turn: number;
  place: Place;
  credits: number;
  cargo: Readonly<Cargo>;
}>;
export type Entry = Readonly<{
  sequence: number;
  previous: string;
  command: Command;
  digest: string;
}>;
export type Transcript = Readonly<{
  schema: "reality-exchange/v1.1";
  genesis: Genesis;
  entries: readonly Entry[];
}>;
export const MAX_TURNS = 256;
export const CAPACITY = 40;
export const INITIAL_CREDITS = 200;
const idPattern = /^[a-zA-Z0-9_-]{1,64}$/;
const integer = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= min && n <= max;
const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Expected object");
  return value as Record<string, unknown>;
};
const exact = (o: Record<string, unknown>, keys: string[]) => {
  if (
    Object.keys(o).length !== keys.length ||
    keys.some((k) => !Object.hasOwn(o, k))
  )
    throw new Error("Unexpected fields");
};
const digest = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

export function genesisOf(input: unknown): Genesis {
  const g = object(input);
  exact(g, ["lineage", "instance", "seed"]);
  if (
    typeof g.lineage !== "string" ||
    !idPattern.test(g.lineage) ||
    typeof g.instance !== "string" ||
    !idPattern.test(g.instance) ||
    !integer(g.seed, 0, 0xffffffff)
  )
    throw new Error("Invalid genesis");
  return Object.freeze({
    lineage: g.lineage,
    instance: g.instance,
    seed: g.seed,
  });
}
export function initial(input: unknown): State {
  return Object.freeze({
    genesis: genesisOf(input),
    turn: 0,
    place: "harbour",
    credits: INITIAL_CREDITS,
    cargo: Object.freeze({ energy: 0, memory: 0, alloy: 0, compute: 0 }),
  });
}
// Fixed market algorithm; lineage and seed influence prices, instance identity does not.
export function price(state: State, good: Good): number {
  const h = digest([
    state.genesis.lineage,
    state.genesis.seed,
    state.turn,
    state.place,
    good,
  ]);
  return 2 + (Number.parseInt(h.slice(0, 8), 16) % 23);
}
export function commandOf(input: unknown): Command {
  const c = object(input);
  switch (c.kind) {
    case "acquire":
    case "exchange":
      exact(c, ["kind", "good", "quantity"]);
      if (!GOODS.includes(c.good as Good) || !integer(c.quantity, 1, CAPACITY))
        throw new Error("Invalid trade");
      return Object.freeze({
        kind: c.kind,
        good: c.good as Good,
        quantity: c.quantity,
      });
    case "travel":
      exact(c, ["kind", "place"]);
      if (!PLACES.includes(c.place as Place))
        throw new Error("Unknown destination");
      return Object.freeze({ kind: c.kind, place: c.place as Place });
    case "incubate":
      exact(c, ["kind"]);
      return Object.freeze({ kind: c.kind });
    default:
      throw new Error("Unknown command");
  }
}
export function transition(state: State, input: unknown): State {
  const c = commandOf(input);
  if (state.turn >= MAX_TURNS) throw new Error("Session complete");
  let { credits, place } = state;
  const cargo = { ...state.cargo };
  switch (c.kind) {
    case "acquire": {
      const cost = price(state, c.good) * c.quantity;
      if (cost > credits) throw new Error("Insufficient credits");
      if (
        Object.values(cargo).reduce((a, b) => a + b, 0) + c.quantity >
        CAPACITY
      )
        throw new Error("Cargo full");
      credits -= cost;
      cargo[c.good] += c.quantity;
      break;
    }
    case "exchange":
      if (cargo[c.good] < c.quantity) throw new Error("Insufficient cargo");
      credits += price(state, c.good) * c.quantity;
      cargo[c.good] -= c.quantity;
      break;
    case "travel":
      if (c.place === place) throw new Error("Already there");
      place = c.place;
      break;
    case "incubate":
      break;
  }
  return Object.freeze({
    genesis: state.genesis,
    turn: state.turn + 1,
    place,
    credits,
    cargo: Object.freeze(cargo),
  });
}
export function create(input: unknown): Transcript {
  return Object.freeze({
    schema: "reality-exchange/v1.1",
    genesis: genesisOf(input),
    entries: Object.freeze([]),
  });
}
const root = (genesis: Genesis) => digest(["reality-exchange/v1.1", genesis]);
export function stateDigest(state: State): string {
  return digest([
    state.genesis,
    state.turn,
    state.place,
    state.credits,
    GOODS.map((g) => state.cargo[g]),
  ]);
}
function event(previous: string, command: Command, state: State): Entry {
  return Object.freeze({
    sequence: state.turn,
    previous,
    command,
    digest: digest([previous, command, stateDigest(state)]),
  });
}
// The caller supplies the expected instance, not an identity inferred from an imported history.
export function replay(
  expected: Genesis,
  input: unknown,
): { state: State; transcript: Transcript; head: string } {
  const genesis = genesisOf(expected);
  const t = object(input);
  exact(t, ["schema", "genesis", "entries"]);
  const received = genesisOf(t.genesis);
  if (
    t.schema !== "reality-exchange/v1.1" ||
    digest(received) !== digest(genesis)
  )
    throw new Error("Genesis mismatch");
  if (!Array.isArray(t.entries) || t.entries.length > MAX_TURNS)
    throw new Error("Invalid history length");
  let state = initial(genesis),
    head = root(genesis);
  const entries: Entry[] = [];
  for (const raw of t.entries) {
    const entry = object(raw);
    exact(entry, ["sequence", "previous", "command", "digest"]);
    const command = commandOf(entry.command);
    state = transition(state, command);
    const next = event(head, command, state);
    if (
      entry.sequence !== next.sequence ||
      entry.previous !== head ||
      entry.digest !== next.digest
    )
      throw new Error("History mismatch");
    entries.push(next);
    head = next.digest;
  }
  return {
    state,
    head,
    transcript: Object.freeze({
      schema: "reality-exchange/v1.1",
      genesis,
      entries: Object.freeze(entries),
    }),
  };
}
export function append(
  expected: Genesis,
  history: unknown,
  input: unknown,
): Transcript {
  const verified = replay(expected, history);
  const command = commandOf(input);
  const next = event(
    verified.head,
    command,
    transition(verified.state, command),
  );
  return Object.freeze({
    ...verified.transcript,
    entries: Object.freeze([...verified.transcript.entries, next]),
  });
}
