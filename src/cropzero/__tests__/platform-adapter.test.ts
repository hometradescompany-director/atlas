import { describe, expect, it } from "vitest";
import { planForPlatformIntegration } from "../adapters/platform";
import { explicitSizeFrame } from "../adapters/presets/generic-frames";
import { PROTOCOL_VERSION } from "../protocol/version";

describe("generic platform integration", () => {
  it("plans provider-shaped vision proposals against caller-owned target frames", () => {
    const result = planForPlatformIntegration({
      source: {
        protocolVersion: PROTOCOL_VERSION,
        sourceId: "platform-fixture",
        width: 1600,
        height: 900,
        mimeType: "image/jpeg",
      },
      detections: [{
        detectorId: "vision.vendor/model-v1",
        usedNetwork: true,
        proposals: [{
          kind: "primary_subject",
          rect: { x: 0.34, y: 0.14, w: 0.32, h: 0.72 },
          confidence: 0.98,
          label: "subject",
        }],
        focalPoint: { x: 0.5, y: 0.48 },
      }],
      targets: [
        { surface: "square", frame: explicitSizeFrame("square", 1080, 1080), verificationStatus: "verified" },
        { surface: "vertical", frame: explicitSizeFrame("vertical", 1080, 1920), verificationStatus: "unverified" },
      ],
      mode: "STRICT",
    });

    expect(result.outcomes).toHaveLength(2);
    expect(result.usedNetworkVision).toBe(true);
    expect(result.detectorIds).toEqual(["vision.vendor/model-v1"]);
    expect(result.preservationMap.regions[0]?.preservation).toBe("MUST_PRESERVE");
    expect(result.outcomes.every((outcome) => outcome.plan.sourceId === "platform-fixture")).toBe(true);
  });

  it("refuses an empty target family", () => {
    expect(() => planForPlatformIntegration({
      source: {
        protocolVersion: PROTOCOL_VERSION,
        sourceId: "empty-targets",
        width: 100,
        height: 100,
        mimeType: "image/png",
      },
      detections: [],
      targets: [],
    })).toThrow("at least one target frame");
  });
});
