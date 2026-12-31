import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const provisionPrivateCustody = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => {
    if (!data || typeof data !== "object") throw new Error("Invalid custody request");
    const d = data as Record<string, unknown>;
    if (d.mode === "preview") return { mode: "preview" as const, confirmation: "" };
    if (d.mode === "create" && typeof d.confirmation === "string" && d.confirmation.length <= 200)
      return { mode: "create" as const, confirmation: d.confirmation };
    throw new Error("Explicit preview or exact policy confirmation required");
  })
  .handler(async ({ data, context }) => {
    const { requireCloudAdmin } = await import("./console.server");
    const { ensureCustodyBucket } = await import("../../secrets/cloud-provision.server");
    const { adminEmitEvents } = await import("@/modules/steward/lib/admin-emit");
    await requireCloudAdmin(context.supabase as never, context.userId);
    const plan = await ensureCustodyBucket(true);
    const expected = plan.policy ? plan.policy.name + "@" + plan.policy.location : "";
    if (data.mode === "preview") return { ...plan, observedAt: new Date().toISOString(), receiptId: null, auditRecorded: false };
    if (plan.state !== "planned" || !expected || data.confirmation !== expected) throw new Error("Configuration changed or unavailable: preview again.");
    // Bootstrap is permitted before enabling Storage, since enable requires GCS_BUCKET.
    // Never bypass global emergency disable, even during bootstrap.
    const { data: settings, error } = await context.supabase.from("cloud_budget_settings").select("emergency_disable").limit(1).maybeSingle();
    if (error || !settings || settings.emergency_disable !== false) throw new Error("Cloud budget/emergency gate denies provisioning.");
    const receiptId = crypto.randomUUID();
    let result;
    try { result = await ensureCustodyBucket(false); }
    catch { result = { state: "verification_required" as const, bucket: null, policy: plan.policy }; }
    const observedAt = new Date().toISOString();
    const auditRecorded = (await adminEmitEvents({
      name: "cloud.storage.custody.provisioned", pillar: "strategy", cellKind: "cloud_integration", cellId: "cloud_storage",
      dedupKey: "custody-provision:" + receiptId,
      payload: { receipt_id: receiptId, state: result.state, bucket: result.bucket, observed_at: observedAt },
    }, { actorUserId: context.userId })) === 1;
    return { ...result, observedAt, receiptId, auditRecorded };
  });
