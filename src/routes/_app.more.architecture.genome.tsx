import { createFileRoute, Link } from "@tanstack/react-router";
import { HtcCard, SectionHeader } from "@/components/htc";
import { PageHeader } from "@/components/PageHeader";
import { ATLAS_GENOME_INVARIANTS, buildAtlasGenome } from "@/modules/software/genome";

export const Route = createFileRoute("/_app/more/architecture/genome")({
  head: () => ({ meta: [
    { title: "Atlas Genome — Endless Technologies" },
    { name: "description", content: "A read-only projection joining Atlas products, campaign identities and 187 Holon templates without inventing runtime authority." },
    { name: "robots", content: "noindex" },
  ] }),
  component: AtlasGenomePage,
});

function AtlasGenomePage() {
  const genome = buildAtlasGenome();
  const products = genome.nodes.filter((node) => node.kind === "software");
  const campaigns = genome.nodes.filter((node) => node.kind === "campaign");
  const sectors = genome.nodes.filter((node) => node.kind === "holon-sector");

  return (
    <div>
      <PageHeader title="Atlas Genome" subtitle="One DNA view · canonical registries remain sovereign" back="/more" />
      <div className="space-y-5 px-4 pb-8 pt-3">
        <HtcCard>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{genome.schema}</p>
          <h2 className="text-base font-semibold">Endless Technologies system genome</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A derived projection of products, ATLAS / ALICE / A1-A1, domain edges and Holon maturity.
            It creates no agents, issues no authority and replaces no source registry.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Products", genome.summary.products],
              ["Campaign lenses", genome.summary.campaigns],
              ["Holon templates", genome.summary.holonTemplates],
              ["Typed absences", genome.summary.typedAbsences],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-border/60 p-3">
                <p className="text-xl font-semibold">{value}</p>
                <p className="text-[11px] text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </HtcCard>

        <HtcCard>
          <SectionHeader eyebrow="Identity lens" title="Kernel and campaigns" />
          <div className="grid gap-2 sm:grid-cols-2">
            {campaigns.map((node) => (
              <div key={node.id} className="rounded-lg border border-border/60 p-3">
                <p className="font-medium">{node.label}</p>
                <p className="text-[11px] text-muted-foreground">{node.id} · declared · grants no authority</p>
              </div>
            ))}
          </div>
          <Link to="/more/architecture/campaign-identities" className="mt-3 inline-block text-sm text-primary underline">Inspect campaign members</Link>
        </HtcCard>

        <HtcCard>
          <SectionHeader eyebrow="Product Federation Registry" title="Software embodiments" />
          <div className="grid gap-2 sm:grid-cols-2">
            {products.map((node) => (
              <div key={node.id} className="rounded-lg border border-border/60 p-3">
                <p className="font-medium">{node.label}</p>
                <p className="text-[11px] text-muted-foreground">{node.standing} · truth owner: {node.truthOwner ?? "unknown"}</p>
              </div>
            ))}
          </div>
          <Link to="/more/software/federation" className="mt-3 inline-block text-sm text-primary underline">Inspect federation evidence</Link>
        </HtcCard>

        <HtcCard>
          <SectionHeader eyebrow={genome.summary.holonTemplates + " templates · 0 implied live agents"} title="Professional identity sectors" />
          <div className="grid gap-2 sm:grid-cols-2">
            {sectors.map((node) => {
              const count = genome.edges.filter((edge) => edge.from === node.id && edge.relationship === "contains").length;
              return (
                <div key={node.id} className="rounded-lg border border-border/60 p-3">
                  <p className="font-medium">{node.label}</p>
                  <p className="text-[11px] text-muted-foreground">{count} template identities · no delegated authority</p>
                </div>
              );
            })}
          </div>
          <Link to="/atlas/holons" search={{}} className="mt-3 inline-block text-sm text-primary underline">Inspect Holon standing and evidence</Link>
        </HtcCard>

        <HtcCard>
          <SectionHeader eyebrow="Boundary conditions" title="Genome invariants" />
          <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
            {ATLAS_GENOME_INVARIANTS.map((invariant) => <li key={invariant}>{invariant}</li>)}
          </ul>
        </HtcCard>
      </div>
    </div>
  );
}
