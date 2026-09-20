// Cosmos — NASA/JPL Horizons public API adapter.
//
// Official public-data read only. No credential, no mutation verb.
// The response remains NASA/JPL source data; Atlas only projects selected
// vector samples into its own non-authoritative observation shape.

export const HORIZONS_API_URL =
  "https://ssd.jpl.nasa.gov/api/horizons.api" as const;

export interface HorizonsVectorRequest {
  /** Horizons COMMAND/SPK target id, e.g. "499" for Mars. */
  command: string;
  startTime: string;
  stopTime: string;
  stepSize: string;
  /** Horizons center, default Solar System barycenter. */
  center?: string;
}

export interface HorizonsApiPayload {
  signature?: {
    source?: string;
    version?: string;
  };
  result?: string;
  error?: string;
}

export interface HorizonsVectorSample {
  epoch: string;
  x: number;
  y: number;
  z: number;
}

export interface HorizonsVectorProjection {
  provider: "NASA/JPL Horizons";
  command: string;
  sourceVersion: string | null;
  observedAt: string;
  samples: HorizonsVectorSample[];
  derivative: true;
  grantsAuthority: false;
}

function quoted(value: string): string {
  return `'${value}'`;
}

export function buildHorizonsVectorUrl(
  input: HorizonsVectorRequest,
): string {
  if (!input.command.trim()) throw new Error("Horizons command is required");
  if (Number.isNaN(Date.parse(input.startTime))) {
    throw new Error("Horizons startTime must be parseable");
  }
  if (Number.isNaN(Date.parse(input.stopTime))) {
    throw new Error("Horizons stopTime must be parseable");
  }
  if (!input.stepSize.trim()) throw new Error("Horizons stepSize is required");

  const params = new URLSearchParams({
    format: "json",
    COMMAND: quoted(input.command.trim()),
    OBJ_DATA: "NO",
    MAKE_EPHEM: "YES",
    EPHEM_TYPE: "VECTORS",
    CENTER: quoted(input.center?.trim() || "500@0"),
    START_TIME: quoted(input.startTime),
    STOP_TIME: quoted(input.stopTime),
    STEP_SIZE: quoted(input.stepSize.trim()),
    VEC_TABLE: "2",
    CSV_FORMAT: "YES",
  });

  return `${HORIZONS_API_URL}?${params.toString()}`;
}

function finite(value: string): number | null {
  const n = Number(value.trim());
  return Number.isFinite(n) ? n : null;
}

/**
 * Parse the $$SOE/$$EOE vector block returned by Horizons.
 * VEC_TABLE=2 + CSV_FORMAT=YES yields epoch plus vector components.
 */
export function parseHorizonsVectorResult(result: string): HorizonsVectorSample[] {
  const start = result.indexOf("$$SOE");
  const end = result.indexOf("$$EOE");
  if (start < 0 || end < 0 || end <= start) return [];

  const body = result.slice(start + 5, end);
  const out: HorizonsVectorSample[] = [];

  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const cols = line.split(",").map((v) => v.trim());
    if (cols.length < 6) continue;

    const epoch = cols[1] || cols[0];
    const x = finite(cols[2]);
    const y = finite(cols[3]);
    const z = finite(cols[4]);
    if (!epoch || x === null || y === null || z === null) continue;

    out.push({ epoch, x, y, z });
  }

  return out;
}

/**
 * Live read of the official JPL Horizons endpoint.
 *
 * Callers supply fetch so tests can stay offline and runtime policy can decide
 * whether server fetch is permitted. No retries are hidden here.
 */
export async function fetchHorizonsVectors(
  input: HorizonsVectorRequest,
  fetchImpl: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<HorizonsVectorProjection> {
  const response = await fetchImpl(buildHorizonsVectorUrl(input), {
    method: "GET",
    headers: { accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Horizons request failed: HTTP ${response.status}`);
  }

  const payload = (await response.json()) as HorizonsApiPayload;
  if (payload.error) throw new Error(`Horizons error: ${payload.error}`);
  if (!payload.result) throw new Error("Horizons response contained no result");

  return {
    provider: "NASA/JPL Horizons",
    command: input.command,
    sourceVersion: payload.signature?.version ?? null,
    observedAt: now.toISOString(),
    samples: parseHorizonsVectorResult(payload.result),
    derivative: true,
    grantsAuthority: false,
  };
}
