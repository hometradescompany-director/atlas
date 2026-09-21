import type { DetectionResult, DetectionProposal, NormalisedPoint } from "@/cropzero";

const KINDS = new Set([
  "face","person","text","logo","primary_subject","secondary_subject","object",
  "salience","horizon","composition_line","custom",
]);

function n(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : null;
}

export interface VisionPayload {
  proposals?: Array<{
    kind?: string;
    x?: number;
    y?: number;
    w?: number;
    h?: number;
    confidence?: number;
    label?: string;
  }>;
  focalPoint?: { x?: number; y?: number };
}

export function normaliseVisionPayload(payload: VisionPayload, detectorId: string): DetectionResult {
  const proposals: DetectionProposal[] = [];
  for (const proposal of payload.proposals ?? []) {
    if (!proposal.kind || !KINDS.has(proposal.kind)) continue;
    const x=n(proposal.x), y=n(proposal.y), w=n(proposal.w), h=n(proposal.h);
    if (x===null||y===null||w===null||h===null||w<=0||h<=0) continue;
    const rect={ x, y, w: Math.min(w, 1-x), h: Math.min(h, 1-y) };
    if (rect.w<=0||rect.h<=0) continue;
    const confidence=n(proposal.confidence);
    proposals.push({
      kind: proposal.kind as DetectionProposal["kind"],
      rect,
      ...(confidence!==null?{confidence}:{}),
      ...(proposal.label?{label:proposal.label.slice(0,120)}:{}),
    });
  }
  const fx=n(payload.focalPoint?.x), fy=n(payload.focalPoint?.y);
  const focalPoint: NormalisedPoint|undefined = fx!==null&&fy!==null?{x:fx,y:fy}:undefined;
  return { detectorId, usedNetwork:true, proposals, ...(focalPoint?{focalPoint}:{}) };
}

export const VISION_SCHEMA: Record<string, unknown> = {
  type:"object",
  properties:{
    proposals:{
      type:"array",
      items:{
        type:"object",
        properties:{
          kind:{type:"string",enum:["face","person","text","logo","primary_subject","secondary_subject","object","salience","horizon","composition_line","custom"]},
          x:{type:"number"},y:{type:"number"},w:{type:"number"},h:{type:"number"},
          confidence:{type:"number"},label:{type:"string"},
        },
        required:["kind","x","y","w","h"],
      },
    },
    focalPoint:{
      type:"object",
      properties:{x:{type:"number"},y:{type:"number"}},
      required:["x","y"],
    },
  },
  required:["proposals"],
};
