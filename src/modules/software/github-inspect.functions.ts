// Thin server-function wrapper for the read-only GitHub installation inspector.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type {
  GithubInstallationReport,
  InstallationSummary,
  OrganisationSummary,
  ProbeResult,
  ViewerIdentity,
  InspectorStatus,
} from "./github-inspect.server";

export const inspectGithubInstallation = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => {
    const focus = (data as { focusAccount?: unknown } | undefined)?.focusAccount;
    return { focusAccount: typeof focus === "string" && focus.trim() ? focus.trim() : "hometradescompany-director" };
  })
  .handler(async ({ data, context }) => {
    const { requireCloudAdmin } = await import("../cloud/lib/console.server");
    await requireCloudAdmin(context.supabase as never, context.userId);
    const { inspectGithubInstallations } = await import("./github-inspect.server");
    return inspectGithubInstallations(data.focusAccount);
  });
