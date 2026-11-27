export function forgeEvent() {
  return {
    contract: "atlas-event/v1", event_id: "fc3e51ac-69cd-5d85-bb37-75e1cc24d5da",
    name: "world_weaver.media.handoff", occurred_at: "2026-10-07T00:00:00.000Z",
    payload: { handoff: {
      contract: "ForgeMediaHandoff/v1", producerSoftwareId: "world-weaver",
      handoffId: "wwh:art-1:sha256:mm:2", artifactRef: "art-1", parentRefs: ["art-0"], transformationCount: 2,
      manifestDigest: { kind: "known", value: "sha256:mm" },
      sidecarDigests: [{ kind: "unknown", reason: "external" }], rightsStanding: "declared",
      protectedRegionStatuses: ["preserved"], recordedAt: { kind: "known", value: "2026-10-07T00:00:00Z" },
      privacy: { containsRawMedia: false, containsPromptText: false, containsPii: false }, grantsAuthority: false,
    } },
  };
}

