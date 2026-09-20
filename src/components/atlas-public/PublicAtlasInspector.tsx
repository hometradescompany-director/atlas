import {
  Boxes,
  CircleDot,
  Layers3,
  Network,
  RotateCcw,
  Route as RouteIcon,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  STANDING_LABEL,
  type AtlasObjectKind,
  type AtlasStanding,
} from "@/atlas/home/model";
import type { PublicAtlasNode } from "@/atlas/home/public-projection";
import type { PublicAtlasPath } from "@/atlas/home/public-path";

export const PUBLIC_STANDING_CLASS: Record<AtlasStanding, string> = {
  "live-registered": "border-success/40 bg-success/10 text-success",
  "projected-or-derived": "border-info/40 bg-info/10 text-info",
  "known-not-registered": "border-warning/40 bg-warning/10 text-warning",
  unknown: "border-border bg-muted/40 text-muted-foreground",
};

export const PUBLIC_KIND_LABEL: Record<AtlasObjectKind, string> = {
  atlas: "Atlas",
  hub: "Hub",
  domain: "Domain",
  building: "Building",
};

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

export function PublicAtlasInspector({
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
              {PUBLIC_KIND_LABEL[node.kind]} · {node.id}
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
            PUBLIC_STANDING_CLASS[node.standing],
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
