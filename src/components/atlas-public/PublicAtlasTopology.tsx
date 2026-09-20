import { useEffect, useMemo, useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Boxes,
  CircleDot,
  Focus,
  Layers3,
  Network,
  RadioTower,
  RotateCcw,
  Route as RouteIcon,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { sinceLabel, useLiveAtlasHome } from "@/atlas/home/live";
import {
  projectPublicAtlas,
  publicAtlasNode,
  type PublicAtlasNode,
  type PublicAtlasProjection,
} from "@/atlas/home/public-projection";
import {
  diffPublicAtlasProjection,
  projectionDeltaEdgeIds,
  projectionDeltaNodeIds,
  type PublicAtlasProjectionDelta,
} from "@/atlas/home/public-transitions";
import { STANDING_LABEL, type AtlasObjectKind, type AtlasStanding } from "@/atlas/home/model";
import {
  publicAtlasContainmentPath,
  type PublicAtlasPath,
} from "@/atlas/home/public-path";

const VIEW = 1000;
const CENTER = VIEW / 2;
const BASE_SCALE = 34;
const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.2;
const DELTA_PULSE_MS = 8_000;

const STANDING_CLASS: Record<AtlasStanding, string> = {
  "live-registered": "border-success/40 bg-success/10 text-success",
  "projected-or-derived": "border-info/40 bg-info/10 text-info",
  "known-not-registered": "border-warning/40 bg-warning/10 text-warning",
  unknown: "border-border bg-muted/40 text-muted-foreground",
};

const KIND_LABEL: Record<AtlasObjectKind, string> = {
  atlas: "Atlas",
  hub: "Hub",
  domain: "Domain",
  building: "Building",
};

function rotatePoint(
  point: readonly [number, number, number],
  yaw: number,
  zoom: number,
) {
  const [x, y, z] = point;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const rx = x * c - z * s;
  const rz = x * s + z * c;
  const perspective = 1 + rz * 0.018;
  return {
    x: CENTER + rx * BASE_SCALE * zoom,
    y: CENTER + (rz * 0.29 - y * 0.86) * BASE_SCALE * zoom,
    depth: rz,
    perspective,
  };
}

function nodeRadius(node: PublicAtlasNode) {
  if (node.kind === "atlas") return 28;
  if (node.kind === "hub") return 16;
  if (node.kind === "domain") return 13;
  return 11;
}

function nodeOpacity(node: PublicAtlasNode) {
  switch (node.luminosity) {
    case "bright":
      return 1;
    case "lit":
      return 0.8;
    case "dim":
      return 0.55;
    case "dark":
      return 0.34;
  }
}

function standingStroke(node: PublicAtlasNode) {
  if (node.tone === "attention") return "hsl(var(--warning))";
  if (node.tone === "unresolved") return "hsl(var(--muted-foreground))";
  if (node.standing === "live-registered") return "hsl(var(--primary))";
  if (node.standing === "known-not-registered") return "hsl(var(--warning))";
  return "hsl(var(--border))";
}

function kindIcon(kind: AtlasObjectKind) {
  if (kind === "atlas") return CircleDot;
  if (kind === "hub") return Network;
  if (kind === "domain") return Layers3;
  return Boxes;
}

function reachableLabel(node: PublicAtlasNode) {
  if (node.to) return "Open surface";
  if (node.absence) return `No surface · ${node.absence}`;
  return "No surface declared";
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

function Liveness({
  observedAt,
  changedAt,
  revision,
  deltaCount,
}: {
  observedAt: number;
  changedAt: number | null;
  revision: number;
  deltaCount: number;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <RadioTower className="h-3 w-3 text-primary" aria-hidden />
        re-observed {sinceLabel(observedAt, now)}
      </span>
      <span>revision {revision}</span>
      <span className="normal-case tracking-normal">
        {changedAt === null
          ? "no projection change since mount"
          : `last projection change ${sinceLabel(changedAt, now)} · ${deltaCount} delta${deltaCount === 1 ? "" : "s"}`}
      </span>
      <span className="normal-case tracking-normal">
        runtime observations are event-driven; declarations are re-observed
      </span>
    </div>
  );
}

function Inspector({
  node,
  path,
  onReset,
}: {
  node: PublicAtlasNode | null;
  path: PublicAtlasPath | null;
  onReset: () => void;
}) {
  if (!node) {
    return (
      <aside className="rounded-2xl border border-border/70 bg-background/85 p-4 backdrop-blur">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/5 text-primary">
            <Search className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-semibold">Inspect the living topology</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Select a body in the map. Every visible identity and containment edge is derived from
              the same Atlas Home projection used inside Atlas.
            </p>
          </div>
        </div>
      </aside>
    );
  }

  const Icon = kindIcon(node.kind);
  const topSignals = node.signals.slice(0, 3);

  return (
    <aside
      className="rounded-2xl border border-border/70 bg-background/90 p-4 backdrop-blur"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/5 text-primary">
            <Icon className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {KIND_LABEL[node.kind]} · {node.id}
            </p>
            <h2 className="mt-1 text-lg font-semibold leading-tight">{node.label}</h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-border/70 p-2 text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          aria-label="Clear topology selection"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span
          className={cn(
            "rounded border px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.12em]",
            STANDING_CLASS[node.standing],
          )}
        >
          {STANDING_LABEL[node.standing]}
        </span>
        <span className="rounded border border-border/70 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {reachableLabel(node)}
        </span>
      </div>

      <p className="mt-3 text-xs leading-5 text-foreground/90">{node.blurb}</p>
      <p className="mt-2 break-words text-[10px] leading-4 text-muted-foreground">
        source: {node.source}
      </p>

      {path && (
        <div className="mt-3 border-t border-border/60 pt-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Declared containment path
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
            {path.nodes.map((item, index) => (
              <span key={item.id} className="inline-flex items-center gap-1">
                {index > 0 && <span className="text-muted-foreground/50">→</span>}
                <span className="rounded border border-border/60 px-1.5 py-0.5 text-foreground/80">
                  {item.label}
                </span>
              </span>
            ))}
          </div>
          {!path.complete && (
            <p className="mt-1.5 text-[9px] leading-4 text-warning">
              Path incomplete at {path.breakAt ?? node.id}. Atlas will not invent the missing parent.
            </p>
          )}
        </div>
      )}

      {topSignals.length > 0 && (
        <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Current signals
          </p>
          {topSignals.map((signal) => (
            <div key={signal.id} className="rounded-lg border border-border/60 bg-card/30 p-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-semibold leading-4">{signal.label}</p>
                <span className="shrink-0 text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                  {signal.tone}
                </span>
              </div>
              <p className="mt-1 text-[10px] leading-4 text-muted-foreground">{signal.detail}</p>
              <p className="mt-1 text-[9px] leading-4 text-muted-foreground/70">
                basis: {signal.basis}
              </p>
            </div>
          ))}
        </div>
      )}

      {node.to ? (
        <Button asChild className="mt-4 w-full justify-between">
          <a href={node.to}>
            Open {node.label}
            <RouteIcon aria-hidden />
          </a>
        </Button>
      ) : (
        <p className="mt-4 rounded-lg border border-border/60 bg-muted/20 p-2.5 text-[10px] leading-4 text-muted-foreground">
          Atlas has no declared route for this body, so this public view does not invent one.
        </p>
      )}
    </aside>
  );
}

export interface PublicAtlasTopologyProps {
  primary: { to: "/login" | "/atlas" | "/portal"; label: string };
  loading: boolean;
}

export function PublicAtlasTopology({ primary, loading }: PublicAtlasTopologyProps) {
  const { model, observedAt, changedAt, revision } = useLiveAtlasHome();
  const projection = useMemo(() => projectPublicAtlas(model), [model]);
  const previousProjection = useRef<PublicAtlasProjection | null>(null);
  const [deltas, setDeltas] = useState<PublicAtlasProjectionDelta[]>([]);
  const [deltaPulseActive, setDeltaPulseActive] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [yaw, setYaw] = useState(-0.18);
  const [zoom, setZoom] = useState(1);
  const [trace, setTrace] = useState(true);
  const [kind, setKind] = useState<AtlasObjectKind | "all">("all");
  const reducedMotion = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ x: number; yaw: number; moved: boolean } | null>(null);
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    const before = previousProjection.current;
    if (before) {
      const next = diffPublicAtlasProjection(before, projection);
      setDeltas(next);
      setDeltaPulseActive(next.length > 0);
    }
    previousProjection.current = projection;
  }, [projection]);

  useEffect(() => {
    if (!deltaPulseActive) return;
    const id = window.setTimeout(() => setDeltaPulseActive(false), DELTA_PULSE_MS);
    return () => window.clearTimeout(id);
  }, [deltaPulseActive, deltas]);

  const selected = publicAtlasNode(projection, selectedId);
  const standingCounts = useMemo(() => {
    const counts = new Map<AtlasStanding, number>();
    for (const node of projection.nodes) {
      counts.set(node.standing, (counts.get(node.standing) ?? 0) + 1);
    }
    return counts;
  }, [projection]);
  const selectedContainmentPath = useMemo(
    () => (selectedId ? publicAtlasContainmentPath(projection, selectedId) : null),
    [projection, selectedId],
  );
  const deltaNodeIds = useMemo(() => projectionDeltaNodeIds(deltas), [deltas]);
  const deltaEdgeIds = useMemo(() => projectionDeltaEdgeIds(deltas), [deltas]);
  const visibleIds = useMemo(
    () =>
      new Set(
        projection.nodes
          .filter((node) => node.kind === "atlas" || kind === "all" || node.kind === kind)
          .map((node) => node.id),
      ),
    [projection, kind],
  );

  useEffect(() => {
    if (selectedId && !visibleIds.has(selectedId)) setSelectedId(null);
    if (focusId && !visibleIds.has(focusId)) setFocusId(null);
  }, [selectedId, focusId, visibleIds]);

  const points = useMemo(() => {
    const out = new Map<string, ReturnType<typeof rotatePoint>>();
    for (const node of projection.nodes) out.set(node.id, rotatePoint(node.position, yaw, zoom));
    return out;
  }, [projection, yaw, zoom]);

  const visibleNodes = useMemo(
    () =>
      projection.nodes
        .filter((node) => visibleIds.has(node.id))
        .sort((a, b) => (points.get(a.id)?.depth ?? 0) - (points.get(b.id)?.depth ?? 0)),
    [projection, visibleIds, points],
  );

  const pinchDistance = () => {
    const active = [...pointers.current.values()];
    if (active.length < 2) return 0;
    return Math.hypot(active[0].x - active[1].x, active[0].y - active[1].y);
  };

  const startDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);

    if (pointers.current.size === 1) {
      suppressClick.current = false;
      pinch.current = null;
      drag.current = { x: event.clientX, yaw, moved: false };
      return;
    }

    if (pointers.current.size === 2) {
      suppressClick.current = true;
      drag.current = null;
      pinch.current = {
        distance: pinchDistance(),
        zoom,
      };
    }
  };

  const moveDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.current.size >= 2 && pinch.current) {
      const distance = pinchDistance();
      if (distance > 0 && pinch.current.distance > 0) {
        const ratio = distance / pinch.current.distance;
        setZoom(
          Math.min(
            MAX_ZOOM,
            Math.max(MIN_ZOOM, pinch.current.zoom * ratio),
          ),
        );
      }
      suppressClick.current = true;
      return;
    }

    if (!drag.current) return;
    if (event.pointerType === "mouse" && event.buttons === 0) return;

    const dx = event.clientX - drag.current.x;
    if (Math.abs(dx) > 3) {
      drag.current.moved = true;
      suppressClick.current = true;
    }
    setYaw(drag.current.yaw + dx * 0.006);
  };

  const endDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    const moved = drag.current?.moved ?? false;
    pointers.current.delete(event.pointerId);

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer may already be released by the browser.
    }

    if (pointers.current.size === 0) {
      drag.current = null;
      pinch.current = null;
      if (moved || suppressClick.current) {
        suppressClick.current = true;
        window.setTimeout(() => {
          suppressClick.current = false;
        }, 0);
      }
      return;
    }

    if (pointers.current.size === 1) {
      pinch.current = null;
      const [remaining] = [...pointers.current.values()];
      drag.current = {
        x: remaining.x,
        yaw,
        moved: true,
      };
      suppressClick.current = true;
    }
  };

  useEffect(() => {
    const element = svgRef.current;
    if (!element) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setZoom((value) =>
        Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value * Math.exp(-event.deltaY * 0.001))),
      );
    };

    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  const stepFocus = (direction: 1 | -1) => {
    if (visibleNodes.length === 0) return;
    const current = focusId ?? selectedId;
    const index = current
      ? visibleNodes.findIndex((node) => node.id === current)
      : -1;
    const nextIndex =
      index === -1
        ? direction > 0
          ? 0
          : visibleNodes.length - 1
        : (index + direction + visibleNodes.length) % visibleNodes.length;
    const next = visibleNodes[nextIndex];
    setFocusId(next.id);
    setSelectedId(next.id);
  };

  const onMapKeyDown = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      stepFocus(1);
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      stepFocus(-1);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setSelectedId(null);
      setFocusId(null);
    }
  };

  const reset = () => {
    setSelectedId(null);
    setFocusId(null);
    setYaw(-0.18);
    setZoom(1);
    setKind("all");
  };

  const selectedPath = useMemo(
    () => new Set(selectedContainmentPath?.ids ?? []),
    [selectedContainmentPath],
  );

  const kinds: Array<{ id: AtlasObjectKind | "all"; label: string }> = [
    { id: "all", label: "All" },
    { id: "hub", label: "Hubs" },
    { id: "domain", label: "Domains" },
    { id: "building", label: "Buildings" },
  ];

  return (
    <section
      className="relative overflow-hidden border-b border-border/60 bg-background"
      aria-labelledby="public-atlas-title"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-35 [background-image:radial-gradient(circle_at_center,hsl(var(--primary)/0.08),transparent_58%),linear-gradient(to_right,hsl(var(--border)/0.18)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.18)_1px,transparent_1px)] [background-size:auto,48px_48px,48px_48px]"
      />

      <div className="relative mx-auto grid min-h-[46rem] max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-8 lg:py-8">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
                Atlas live topology
              </p>
              <h1
                id="public-atlas-title"
                className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl"
              >
                The homepage is now a projection of Atlas, not a picture of it.
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                Drag to rotate, pinch or use a wheel/trackpad to zoom, then select any body to
                inspect its identity, standing, source and current signals.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button asChild size="sm" className="group">
                  <Link to={primary.to}>
                    {loading ? "Loading…" : primary.label}
                    <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <a href="#architecture">Architecture</a>
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={trace ? "secondary" : "outline"}
                onClick={() => setTrace((value) => !value)}
                aria-pressed={trace}
              >
                <RouteIcon aria-hidden />
                Trace
              </Button>
              <Button type="button" size="icon" variant="outline" onClick={reset} aria-label="Reset topology view">
                <RotateCcw aria-hidden />
              </Button>
            </div>
          </div>

          <Liveness
            observedAt={observedAt}
            changedAt={changedAt}
            revision={revision}
            deltaCount={deltas.length}
          />

          <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Topology filters">
            {kinds.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setKind(item.id)}
                aria-pressed={kind === item.id}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition",
                  kind === item.id
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border/70 text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div
            className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[9px] text-muted-foreground"
            aria-label="Topology visual grammar"
          >
            {(Object.keys(STANDING_LABEL) as AtlasStanding[]).map((standing) => {
              const count = standingCounts.get(standing) ?? 0;
              if (count === 0) return null;
              return (
                <span key={standing} className="inline-flex items-center gap-1">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full border",
                      STANDING_CLASS[standing],
                    )}
                    aria-hidden
                  />
                  {STANDING_LABEL[standing]} {count}
                </span>
              );
            })}
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
              signal
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-px w-4 border-t border-dashed border-warning" aria-hidden />
              strained relation
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full border border-dashed border-primary" aria-hidden />
              recent projection delta
            </span>
          </div>

          <div className="relative mt-4 overflow-hidden rounded-3xl border border-border/70 bg-card/20">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${VIEW} ${VIEW}`}
              role="listbox"
              tabIndex={0}
              aria-activedescendant={focusId ? `atlas-public-node-${focusId.replace(/[^A-Za-z0-9_-]/g, "-")}` : undefined}
              aria-label="Interactive Atlas topology. Drag horizontally to rotate, pinch or scroll to zoom, arrow keys traverse visible bodies, and Escape clears selection."
              className="aspect-[1.2/1] w-full touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={onMapKeyDown}
            >
              <defs>
                <radialGradient id="atlas-public-core">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.42" />
                  <stop offset="55%" stopColor="hsl(var(--primary))" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
                </radialGradient>
                <filter id="atlas-public-glow" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect width={VIEW} height={VIEW} fill="transparent" />

              {projection.edges.map((edge) => {
                if (!visibleIds.has(edge.fromId) || !visibleIds.has(edge.toId)) return null;
                const from = points.get(edge.fromId);
                const to = points.get(edge.toId);
                if (!from || !to) return null;
                const active =
                  !selectedId ||
                  !trace ||
                  selectedId === projection.root.id ||
                  (selectedPath.has(edge.fromId) && selectedPath.has(edge.toId));
                const changedInProjection = deltaPulseActive && deltaEdgeIds.has(edge.id);
                return (
                  <line
                    key={edge.id}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={
                      edge.strained
                        ? "hsl(var(--warning))"
                        : active
                          ? "hsl(var(--primary))"
                          : "hsl(var(--border))"
                    }
                    strokeWidth={
                      changedInProjection
                        ? 3
                        : active
                          ? edge.strained
                            ? 2.2
                            : 1.5
                          : 0.8
                    }
                    strokeOpacity={
                      changedInProjection
                        ? 0.9
                        : active
                          ? edge.strained
                            ? 0.62
                            : 0.32
                          : 0.08
                    }
                    strokeDasharray={edge.strained || changedInProjection ? "5 7" : undefined}
                  >
                    {changedInProjection && !reducedMotion && (
                      <animate
                        attributeName="stroke-opacity"
                        values="0.9;0.28;0.9"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                    )}
                  </line>
                );
              })}

              {visibleNodes.map((node) => {
                const point = points.get(node.id)!;
                const selectedNode = node.id === selectedId;
                const changedInProjection = deltaPulseActive && deltaNodeIds.has(node.id);
                const traced = !selectedId || !trace || selectedPath.has(node.id);
                const r = nodeRadius(node) * Math.max(0.72, point.perspective);
                return (
                  <g
                    key={node.id}
                    id={`atlas-public-node-${node.id.replace(/[^A-Za-z0-9_-]/g, "-")}`}
                    transform={`translate(${point.x} ${point.y})`}
                    opacity={nodeOpacity(node) * (traced ? 1 : 0.24)}
                    role="option"
                    aria-selected={selectedNode}
                    aria-label={`${node.label}, ${STANDING_LABEL[node.standing]}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (suppressClick.current) return;
                      setSelectedId(node.id);
                      setFocusId(node.id);
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {node.kind === "atlas" && (
                      <circle
                        r={r * 4}
                        fill="url(#atlas-public-core)"
                        filter="url(#atlas-public-glow)"
                        pointerEvents="none"
                      />
                    )}
                    <circle
                      r={selectedNode ? r * 1.55 : r * 1.15}
                      fill="none"
                      stroke={standingStroke(node)}
                      strokeWidth={selectedNode ? 2.6 : 1.1}
                      strokeOpacity={selectedNode ? 0.95 : 0.38}
                    />
                    <circle
                      r={r}
                      fill={
                        node.kind === "atlas"
                          ? "hsl(var(--primary))"
                          : node.kind === "hub"
                            ? "hsl(var(--foreground))"
                            : "hsl(var(--card))"
                      }
                      stroke={standingStroke(node)}
                      strokeWidth={selectedNode ? 3 : 1.5}
                    />
                    {changedInProjection && (
                      <circle
                        r={r * 1.95}
                        fill="none"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2.2}
                        strokeOpacity={0.82}
                        strokeDasharray="5 7"
                      >
                        {!reducedMotion && (
                          <animate
                            attributeName="stroke-opacity"
                            values="0.82;0.16;0.82"
                            dur="1.8s"
                            repeatCount="indefinite"
                          />
                        )}
                      </circle>
                    )}
                    {node.signals.length > 0 && (
                      <circle
                        cx={r * 0.75}
                        cy={-r * 0.75}
                        r={Math.max(3.5, r * 0.23)}
                        fill={
                          node.tone === "attention"
                            ? "hsl(var(--warning))"
                            : node.tone === "unresolved"
                              ? "hsl(var(--muted-foreground))"
                              : "hsl(var(--primary))"
                        }
                        stroke="hsl(var(--background))"
                        strokeWidth={2}
                      />
                    )}
                    <text
                      y={r + 17}
                      textAnchor="middle"
                      className="fill-foreground text-[11px] font-semibold"
                      pointerEvents="none"
                    >
                      {node.label.length > 24 ? `${node.label.slice(0, 22)}…` : node.label}
                    </text>
                    <text
                      y={r + 31}
                      textAnchor="middle"
                      className="fill-muted-foreground text-[8px] uppercase"
                      letterSpacing="1.2"
                      pointerEvents="none"
                    >
                      {KIND_LABEL[node.kind]}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-xl border border-border/60 bg-background/80 px-2.5 py-1.5 text-[9px] text-muted-foreground backdrop-blur">
              <Focus className="h-3 w-3 text-primary" aria-hidden />
              {projection.nodes.length} bodies · {projection.edges.length} declared containment edges
            </div>

            <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-xl border border-border/60 bg-background/80 p-1 backdrop-blur">
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setZoom((value) => Math.max(MIN_ZOOM, value - 0.15))}
                aria-label="Zoom out"
              >
                −
              </button>
              <span className="min-w-10 text-center text-[9px] tabular-nums text-muted-foreground">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setZoom((value) => Math.min(MAX_ZOOM, value + 0.15))}
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-3 lg:pt-28">
          <Inspector
            node={selected}
            path={selectedContainmentPath}
            onReset={() => {
              setSelectedId(null);
              setFocusId(null);
            }}
          />

          <div className="rounded-2xl border border-border/70 bg-background/80 p-4 text-xs leading-5 text-muted-foreground backdrop-blur">
            <div className="flex items-start gap-2">
              <Activity className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0">
                <p>
                  This renderer owns no system state. It consumes the same deterministic Atlas Home
                  model as the signed-in spatial view. Repository-event adapters can feed the existing
                  observation channel without creating a second truth store.
                </p>
                <div className="mt-3 border-t border-border/60 pt-3">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-foreground/80">
                    Projection delta
                    {deltas.length > 0 && (
                      <span className="ml-1 font-normal normal-case tracking-normal text-muted-foreground">
                        · {deltaPulseActive ? "highlighting now" : "retained after highlight"}
                      </span>
                    )}
                  </p>
                  {deltas.length === 0 ? (
                    <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                      No projection delta has been observed since this page mounted.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-1.5">
                      {deltas.slice(0, 6).map((delta) => (
                        <li
                          key={delta.id}
                          className="rounded-lg border border-border/60 bg-card/20 px-2.5 py-2"
                        >
                          <p className="text-[10px] font-semibold text-foreground/90">
                            {delta.label}
                          </p>
                          <p className="mt-0.5 break-words text-[9px] leading-4 text-muted-foreground">
                            {delta.kind}
                            {delta.before !== null || delta.after !== null
                              ? ` · ${delta.before ?? "∅"} → ${delta.after ?? "∅"}`
                              : ""}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
