import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  planForPlatformIntegration,
  type IntegrityMode,
  type SourceDescriptor,
  type PlatformTarget,
} from "@/cropzero";
import { adminEmitEvents } from "@/modules/steward/lib/admin-emit";
import { normaliseVisionPayload, VISION_SCHEMA, type VisionPayload } from "./vision";

interface CropZeroPilotInput {
  dryRun: boolean;
  model?: string;
  approvedByHuman?: boolean;
  source: SourceDescriptor;
  imageBase64: string;
  targets: PlatformTarget[];
  mode?: IntegrityMode;
}

function validateInput(input: CropZeroPilotInput): CropZeroPilotInput {
  if (!input?.source?.sourceId) throw new Error("source descriptor required");
  if (!["image/jpeg","image/png","image/webp"].includes(input.source.mimeType)) throw new Error("unsupported image type");
  if (!input.imageBase64 || input.imageBase64.length > 16_000_000) throw new Error("image payload missing or too large");
  if (!Array.isArray(input.targets) || input.targets.length===0 || input.targets.length>12) throw new Error("1..12 target frames required");
  return {
    ...input,
    model: input.model || "gemini-2.5-flash",
    mode: input.mode || "STRICT",
    dryRun: Boolean(input.dryRun),
    targets: input.targets.slice(0,12),
  };
}

export const planCropZeroPilot = createServerFn({method:"POST"})
  .middleware([requireSupabaseAuth])
  .inputValidator(validateInput)
  .handler(async ({data,context})=>{
    const cloud=await import("@/modules/cloud/lib/console.server");
    await cloud.requireCloudAdmin(context.supabase as never, context.userId);

    const vision=await cloud.invokeGovernedModel(context.supabase as never,{
      model:data.model!,
      purpose:"analyse_image",
      systemInstruction:[
        "You are a bounded computer-vision adapter for an image reframing planner.",
        "Return only structured JSON matching the schema.",
        "Identify semantically important regions in normalized coordinates 0..1.",
        "Use primary_subject for the dominant subject; use face/person/text/logo when applicable.",
        "Do not infer identity, demographics, emotion, health, or sensitive traits.",
        "Coordinates describe visible geometry only."
      ].join(" "),
      userContent:"Detect compositionally important regions and a useful focal point for safe multi-frame reframing.",
      maxOutputTokens:1400,
      responseSchema:VISION_SCHEMA,
      inlineData:[{mimeType:data.source.mimeType,dataBase64:data.imageBase64}],
      attribution:{purpose:"analyse_image",actorUserId:context.userId},
      ...(data.approvedByHuman!==undefined?{approvedByHuman:data.approvedByHuman}:{}),
    });

    const detection=normaliseVisionPayload((vision.parsed ?? {}) as VisionPayload, "google.vertex/"+vision.usage.model);
    const planning=planForPlatformIntegration({
      source:data.source,
      detections:[detection],
      targets:data.targets,
      mode:data.mode,
    });

    let eventWritten=false;
    if(!data.dryRun){
      const inserted=await adminEmitEvents({
        name:"cropzero.platform.plan_written",
        pillar:"intelligence",
        cellKind:"media_plan",
        cellId:data.source.sourceId,
        payload:{
          source_id:data.source.sourceId,
          protocol_version:planning.outcomes[0]?.plan.protocolVersion ?? null,
          detector_id:detection.detectorId,
          target_count:planning.outcomes.length,
          targets:planning.outcomes.map((outcome)=>({
            surface:outcome.surface,
            target_id:outcome.target.targetId,
            plan_id:outcome.plan.planId,
            status:outcome.status,
            strategy:outcome.plan.strategy,
          })),
          dry_run_preceded_write:true,
        },
      },{actorUserId:context.userId,dedupKeyPrefix:"cropzero:"+data.source.sourceId});
      eventWritten=inserted>0;
    }

    return {
      mode:data.dryRun?"dry_run":"write",
      eventWritten,
      source:{sourceId:data.source.sourceId,width:data.source.width,height:data.source.height,mimeType:data.source.mimeType},
      vision:{
        detectorId:detection.detectorId,
        proposals:detection.proposals,
        focalPoint:detection.focalPoint ?? null,
        estimatedCostAud:vision.usage.estimatedCostAud,
        latencyMs:vision.usage.latencyMs,
      },
      planning,
    };
  });
