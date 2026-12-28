// Atlas Google Workspace connector boundary v0.1.
// Provider-neutral seam for Google Drive, Docs and Gmail.
// This declares connector identity/capability requirements only.
// OAuth tokens, provider credentials and runtime transport remain outside
// this module and must be supplied by an authorised connector gateway.

export const GOOGLE_WORKSPACE_CONNECTOR_VERSION = "v0.1" as const;

export type GoogleWorkspaceConnectorId =
  | "google_drive"
  | "google_docs"
  | "google_mail";

export type GoogleWorkspaceCapability =
  | "metadata_read"
  | "content_read"
  | "content_write"
  | "message_send";

export interface GoogleWorkspaceConnector {
  id: GoogleWorkspaceConnectorId;
  displayName: string;
  apiFamily: "drive" | "docs" | "gmail";
  capabilities: readonly GoogleWorkspaceCapability[];
  oauthScopes: readonly string[];
  endpoint: string;
  credentialBoundary: "external_gateway";
}

export const GOOGLE_WORKSPACE_CONNECTORS: readonly GoogleWorkspaceConnector[] = [
  {
    id: "google_drive",
    displayName: "Google Drive",
    apiFamily: "drive",
    capabilities: ["metadata_read", "content_read"],
    oauthScopes: [
      "https://www.googleapis.com/auth/drive.metadata.readonly",
      "https://www.googleapis.com/auth/drive.readonly",
    ],
    endpoint: "https://www.googleapis.com/drive/v3",
    credentialBoundary: "external_gateway",
  },
  {
    id: "google_docs",
    displayName: "Google Docs",
    apiFamily: "docs",
    capabilities: ["metadata_read", "content_read", "content_write"],
    oauthScopes: [
      "https://www.googleapis.com/auth/documents.readonly",
      "https://www.googleapis.com/auth/documents",
    ],
    endpoint: "https://docs.googleapis.com/v1",
    credentialBoundary: "external_gateway",
  },
  {
    id: "google_mail",
    displayName: "Gmail",
    apiFamily: "gmail",
    capabilities: ["metadata_read", "content_read", "message_send"],
    oauthScopes: [
      "https://www.googleapis.com/auth/gmail.metadata",
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/gmail.send",
    ],
    endpoint: "https://gmail.googleapis.com/gmail/v1",
    credentialBoundary: "external_gateway",
  },
] as const;

export function getGoogleWorkspaceConnector(
  id: GoogleWorkspaceConnectorId,
): GoogleWorkspaceConnector {
  const connector = GOOGLE_WORKSPACE_CONNECTORS.find((candidate) => candidate.id === id);
  if (!connector) {
    throw new Error(`Unknown Google Workspace connector: ${id}`);
  }
  return connector;
}

/**
 * Google Workspace operations are intentionally not executed here.
 *
 * Runtime adapters may consume this declaration through an authorised
 * connector gateway, such as the workspace's Lovable Google connectors:
 *   google_drive
 *   google_docs
 *   google_mail
 *
 * Atlas does not store OAuth tokens, refresh tokens or client secrets in
 * this module. Connector authentication remains a deployment concern.
 */
