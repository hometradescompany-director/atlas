import { describe, expect, it } from "vitest";
import {
  MARKDOWN_CUSTODY_MANIFEST_KIND,
  parseMarkdownCustodyManifest,
  reconcileDiamondWorkReceipts,
  type MarkdownManifestInput,
} from "..";

const input = (): MarkdownManifestInput => ({
  source: {
    provider: "github",
    containerRef: "hometradescompany-director/atlas",
    path: "docs/history.md",
    versionRef: "a".repeat(40),
    mimeType: "text/markdown",
  },
  times: {
    authoredAt: "2026-01-01T00:00:00.000Z",
    modifiedAt: "2026-01-02T00:00:00.000Z",
    capturedAt: null,
    importedAt: "2026-10-10T09:00:00.000Z",
  },
  authorisation: {
    explicitlyAuthorised: true,
    authorisationRef: "issue:170",
    authorisedAt: "2026-10-10T08:00:00.000Z",
  },
  originalBytes: new TextEncoder().encode("# Historical record\n\nExact source text.\n"),
});

describe("offline Markdown custody manifest", () => {
  it("preserves exact authorised bytes, identity/version and separate times in a dry run", async () => {
    const source = input();
    const manifest = await parseMarkdownCustodyManifest(source);
    source.originalBytes[0] = 0;

    expect(manifest.kind).toBe(MARKDOWN_CUSTODY_MANIFEST_KIND);
    expect(manifest.mode).toBe("dry_run");
    expect(manifest.source.versionRef).toBe("a".repeat(40));
    expect(manifest.times).toMatchObject({
      authoredAt: "2026-01-01T00:00:00.000Z",
      capturedAt: null,
    });
    expect(new TextDecoder().decode(manifest.originalBytes)).toContain("# Historical record");
    expect(manifest.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(manifest.custodyState).toBe("not_copied");
    expect(manifest.heading).toBe("Historical record");
  });

  it("refuses Drive-native Docs instead of pretending they contain raw Markdown", async () => {
    await expect(
      parseMarkdownCustodyManifest({
        ...input(),
        source: {
          ...input().source,
          provider: "google_drive",
          mimeType: "application/vnd.google-apps.document",
        },
      }),
    ).rejects.toThrow("not raw Markdown");
  });
});

describe("Diamond GitHub receipt reconciliation", () => {
  it("creates separately typed candidate links without causal proof", () => {
    const [link] = reconcileDiamondWorkReceipts({
      receipts: [
        {
          kind: "issue",
          repository: "hometradescompany-director/atlas",
          ref: "17",
          url: "https://github.com/hometradescompany-director/atlas/issues/17",
          sourceOccurredAt: null,
          observedAt: "2026-10-10T09:00:00.000Z",
          sourceIdentityStanding: "source_asserted",
        },
      ],
      targets: [
        {
          kind: "markdown_document",
          ref: "github:atlas:docs/history.md",
          evidenceLevel: "source_bytes",
        },
      ],
    });

    expect(link).toMatchObject({
      relationship: "candidate_related",
      relationshipStanding: "candidate",
      causalStanding: "not_inferred",
    });
    expect(link?.unknowns.join(" ")).toContain("not a signed Atlas event receipt");
  });
});
