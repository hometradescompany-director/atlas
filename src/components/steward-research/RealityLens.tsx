// Science Hub — read-only epistemic projection for one research mission.
import { AlertTriangle, Eye, FileSearch, GitCommitVertical, HelpCircle, Sigma } from "lucide-react";
import { HtcCard, SectionHeader } from "@/components/htc";
import {
  buildRealityLens,
  SCIENCE_EPISTEMIC_LEGEND,
} from "@/modules/steward-research";

interface RealityLensProps {
  claims: Array<{
    id: string;
    epistemic_class: string;
    superseded_by: string | null;
  }>;
  evidence: Array<{
    target_kind: string;
    target_id: string;
  }>;
  sources: Array<{
    inspected: boolean | null;
  }>;
  unknowns: Array<{
    resolved: boolean | null;
  }>;
  models: Array<unknown>;
  candidates: Array<{
    review_status: string;
  }>;
}

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: number;
  note: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-background/40 p-3">
      <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{note}</p>
    </div>
  );
}

export function RealityLens(props: RealityLensProps) {
  const lens = buildRealityLens(props);

  return (
    <section>
      <SectionHeader
        eyebrow="Reality lens"
        title="What this mission currently knows"
        right={<span className="text-[10px] text-muted-foreground">read-only projection</span>}
      />

      <HtcCard variant="glass" className="p-4 space-y-4">
        <div className="flex items-start gap-3">
          <Eye className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-semibold">Show the record without flattening it.</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              No consensus score and no synthetic truth number. Observation, report, inference,
              modelling, speculation, revision, evidence and absence remain visibly different things.
            </p>
          </div>
        </div>

        {lens.unclassifiedClaims > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {lens.unclassifiedClaims} active claim{lens.unclassifiedClaims === 1 ? "" : "s"} use an
              unrecognised epistemic class. The lens refuses to silently coerce them.
            </span>
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-5">
          {SCIENCE_EPISTEMIC_LEGEND.map((item) => (
            <div key={item.key} className="rounded-xl border border-border bg-background/40 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold">{item.label}</p>
                <span className="text-lg font-semibold tabular-nums">
                  {lens.byEpistemicClass[item.key]}
                </span>
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <Metric
            label="Evidence path"
            value={lens.claimsWithEvidence}
            note={String(lens.claimsWithoutEvidence) + " active claims currently have no direct claim evidence link."}
          />
          <Metric
            label="Source inspection"
            value={lens.inspectedSources}
            note={String(lens.uninspectedSources) + " registered sources remain uninspected."}
          />
          <Metric
            label="Open unknowns"
            value={lens.unresolvedUnknowns}
            note={String(lens.resolvedUnknowns) + " recorded unknowns are marked resolved."}
          />
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <Metric
            label="Preserved revisions"
            value={lens.supersededClaims}
            note="Earlier claim versions stay in the path instead of disappearing."
          />
          <Metric
            label="Conditional models"
            value={lens.conditionalModels}
            note="Model runs remain conditional and sit beside their assumptions and counter-models."
          />
          <Metric
            label="Pending promotions"
            value={lens.pendingPromotions}
            note="Research can propose promotion. It cannot promote itself into Atlas truth."
          />
        </div>

        <div className="grid gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground sm:grid-cols-3">
          <p className="flex gap-2"><FileSearch className="h-3.5 w-3.5 shrink-0" /> Evidence stays attributable.</p>
          <p className="flex gap-2"><HelpCircle className="h-3.5 w-3.5 shrink-0" /> Missing knowledge stays visible.</p>
          <p className="flex gap-2"><GitCommitVertical className="h-3.5 w-3.5 shrink-0" /> Revision preserves lineage.</p>
        </div>

        <p className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <Sigma className="h-3.5 w-3.5" />
          This lens is derived from the existing Steward Research record. It stores nothing itself.
        </p>
      </HtcCard>
    </section>
  );
}
