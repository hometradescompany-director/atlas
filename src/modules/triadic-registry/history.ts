import {
  allocateChildFromValidatedParent,
  canonicalPath,
  initialNodes,
  type RegistryNode,
} from "./registry";

export const INITIALIZED = "triadic_registry.initialized" as const;
export const CHILD_ALLOCATED = "triadic_registry.child_allocated" as const;
export type HistoryEvent = Readonly<{
  id: string;
  name: typeof INITIALIZED | typeof CHILD_ALLOCATED;
  actorUserId: string;
  occurredAt: string;
  payload: Readonly<{
    version: 1;
    sequence: number;
    requestId: string;
    evidenceRefs: readonly string[];
    nodes?: readonly RegistryNode[];
    node?: RegistryNode;
  }>;
}>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_EVIDENCE_REFS = 32;
const MAX_HISTORY_EVENTS = 1024;
export function validateRequest(
  requestId: string,
  actorUserId: string,
  evidenceRefs: readonly string[],
): void {
  if (
    typeof requestId !== "string" ||
    typeof actorUserId !== "string" ||
    !UUID.test(requestId) ||
    !UUID.test(actorUserId)
  )
    throw new Error("Invalid request or actor UUID");
  if (
    !Array.isArray(evidenceRefs) ||
    evidenceRefs.length > MAX_EVIDENCE_REFS ||
    Array.from(evidenceRefs).some(
      (ref) =>
        typeof ref !== "string" ||
        Array.from(ref).length < 1 ||
        Array.from(ref).length > 512 ||
        Array.from(ref).some(
          (character) => character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127,
        ),
    ) ||
    new Set(evidenceRefs).size !== evidenceRefs.length
  )
    throw new Error("Invalid opaque evidence references");
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Invalid history record");
  return value as Record<string, unknown>;
}
function keys(value: Record<string, unknown>, expected: string[]): void {
  if (Object.keys(value).sort().join(",") !== expected.sort().join(","))
    throw new Error("Invalid history fields");
}
function validTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const parts =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-](\d{2}):(\d{2}))$/.exec(
      value,
    );
  if (!parts || !Number.isFinite(Date.parse(value))) return false;
  const [, year, month, day, hour, minute, second, offsetHour, offsetMinute] = parts;
  return (
    Number(month) >= 1 &&
    Number(month) <= 12 &&
    Number(day) >= 1 &&
    Number(day) <= new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate() &&
    Number(hour) <= 23 &&
    Number(minute) <= 59 &&
    Number(second) <= 59 &&
    (offsetHour === undefined || (Number(offsetHour) <= 23 && Number(offsetMinute) <= 59))
  );
}
function exactNode(value: unknown, expected: RegistryNode): RegistryNode {
  const node = record(value);
  keys(node, ["id", "parentId", "path", "root", "schemaVersion"]);
  const candidate = node as RegistryNode;
  if (
    candidate.id !== expected.id ||
    candidate.parentId !== expected.parentId ||
    candidate.root !== expected.root ||
    candidate.schemaVersion !== 1 ||
    canonicalPath(candidate.path) !== canonicalPath(expected.path) ||
    candidate.path.length !== expected.path.length ||
    Array.from(candidate.path).some((segment, index) => segment !== expected.path[index])
  ) {
    throw new Error("History node mismatch");
  }
  return expected;
}
/** Complete, ordered receipts are required. Corruption is rejected, never skipped. */
export function replayHistory(input: unknown): Readonly<{
  nodes: readonly RegistryNode[];
  events: readonly HistoryEvent[];
}> {
  if (!Array.isArray(input)) throw new Error("Invalid history");
  if (input.length > MAX_HISTORY_EVENTS) throw new Error("History exceeds replay limit");
  const nodes: RegistryNode[] = [];
  const nodesById = new Map<string, RegistryNode>();
  const paths = new Set<string>();
  const events: HistoryEvent[] = [];
  const ids = new Set<string>();
  const requests = new Set<string>();
  for (const raw of input) {
    const event = record(raw);
    keys(event, ["id", "name", "actorUserId", "occurredAt", "payload"]);
    const payload = record(event.payload);
    const initializing = event.name === INITIALIZED;
    if (!initializing && event.name !== CHILD_ALLOCATED) throw new Error("Unknown history event");
    keys(payload, [
      "version",
      "sequence",
      "requestId",
      "evidenceRefs",
      initializing ? "nodes" : "node",
    ]);
    if (
      payload.version !== 1 ||
      payload.sequence !== events.length + 1 ||
      typeof event.id !== "string" ||
      !UUID.test(event.id) ||
      ids.has(event.id) ||
      typeof event.actorUserId !== "string" ||
      typeof payload.requestId !== "string" ||
      requests.has(payload.requestId) ||
      !validTimestamp(event.occurredAt)
    )
      throw new Error("Invalid history identity, sequence or timestamp");
    validateRequest(
      payload.requestId,
      event.actorUserId,
      payload.evidenceRefs as readonly string[],
    );
    if (initializing) {
      if (events.length !== 0 || !Array.isArray(payload.nodes) || payload.nodes.length !== 4) {
        throw new Error("Invalid initialization");
      }
      for (const [index, node] of initialNodes().entries()) {
        const validated = exactNode((payload.nodes as unknown[])[index], node);
        nodes.push(validated);
        nodesById.set(validated.id, validated);
        paths.add(canonicalPath(validated.path));
      }
    } else {
      if (!nodes.length) throw new Error("History is uninitialized");
      const rawNode = record(payload.node);
      if (!Array.isArray(rawNode.path)) throw new Error("Invalid history path");
      const parent =
        typeof rawNode.parentId === "string" ? nodesById.get(rawNode.parentId) : undefined;
      if (!parent) throw new Error("Unknown node");
      const expected = allocateChildFromValidatedParent(parent, rawNode.path.at(-1) as number);
      const key = canonicalPath(expected.path);
      if (paths.has(key)) throw new Error("Duplicate lineage path");
      const validated = exactNode(rawNode, expected);
      nodes.push(validated);
      nodesById.set(validated.id, validated);
      paths.add(key);
    }
    ids.add(event.id);
    requests.add(payload.requestId);
    events.push(
      Object.freeze({
        id: event.id,
        name: event.name,
        actorUserId: event.actorUserId,
        occurredAt: event.occurredAt,
        payload: Object.freeze({
          version: 1,
          sequence: events.length + 1,
          requestId: payload.requestId,
          evidenceRefs: Object.freeze([...(payload.evidenceRefs as string[])]),
          ...(initializing
            ? { nodes: Object.freeze([...nodes]) }
            : { node: nodes[nodes.length - 1] }),
        }),
      } as HistoryEvent),
    );
  }
  return Object.freeze({ nodes: Object.freeze([...nodes]), events: Object.freeze(events) });
}
