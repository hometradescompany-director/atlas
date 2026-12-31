import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export const runEngineeringWorkdesk = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { requireCloudAdmin } = await import("../cloud/lib/console.server");
    await requireCloudAdmin(context.supabase as never, context.userId);
    const { observeEngineeringWorkdesk } = await import("./github-workdesk.server");
    const { adminEmitEvents } = await import("@/modules/steward/lib/admin-emit");
    const receipt = await observeEngineeringWorkdesk();
    // Persist scope/posture/counts only, not private titles or provider bodies.
    receipt.auditRecorded = (await adminEmitEvents({
      name: "software.github.census.observed", pillar: "strategy", cellKind: "software", cellId: receipt.owner,
      dedupKey: "github-census:" + receipt.id,
      payload: { receipt_id: receipt.id, observed_at: receipt.observedAt, state: receipt.state, repositories: receipt.repositories.length,
        pulls: receipt.pulls.length, reported_open: receipt.reportedOpen },
    }, { actorUserId: context.userId })) === 1;
    return receipt;
  });
