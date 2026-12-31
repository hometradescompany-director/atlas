import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { provisionPrivateCustody } from "@/modules/cloud/lib/custody-provision.functions";
import { useContextCreateAction } from "@/components/atlas/contextual-create";
export function CustodyProvisionCard() {
  const [open, setOpen] = useState(false), [confirmation, setConfirmation] = useState("");
  useContextCreateAction("custody-bucket", () => setOpen(true));
  const provision = useServerFn(provisionPrivateCustody);
  const preview = useMutation({ mutationFn: () => provision({ data: { mode: "preview" } }) });
  const create = useMutation({ mutationFn: (value: string) => provision({ data: { mode: "create", confirmation: value } }) });
  const plan = preview.data, expected = plan?.policy ? plan.policy.name + "@" + plan.policy.location : "";
  return <section className="mx-4 my-4 rounded-xl border border-border bg-card p-4 space-y-3">
    <h2 className="font-semibold">Private provenance custody</h2>
    <Button variant="outline" onClick={() => setOpen(v => !v)}>{open ? "Close provisioning" : "Create private custody bucket"}</Button>
    {open && <>
      <p className="text-sm">Preview the deterministic Google Cloud bucket. Creation requires explicit confirmation; storage costs can accrue when objects are written. No public access or IAM expansion.</p>
      <Button disabled={preview.isPending || create.isPending} onClick={() => { setConfirmation(""); create.reset(); preview.mutate(); }}>Preview bucket plan</Button>
      {preview.error && <p role="alert">Preview refused. Check cloud owner/admin access.</p>}
      {plan && <p role="status" className="text-sm">{plan.state} {plan.policy?.name} {plan.policy?.location}. {plan.state === "planned" ? "Existence not assessed." : "Check Google Cloud project identity or GCS_BUCKET configuration."}</p>}
      {plan?.state === "planned" && !create.data && <>
        <label className="block text-sm">Confirm exact bucket and location: <code className="break-all">{expected}</code>
          <input className="block w-full rounded border bg-background p-2" value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="off" />
        </label>
        <Button disabled={confirmation !== expected || create.isPending || preview.isPending} onClick={() => create.mutate(confirmation)}>Create and verify private bucket</Button>
      </>}
      {create.error && <p role="alert">Provisioning refused or unavailable. Check the emergency gate and permissions; preview again before retry.</p>}
      {create.data && <div role="status" className="text-sm break-all">
        <p>{create.data.state} · receipt {create.data.receiptId} · spine {create.data.auditRecorded ? "recorded" : "not acknowledged"}</p>
        {create.data.bucket ? <p>Set GCS_BUCKET to {create.data.bucket} in deployment configuration if not already set, then enable and test Cloud Storage. No environment values were changed.</p> : <p>Do not assume creation or retry blindly. Inspect the bucket in the configured Google Cloud project.</p>}
      </div>}
    </>}
  </section>;
}
