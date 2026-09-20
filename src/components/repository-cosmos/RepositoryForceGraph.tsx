"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  RepositoryEventProjection,
  RepositoryEventProjectionNode,
} from "@/modules/software/repository-events";

interface RenderNode {
  id: string;
  label: string;
  kind: RepositoryEventProjectionNode["kind"];
  eventName?: string;
  action?: string | null;
  occurredAt?: string;
  source: RepositoryEventProjectionNode;
}

interface RenderLink {
  source: string;
  target: string;
  relation: string;
  standing: "observed" | "derived";
}

export interface RepositoryForceGraphProps {
  projection: RepositoryEventProjection;
  className?: string;
  onNodeSelect?: (node: RepositoryEventProjectionNode) => void;
}

/**
 * Thin renderer bridge over the repository-event projection.
 *
 * Important boundary:
 * - Atlas owns the projection data.
 * - 3d-force-graph owns layout/render interaction only.
 * - the renderer receives copies because its force engine mutates coordinates.
 * - no renderer state is written back into Atlas truth.
 */
export function RepositoryForceGraph({
  projection,
  className,
  onNodeSelect,
}: RepositoryForceGraphProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onNodeSelectRef = useRef(onNodeSelect);
  const [rendererError, setRendererError] = useState<string | null>(null);

  onNodeSelectRef.current = onNodeSelect;

  const graphData = useMemo(
    () => ({
      nodes: projection.nodes.map(
        (node): RenderNode => ({
          id: node.id,
          label: node.label,
          kind: node.kind,
          eventName: node.eventName,
          action: node.action,
          occurredAt: node.occurredAt,
          source: node,
        }),
      ),
      links: projection.edges.map(
        (edge): RenderLink => ({
          source: edge.from,
          target: edge.to,
          relation: edge.relation,
          standing: edge.standing,
        }),
      ),
    }),
    [projection],
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let graph:
      | (ReturnType<(typeof import("3d-force-graph"))["default"]> & {
          pauseAnimation?: () => void;
        })
      | null = null;
    let observer: ResizeObserver | null = null;

    async function mount() {
      try {
        const { default: ForceGraph3D } = await import("3d-force-graph");
        if (cancelled || !host) return;

        host.replaceChildren();

        graph = ForceGraph3D()(host)
          .graphData(graphData)
          .nodeId("id")
          .nodeLabel("label")
          .nodeAutoColorBy("kind")
          .linkLabel("relation")
          .linkAutoColorBy("relation")
          .linkOpacity(0.24)
          .linkDirectionalArrowLength(2.4)
          .linkDirectionalParticles((link: RenderLink) =>
            link.relation === "observed_in" ? 2 : 0,
          )
          .linkDirectionalParticleSpeed(0.004)
          .showNavInfo(false)
          .backgroundColor("rgba(0,0,0,0)")
          .warmupTicks(60)
          .cooldownTicks(160)
          .onNodeClick((node: RenderNode) => {
            onNodeSelectRef.current?.(node.source);
          });

        const resize = () => {
          if (!graph || !host) return;
          const { width, height } = host.getBoundingClientRect();
          if (width > 0) graph.width(width);
          if (height > 0) graph.height(height);
        };

        resize();
        observer = new ResizeObserver(resize);
        observer.observe(host);
        setRendererError(null);
      } catch (error) {
        if (cancelled) return;
        setRendererError(
          error instanceof Error ? error.message : "3D renderer unavailable",
        );
      }
    }

    void mount();

    return () => {
      cancelled = true;
      observer?.disconnect();
      graph?.pauseAnimation?.();
      host.replaceChildren();
    };
  }, [graphData]);

  return (
    <section
      className={className}
      aria-label="Interactive repository event topology"
    >
      {rendererError ? (
        <div role="status" className="border border-border p-4 text-sm">
          <p className="font-medium">3D renderer unavailable.</p>
          <p className="mt-1 text-muted-foreground">
            The Atlas projection remains available below; renderer failure does
            not remove or rewrite repository-event evidence.
          </p>
        </div>
      ) : null}

      <div
        ref={hostRef}
        className="min-h-[28rem] w-full overflow-hidden"
        aria-hidden="true"
      />

      <div className="sr-only">
        <h2>Repository event topology</h2>
        <ul>
          {projection.nodes.map((node) => (
            <li key={node.id}>
              {node.kind}: {node.label}
              {node.eventName ? ` — ${node.eventName}` : ""}
              {node.occurredAt ? ` at ${node.occurredAt}` : ""}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
