// Human Seed Ingress — server write path into the existing Steward Research loop.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminEmitEvents } from "@/modules/steward/lib/admin-emit";
import { normaliseHumanSeed, type HumanSeedInput } from "../seed-ingress";

export const submitHumanSeed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: HumanSeedInput) => normaliseHumanSeed(input))
  .handler(async ({ data, context }) => {
    const { data: mission, error } = await context.supabase
      .from("research_missions")
      .insert({
        name: data.title,
        question: data.text,
        created_by: context.userId,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    const { data: run, error: runErr } = await context.supabase
      .from("research_runs")
      .insert({ mission_id: mission.id, stage: "mission", started_by: context.userId })
      .select("*")
      .single();
    if (runErr) throw new Error(runErr.message);

    await adminEmitEvents(
      [
        {
          name: "research.seed.submitted",
          pillar: "steward",
          cellKind: "research_mission",
          cellId: mission.id,
          payload: {
            contract: data.contract,
            title: data.title,
            text: data.text,
            tags: data.tags,
            provenanceMode: "human_entry",
            authorityGranted: false,
          },
          dedupKey: `research.seed.submitted:${mission.id}`,
        },
        {
          name: "research.mission.created",
          pillar: "steward",
          cellKind: "research_mission",
          cellId: mission.id,
          payload: { name: mission.name, origin: "human_seed" },
          dedupKey: `research.mission.created:${mission.id}`,
        },
        {
          name: "research.run.started",
          pillar: "steward",
          cellKind: "research_run",
          cellId: run.id,
          payload: { missionId: mission.id, origin: "human_seed" },
          dedupKey: `research.run.started:${run.id}`,
        },
      ],
      { actorUserId: context.userId },
    );

    return {
      seed: {
        id: mission.id,
        contract: data.contract,
        title: data.title,
        text: data.text,
        tags: data.tags,
      },
      mission,
      run,
    };
  });
