import { describe, expect, it } from "vitest";
import {
  BIRDIE_ENVELOPE,
  HOLONATA_CIPHER_EPOCHS,
  decodeCipherPacket,
  resolveCipherMarker,
  validateCipherEpochs,
  type CipherEpoch,
} from "@/modules/software/holonata-cipher";

const provenance = [{ source: "test", confidence: "declared" as const }];

describe("Holonata rolling cipher", () => {
  it("keeps the birdie envelope at interpretation unless separate evidence is attached", () => {
    expect(BIRDIE_ENVELOPE.operation).toEqual(["noticed_salience", "interpretation"]);
    expect(BIRDIE_ENVELOPE.assertsExternalMessenger).toBe(false);
    expect(BIRDIE_ENVELOPE.assertsEvidence).toBe(false);
    expect(BIRDIE_ENVELOPE.assertsCausality).toBe(false);
    expect(BIRDIE_ENVELOPE.epistemicCeiling).toBe("interpretation");
  });

  it("preserves blue as named-but-unbound rather than inventing its meaning", () => {
    const decoded = resolveCipherMarker(
      { channel: "color", token: "blue" },
      "2026-09-21T18:30:00+10:00",
    );
    expect(decoded.status).toBe("unbound");
    expect(decoded.meaningRefs).toEqual([]);
    expect(decoded.bindingId).toBe("holonata.cipher.color.blue.reserved");
  });

  it("has a valid bootstrap epoch", () => {
    expect(validateCipherEpochs()).toEqual([]);
    expect(HOLONATA_CIPHER_EPOCHS).toHaveLength(1);
  });

  it("allows a semantic-family identity as an optional cipher meaning without auto-binding it", () => {
    expect(
      resolveCipherMarker(
        { channel: "acronym", token: "TOR" },
        "2026-09-23T18:32:00+10:00",
      ).status,
    ).toBe("unknown");

    const epochs: CipherEpoch[] = [
      ...HOLONATA_CIPHER_EPOCHS,
      {
        id: "holonata.cipher.epoch.test-semantic-family",
        beginsAt: "2026-09-24T00:00:00+10:00",
        predecessorId: HOLONATA_CIPHER_EPOCHS[0].id,
        bindings: [
          {
            id: "holonata.cipher.acronym.tor.semantic-family-test",
            channel: "acronym",
            token: "TOR",
            standing: "bound",
            meaningRefs: [
              { kind: "semantic_family", ref: "semantic.family.notice" },
            ],
            supersedes: [],
            provenance,
          },
        ],
      },
    ];

    const after = resolveCipherMarker(
      { channel: "acronym", token: "TOR" },
      "2026-09-24T00:00:01+10:00",
      epochs,
    );

    expect(after.status).toBe("bound");
    expect(after.meaningRefs).toEqual([
      { kind: "semantic_family", ref: "semantic.family.notice" },
    ]);
    expect(validateCipherEpochs(epochs)).toEqual([]);
  });

  it("rolls a meaning forward without rewriting an earlier utterance", () => {
    const epochs: CipherEpoch[] = [
      ...HOLONATA_CIPHER_EPOCHS,
      {
        id: "holonata.cipher.epoch.test-blue-binding",
        beginsAt: "2026-09-22T00:00:00+10:00",
        predecessorId: HOLONATA_CIPHER_EPOCHS[0].id,
        bindings: [
          {
            id: "holonata.cipher.color.blue.bound-test",
            channel: "color",
            token: "blue",
            standing: "bound",
            meaningRefs: [{ kind: "topology", ref: "topology.test.blue" }],
            supersedes: ["holonata.cipher.color.blue.reserved"],
            provenance,
          },
        ],
      },
    ];

    expect(
      resolveCipherMarker(
        { channel: "color", token: "blue" },
        "2026-09-21T23:59:59+10:00",
        epochs,
      ).status,
    ).toBe("unbound");

    const after = resolveCipherMarker(
      { channel: "color", token: "blue" },
      "2026-09-22T00:00:01+10:00",
      epochs,
    );
    expect(after.status).toBe("bound");
    expect(after.meaningRefs).toEqual([{ kind: "topology", ref: "topology.test.blue" }]);
    expect(validateCipherEpochs(epochs)).toEqual([]);
  });

  it("rejects a silent rebind that would rewrite lineage", () => {
    const epochs: CipherEpoch[] = [
      ...HOLONATA_CIPHER_EPOCHS,
      {
        id: "holonata.cipher.epoch.test-bad-rebind",
        beginsAt: "2026-09-22T00:00:00+10:00",
        predecessorId: HOLONATA_CIPHER_EPOCHS[0].id,
        bindings: [
          {
            id: "holonata.cipher.color.blue.bad",
            channel: "color",
            token: "blue",
            standing: "bound",
            meaningRefs: [{ kind: "topology", ref: "topology.test" }],
            supersedes: [],
            provenance,
          },
        ],
      },
    ];

    expect(validateCipherEpochs(epochs)).toContainEqual(
      expect.objectContaining({ rule: "rebind-declares-supersession" }),
    );
  });

  it("keeps color, number, acronym and codename as separate composable channels", () => {
    const packet = decodeCipherPacket({
      utterance: "a little blue birdie told me",
      at: "2026-09-21T18:30:00+10:00",
      markers: [
        { channel: "color", token: "blue" },
        { channel: "number", token: "07" },
        { channel: "acronym", token: "ABC" },
        { channel: "codename", token: "example" },
      ],
    });

    expect(packet.resolutions.map((r) => r.status)).toEqual([
      "unbound",
      "unknown",
      "unknown",
      "unknown",
    ]);
    expect(packet.epistemicCeiling).toBe("interpretation");
  });
});
