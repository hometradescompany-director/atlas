import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { runEngineeringWorkdesk } from "@/modules/software/github-workdesk.functions";
import { nextAction } from "@/modules/software/github-workdesk";
export function EngineeringWorkdesk() {
  const run = useServerFn(runEngineeringWorkdesk);
  const census = useMutation({ mutationFn: () => run({}) });
  const [repository, setRepository] = useState("");
  const data = census.data;
  const pulls = (data?.pulls ?? []).filter(p => !repository || p.repository === repository);
  function download() {
    if (!data) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "atlas-github-census-" + data.id + ".json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="rounded-xl border border-border bg-card p-4 space-y-3" aria-label="Engineering Workdesk">
    <h2 className="font-semibold">Engineering Workdesk</h2>
    <p className="text-sm text-muted-foreground">Discover owned repositories and open pull requests using the existing GitHub connection. Read-only, on demand; no GitHub writes.</p>
    <Button disabled={census.isPending} onClick={() => { setRepository(""); census.mutate(); }}>{census.isPending ? "Reading GitHub…" : "Refresh repository and PR census"}</Button>
    {census.error && <p role="alert">Census unavailable. Check Atlas owner/admin access.</p>}
    {data && <>
      <p role="status" className="text-sm">{data.state} · {data.repositories.length} repositories · {data.pulls.length} observed open PRs · {data.reportedOpen ?? "unknown"} reported by GitHub</p>
      <p className="text-xs">Observed {data.observedAt} · Spine receipt {data.auditRecorded ? "recorded" : "not acknowledged"} · {data.id}</p>
      {data.reasons.map(reason => <p key={reason} className="text-sm text-amber-600">{reason}</p>)}
      <p className="text-xs">Complete means the connector-visible search was enumerated, not that all private repository access or merge readiness is proven.</p>
      <label className="block text-sm">Repository<select className="block w-full rounded border bg-background p-2" value={repository} onChange={e => setRepository(e.target.value)}>
        <option value="">All observed repositories</option>
        {data.repositories.map(repo => <option key={repo.fullName} value={repo.name}>{repo.name}{repo.archived ? " (archived)" : ""}</option>)}
      </select></label>
      <Button variant="outline" onClick={download}>Download private observation receipt</Button>
      <div className="max-h-[28rem] overflow-auto space-y-2">{pulls.map(p => <article key={p.repository + "#" + p.number} className="rounded border p-2">
        <a className="font-medium underline" href={"https://github.com/" + data.owner + "/" + encodeURIComponent(p.repository) + "/pull/" + p.number} target="_blank" rel="noreferrer">{p.repository} #{p.number} · {p.title}</a>
        <p className="text-xs text-muted-foreground">{p.createdAt.slice(0,10)} · {nextAction(p)}</p>
      </article>)}</div>
      {!pulls.length && <p className="text-sm">No open PRs observed in this selection.</p>}
    </>}
  </section>;
}
