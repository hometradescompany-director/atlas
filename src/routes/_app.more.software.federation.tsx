// Software Hub — Product Federation topology.
//
// Inspectable, not administrative. Nothing here mutates state or grants
// anything; it renders the declared account-level topology so that historical,
// prototype and tooling projects cannot be flattened into live products.
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { HtcCard, SectionHeader } from "@/components/htc";
import { Chip, FieldValue, KV } from "@/components/software/primitives";
import { compassStatusFor } from "@/modules/software/compass-status";
import {
  FEDERATION_REGISTRY,
  federationFrontDoorUrl,
  federationViolations,
} from "@/modules/software/federation";
import type { EdgeState, EmbodimentRef, FederationClassification } from "@/contracts/product-federation/v0";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/more/software/federation")({
  head: () => ({
    meta: [
      { title: "Product Federation — Atlas Software Hub" },
      {
        name: "description",
        content:
          "Account-level federation topology: each software identity, its embodiment state, canonical truth owner, Atlas mount, contract, edge state, lineage and recorded uncertainty.",
      },
      { property: "og:title", content: "Product Federation — Atlas Software Hub" },
      {
        property: "og:description",
        content: "One identity, possibly two embodiments, never two truths. Connection never grants authority.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FederationPage,
});

const EDGE_TONE: Record<EdgeState, string> = {
  declared: "text-sky-400 border-sky-500/30 bg-sky-500/10",
  implemented: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  tested: "text-emerald-300 border-emerald-400/40 bg-emerald-400/10",
  degraded: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  unavailable: "text-muted-foreground border-border/60 bg-muted/40",
  unknown: "text-amber-300 border-amber-400/40 bg-amber-400/10",
};

const CLASS_TONE: Partial<Record<FederationClassification, string>> = {
  federation_host: "text-primary border-primary/40 bg-primary/10",
  deep_product_holon: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  domain_hub: "text-sky-400 border-sky-500/30 bg-sky-500/10",
  specialisation: "text-sky-300 border-sky-400/30 bg-sky-400/10",
  operator_tool: "text-foreground/80",
  prototype_lineage: "text-fuchsia-400 border-fuchsia-500/30 bg-fuchsia-500/10",
  historical_artifact: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  tooling: "text-muted-foreground",
};

function label(value: string) {
  return value.replace(/_/g, " ");
}

function EdgeBlock({ title, edge }: { title: string; edge: EmbodimentRef }) {
  const frontDoor =
    edge.entry.kind === "known" ? federationFrontDoorUrl(edge.entry.value) : null;

  const localRoute = edge.entry.kind === "known" && ["implemented", "tested"].includes(edge.state)
    ? edge.entry.value.match(/^\/(?:more|atlas)\/[a-z0-9/-]+(?=\s|$)/)?.[0] : null;

  return (
    <KV label={title}>
      <div className="space-y-1">
        <Chip className={cn(EDGE_TONE[edge.state])}>{edge.state}</Chip>
        <div className="text-[12px]">
          <FieldValue field={edge.entry} />
        </div>
        {localRoute && <a href={localRoute} className="text-[11px] text-primary underline">Open Atlas surface</a>}
        {frontDoor && (
          <a
            href={frontDoor}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-primary underline underline-offset-2"
          >
            Open declared external reference
          </a>
        )}
        <div className="text-[11.5px] text-muted-foreground">
          Contract: <FieldValue field={edge.contract} />
        </div>
        {edge.evidence.length > 0 && (
          <ul className="space-y-0.5">
            {edge.evidence.map((e) => (
              <li key={e.source} className="text-[10.5px] font-mono text-muted-foreground">
                {e.kind}: {e.source}
              </li>
            ))}
          </ul>
        )}
        {edge.note && <p className="text-[11px] italic text-muted-foreground">{edge.note}</p>}
      </div>
    </KV>
  );
}

function FederationPage() {
  const violations = federationViolations();
  const workbenches = FEDERATION_REGISTRY.filter((d) =>
    ["evidence-drift-workbench", "readiness-board", "swarm-home-hub"].includes(d.softwareId),
  );

  return (
    <div className="space-y-6 pb-6">
      <SectionHeader eyebrow="Topology" title="Product federation" />

      <nav aria-label="Workbench directory" className="grid gap-2 sm:grid-cols-3">
        {workbenches.map((d) => (
          <a
            key={d.softwareId}
            href={`#federation-${d.softwareId}`}
            className="min-w-0 rounded-lg border border-border/60 p-3 text-sm text-primary underline underline-offset-2"
          >
            {d.capabilitiesOffered.find((c) => c.scope === "browser_workbench.local")?.displayName ?? d.displayName}
          </a>
        ))}
      </nav>

      <HtcCard variant="glass" className="p-4 space-y-2">
        <p className="text-[12px] leading-snug text-muted-foreground">
          One software identity may hold standalone depth and a nested Atlas presence. Those are two
          embodiments of one identity, never two truths. A declared connection grants no authority,
          and unknown stays unknown rather than being inferred from intent.
        </p>
        <p className="text-[11px] font-mono text-muted-foreground">
          ProductFederationContract/v0 · {FEDERATION_REGISTRY.length} declared identities ·{" "}
          {violations.length === 0 ? "0 invariant violations" : `${violations.length} violations`}
        </p>
        {violations.length > 0 && (
          <ul className="space-y-0.5">
            {violations.map((v, i) => (
              <li key={i} className="flex items-start gap-1 text-[11.5px] text-amber-400">
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                <span>
                  {v.softwareId} · {v.rule} — {v.detail}
                </span>
              </li>
            ))}
          </ul>
        )}
      </HtcCard>

      {FEDERATION_REGISTRY.map((d) => (
        <HtcCard key={d.softwareId} id={`federation-${d.softwareId}`} variant="glass" className="p-4 space-y-3 scroll-mt-44 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-start gap-2">
            <div className="min-w-0 basis-full">
              <h3 className="text-[15px] font-semibold">{d.displayName}</h3>
              <p className="text-[10px] font-mono text-muted-foreground">{d.softwareId}</p>
            </div>
            <Chip className={cn(CLASS_TONE[d.classification])}>{label(d.classification)}</Chip>
            <Chip>{label(d.embodimentState)}</Chip>
            <Chip>{label(d.releaseStatus)}</Chip>
            <Chip>Compass: {label(compassStatusFor(d).toLowerCase())}</Chip>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <KV label="Lovable project">
              <div className="text-[11px] font-mono break-all">
                <FieldValue field={d.lovableProjectId} />
                {d.lovableProjectId.kind === "known" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(d.lovableProjectId.value) && (
                  <a className="block text-primary underline" href={`https://lovable.dev/projects/${d.lovableProjectId.value}`} target="_blank" rel="noopener noreferrer">Open owner project (sign-in required)</a>
                )}
              </div>
            </KV>
            <KV label="Canonical truth owner">
              <div className="space-y-1">
                <Chip
                  className={cn(
                    d.canonicalTruthOwner === "unresolved" &&
                      "text-amber-400 border-amber-500/30 bg-amber-500/10",
                  )}
                >
                  {d.canonicalTruthOwner}
                </Chip>
                <div className="text-[11.5px] text-muted-foreground">
                  <FieldValue field={d.truthOwnerNote} />
                </div>
              </div>
            </KV>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <EdgeBlock title="Standalone embodiment" edge={d.standalone} />
            <EdgeBlock title="Atlas mount / projection" edge={d.atlasMount} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <KV label="Capabilities">
              <ul className="space-y-0.5">
                {[...d.capabilitiesOffered.map((c) => ({ ...c, dir: "offers" })),
                  ...d.capabilitiesConsumed.map((c) => ({ ...c, dir: "consumes" }))].map((c, i) => (
                  <li key={i} className="text-[11.5px] text-muted-foreground">
                    {c.displayName && <p className="font-medium text-foreground">{c.displayName}</p>}
                    {c.dir} <span className="text-foreground/80">{c.verb}</span>:{c.scope}
                    {c.note && <p>{c.note}</p>}
                    {c.entry && <div className="mt-1"><FieldValue field={c.entry} /></div>}
                    {c.entry?.kind === "known" && federationFrontDoorUrl(c.entry.value) && (
                      <a
                        href={federationFrontDoorUrl(c.entry.value)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block py-2 text-primary underline underline-offset-2"
                      >
                        Open capability source
                      </a>
                    )}
                  </li>
                ))}
                {d.capabilitiesOffered.length + d.capabilitiesConsumed.length === 0 && (
                  <li className="text-[11.5px] italic text-muted-foreground">None declared.</li>
                )}
              </ul>
            </KV>
            <KV label="Authority boundary">
              <p className="text-[11.5px] text-muted-foreground">
                Connection grants authority: <span className="text-foreground/80">no</span>
              </p>
              <ul className="space-y-0.5">
                {d.authority.atlasMayNot.map((r) => (
                  <li key={r} className="text-[11px] text-muted-foreground">
                    Atlas may not {r}
                  </li>
                ))}
              </ul>
            </KV>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <KV label="Health"><FieldValue field={d.health} /></KV>
            <KV label="Compatibility"><FieldValue field={d.compatibility} /></KV>
          </div>

          <KV label="Lineage & superseded claims">
            <ul className="space-y-0.5">
              {[...d.lineage, ...d.provenance.supersedes].map((l) => (
                <li key={l} className="text-[11.5px] text-muted-foreground">— {l}</li>
              ))}
              {d.lineage.length + d.provenance.supersedes.length === 0 && (
                <li className="text-[11.5px] italic text-muted-foreground">None recorded.</li>
              )}
            </ul>
          </KV>

          <KV label="Uncertainty">
            <ul className="space-y-0.5">
              {d.uncertainty.length ? (
                d.uncertainty.map((q) => (
                  <li key={q} className="text-[11.5px] text-amber-400/90">— {q}</li>
                ))
              ) : (
                <li className="text-[11.5px] italic text-muted-foreground">None recorded.</li>
              )}
            </ul>
          </KV>
        </HtcCard>
      ))}
    </div>
  );
}

