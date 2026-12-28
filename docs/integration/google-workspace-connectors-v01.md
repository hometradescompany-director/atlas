# Google Workspace connectors v0.1

Atlas now declares a single provider-neutral connector boundary for:

- Google Drive
- Google Docs
- Gmail

The implementation is intentionally split from authentication and transport.

## Runtime seam

`Google Workspace connector declaration`
→ authorised connector gateway
→ Google API

The Atlas module records:

- connector identity;
- API family;
- declared capabilities;
- OAuth scope posture;
- provider endpoint;
- credential boundary.

It does **not** store OAuth access tokens, refresh tokens or client secrets.

## Current connector bindings

The Atlas/Lovable workspace currently exposes standard connectors named:

- `google_drive`
- `google_docs`
- `google_mail`

Those connector IDs are recorded as deployment bindings, not as a new Atlas truth store.

## Scope posture

The declaration includes read and write scopes needed by the eventual adapters so that scope escalation is visible in architecture review.

For production OAuth, prefer the narrowest Google scope that satisfies the operation. Google explicitly recommends least-privilege scopes, and Google Docs can use `drive.file` for per-file access. Broad Drive and Gmail access can fall into restricted-scope verification/security-assessment territory.

## Deliberate non-changes

- no OAuth token storage;
- no credential table;
- no second integration registry;
- no automatic mail sending;
- no bulk Drive ingestion;
- no background synchronisation;
- no claim that the connector is already authenticated for every Atlas deployment.

The next implementation slice can bind these declarations to the authorised gateway and add bounded read operations, with writes and Gmail sending kept behind explicit approval.
