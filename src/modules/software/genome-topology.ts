// Hyperbolic Pseudo — an incubating, non-authoritative Atlas Genome lens.
// "Hyperbolic" names a recursive topology hypothesis, not a proven metric,
// biological law, human state, runtime entitlement, or autonomous workload.

export const TOPOLOGY_SCHEMA = "AtlasHyperbolicPseudo/v0" as const;

export const SCALES = Object.freeze([
  "universal-alpha",
  "directional-frame",
  "galactic-family",
  "galactic",
  "solar-family",
  "stellar-system",
  "world",
  "cell",
] as const);
export type Scale = (typeof SCALES)[number];

export const DIRECTIONS = Object.freeze([
  "dynamis",
  "geometri",
  "episteme",
  "potenti",
  "recursi",
  "logos",
  "poiesa",
  "kards",
] as const);
export type Direction = (typeof DIRECTIONS)[number];

// Preserve the user's eight names separately from the nine existing Yang halls.
// A null mapping is deliberately unresolved, not a new or missing game hall.
export const DIRECTION_YANG_HALL = Object.freeze({
  dynamis: "Dynamis",
  geometri: "Geometria",
  episteme: "Episteme",
  potenti: "Potentia",
  recursi: "Recursio",
  logos: "Logos",
  poiesa: "Poiesis",
  kards: null,
} as const satisfies Record<Direction, string | null>);
export const UNASSIGNED_YANG_HALLS = Object.freeze(["Harmonia", "Kairos"] as const);
export const MAX_CELL_GENERATION = 40;

export const HYPERBOLIC_PSEUDO_CONFIG = Object.freeze({
  schema: TOPOLOGY_SCHEMA,
  standing: "incubating",
  runtimeActivation: false,
  grantsAuthority: false,
  scales: SCALES,
  directions: DIRECTIONS,
  legacyYangHall: DIRECTION_YANG_HALL,
  unassignedYangHalls: UNASSIGNED_YANG_HALLS,
  maxCellGeneration: MAX_CELL_GENERATION,
} as const);

export type CoordinateSegment = Readonly<{ scale: Scale; ref: string }>;
export type TopologyCoordinate = Readonly<{
  path: readonly CoordinateSegment[];
  direction: Direction;
}>;

// Restricted, reversible ASCII identifiers; no PII or unbounded input.
const SAFE_REF = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,95}$/;

export function isTopologyCoordinate(value: unknown): value is TopologyCoordinate {
  if (!value || typeof value !== "object") return false;
  const coordinate = value as Partial<TopologyCoordinate>;
  if (!DIRECTIONS.includes(coordinate.direction as Direction)) return false;
  if (
    !Array.isArray(coordinate.path) ||
    coordinate.path.length < 1 ||
    coordinate.path.length > SCALES.length
  ) return false;
  for (let i = 0; i < coordinate.path.length; i++) {
    const segment = coordinate.path[i];
    if (!segment || typeof segment !== "object") return false;
    if (
      segment.scale !== SCALES[i] ||
      typeof segment.ref !== "string" ||
      !SAFE_REF.test(segment.ref)
    ) return false;
  }
  return true;
}

export function coordinateKey(coordinate: TopologyCoordinate): string {
  if (!isTopologyCoordinate(coordinate)) throw new RangeError("invalid topology coordinate");
  // Dot, colon and hyphen are permitted in refs; slash and @ are not.
  return coordinate.path.map((segment) => segment.scale + ":" + segment.ref).join("/")
    + "@" + coordinate.direction;
}

export type Polarity = "yin" | "yang";
export type CellExpression = Readonly<{
  generation: number;
  anchor: Polarity;
  yin: number;
  yang: number;
  grantsAuthority: false;
}>;

// Two complementary phases of one synthetic recurrence. At generation zero
// either pure pole is valid. Subsequent pairs are consecutive Fibonacci
// weights, mirrored exactly by anchor. No pole is an authority rank.
export function cellExpression(anchor: Polarity, generation: number): CellExpression {
  if (
    (anchor !== "yin" && anchor !== "yang") ||
    !Number.isSafeInteger(generation) ||
    generation < 0 ||
    generation > MAX_CELL_GENERATION
  ) throw new RangeError("invalid cell expression");
  let first = 1;
  let second = 0;
  for (let i = 0; i < generation; i++) {
    [first, second] = [first + second, first];
  }
  return Object.freeze({
    generation,
    anchor,
    yin: anchor === "yin" ? first : second,
    yang: anchor === "yang" ? first : second,
    grantsAuthority: false,
  });
}

export type TopologyTurn = Readonly<{ coordinate: TopologyCoordinate; turn: number }>;
export type MoveOutcome =
  | Readonly<{ ok: true; state: TopologyTurn }>
  | Readonly<{ ok: false; reason: "invalid_state" | "invalid_direction" | "same_direction" | "turn_limit" }>;

// This is a synthetic topology traversal, not the Hero game reducer.
// A successful direction change advances one turn, never changes a node identity.
export function moveTopology(state: TopologyTurn, direction: Direction): MoveOutcome {
  if (!isTopologyCoordinate(state.coordinate) || !Number.isSafeInteger(state.turn) || state.turn < 0) {
    return { ok: false, reason: "invalid_state" };
  }
  if (!DIRECTIONS.includes(direction)) return { ok: false, reason: "invalid_direction" };
  if (direction === state.coordinate.direction) return { ok: false, reason: "same_direction" };
  if (state.turn === Number.MAX_SAFE_INTEGER) return { ok: false, reason: "turn_limit" };
  return {
    ok: true,
    state: {
      coordinate: {
        path: state.coordinate.path.map((segment) => ({ ...segment })),
        direction,
      },
      turn: state.turn + 1,
    },
  };
}

// A structural subset of the existing AtlasGenomeProjection/v0 node contract.
// Coordinate placement is explicit; no canonical identity is generated or copied.
type GenomeNodeReference = Readonly<{ id: string; kind: string; grantsAuthority: false }>;
export type TopologyBinding =
  | Readonly<{ standing: "resolved"; nodeRef: string; coordinate: string; grantsAuthority: false }>
  | Readonly<{ standing: "typed-absence"; nodeRef: string; coordinate: string; grantsAuthority: false }>
  | Readonly<{ standing: "unresolved"; nodeRef: string; coordinate: string; grantsAuthority: false }>;

export function bindGenomeCoordinate(
  nodes: readonly GenomeNodeReference[],
  coordinate: TopologyCoordinate,
): TopologyBinding {
  const key = coordinateKey(coordinate);
  const nodeRef = coordinate.path[coordinate.path.length - 1]!.ref;
  const matches = nodes.filter((node) => node.id === nodeRef);
  if (matches.length > 1) throw new Error("duplicate genome reference");
  const node = matches[0];
  if (node && node.grantsAuthority !== false) throw new Error("authoritative node is not a genome projection");
  return {
    standing: !node ? "unresolved" : node.kind === "typed-absence" ? "typed-absence" : "resolved",
    nodeRef,
    coordinate: key,
    grantsAuthority: false,
  };
}
