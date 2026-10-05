import { describe, expect, it } from "vitest";

import {
  GOOGLE_WORKSPACE_CONNECTORS,
  getGoogleWorkspaceConnector,
  GOOGLE_WORKSPACE_CONNECTOR_VERSION,
} from "../google-workspace";

describe("Google Workspace connector boundary", () => {
  it("declares Drive, Docs and Gmail", () => {
    expect(GOOGLE_WORKSPACE_CONNECTORS.map((connector) => connector.id)).toEqual([
      "google_drive",
      "google_docs",
      "google_mail",
    ]);
  });

  it("keeps provider credentials outside Atlas", () => {
    expect(GOOGLE_WORKSPACE_CONNECTORS.every(
      (connector) => connector.credentialBoundary === "external_gateway",
    )).toBe(true);
  });

  it("keeps the connector version explicit", () => {
    expect(GOOGLE_WORKSPACE_CONNECTOR_VERSION).toBe("v0.1");
  });

  it("resolves a declared connector without network access", () => {
    expect(getGoogleWorkspaceConnector("google_docs").apiFamily).toBe("docs");
    expect(getGoogleWorkspaceConnector("google_mail").capabilities).toContain("message_send");
  });
});
