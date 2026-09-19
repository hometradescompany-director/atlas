/**
 * CropZero Adapters — generic platform planning boundary.
 *
 * Platforms provide vision proposals and target frames as data. CropZero
 * converts those proposals into a preservation map, plans every target, and
 * returns explainable outcomes. No platform SDK or network transport lives here.
 */

import { planMany, type UniversalPreservationPreview } from "../core/multi-target";
import { policyForMode } from "../core/policy";
import type {
  ContentRegion,
  IntegrityMode,
  NormalisedPoint,
  PreservationMap,
  SourceDescriptor,
  SpecVerificationStatus,
  TargetFrame,
  TransformPlan,
} from "../protocol/types";
import { buildPreservationMap, type DetectionResult } from "./detector";

export interface PlatformTarget {
  readonly surface: string;
  readonly frame: TargetFrame;
  readonly verificationStatus: SpecVerificationStatus;
  readonly specSource?: string;
  readonly verifiedAt?: string;
}

export interface PlatformPlanningRequest {
  readonly source: SourceDescriptor;
  readonly detections: readonly DetectionResult[];
  readonly targets: readonly PlatformTarget[];
  readonly humanRegions?: readonly ContentRegion[];
  readonly focalPoint?: NormalisedPoint;
  readonly mode?: IntegrityMode;
}

export interface PlatformPlanOutcome {
  readonly surface: string;
  readonly target: TargetFrame;
  readonly verificationStatus: SpecVerificationStatus;
  readonly specSource?: string;
  readonly verifiedAt?: string;
  readonly plan: TransformPlan;
  readonly status: TransformPlan["integrity"]["status"];
  readonly reasons: readonly string[];
}

export interface PlatformPlanningResponse {
  readonly preservationMap: PreservationMap;
  readonly outcomes: readonly PlatformPlanOutcome[];
  readonly preview: UniversalPreservationPreview;
  readonly usedNetworkVision: boolean;
  readonly detectorIds: readonly string[];
}

export function planForPlatformIntegration(request: PlatformPlanningRequest): PlatformPlanningResponse {
  if (request.targets.length === 0) {
    throw new Error("platform planning requires at least one target frame");
  }

  const preservationMap = buildPreservationMap(request.source, request.detections, {
    ...(request.humanRegions ? { humanRegions: request.humanRegions } : {}),
    ...(request.focalPoint ? { focalPoint: request.focalPoint } : {}),
  });

  const preview = planMany({
    source: request.source,
    preservationMap,
    targets: request.targets.map((target) => target.frame),
    policy: policyForMode(request.mode ?? "STRICT"),
  });

  const outcomes = preview.plans.map((plan, index) => {
    const target = request.targets[index]!;
    return {
      surface: target.surface,
      target: target.frame,
      verificationStatus: target.verificationStatus,
      ...(target.specSource ? { specSource: target.specSource } : {}),
      ...(target.verifiedAt ? { verifiedAt: target.verifiedAt } : {}),
      plan,
      status: plan.integrity.status,
      reasons: plan.integrity.reasons,
    };
  });

  return {
    preservationMap,
    outcomes,
    preview,
    usedNetworkVision: request.detections.some((detection) => detection.usedNetwork),
    detectorIds: request.detections.map((detection) => detection.detectorId),
  };
}
