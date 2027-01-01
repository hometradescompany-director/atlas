# Commercial communications commissioning — 2 January 2027

## Ancestry and ownership

GitHub main observed at `8379e22a6e82ada85d92da05a178bcb6ee950547`.
Atlas Project's observed Lovable editor revision
`c07110fccb98165bb813c36126ee94d5790c4845` is the exact main HEAD of
[onsite-hero-app](https://github.com/hometradescompany-director/onsite-hero-app),
not this repository. That commit merged the native Gmail client in PR #55.
The two GitHub repositories must remain independent. Port this change to
onsite-hero-app rather than transplanting or overwriting its history.
A later Lovable edit `e8aaa2d425db86ad95354984b1d1779b88fe5575` was listed
as "Added commercial workflows"; its GitHub commit is unavailable (422)
and must be preserved separately until its source diff is reconciled.

Existing owners (not duplicated):

- Communications registry, its customer timeline, and the current communications route.
- Lovable's `communications/email-intake` and `/more/email-intake`: mailbox proof,
  read-only review, on-demand text, classifications, explicit reply preparation,
  signed confirmation and existing event-spine send claim. GitHub #358 is a
  separate open email-event-routing correction, not merged by this patch.
- Gateway and the canonical `atlas-message-envelope/v1`. Lovable has a newer
  message ledger and message-receipt handlers. Do not replace them with a second
  receipt projection or in-memory replay protection.
- Existing Steward/Witness event spine and commercial ledger (#175).

Owns: the provider-facing translation and human-facing communications window,
not a new registry or provider record store.
Knows: the provisioned connection and pinned organisation/project/principal,
and explicit provider lifecycle status.
Events: this read-only slice emits no new event types or misleading receipts.
When dispatch is commissioned, claims and independently attested delivery/outcome
receipts must reuse the existing durable event spine.
Relationships: the organisation, provider project, campaign/message identities
and existing opaque source receipts; no copied external CRM or mailbox database.

## What this branch changes

The Communications screen has a manual campaign lookup for Explee and Brevo,
Apollo and Telnyx account preflight, direct mail application launchers, and a
bounded Outlook inbox/detail canary using Microsoft Graph. Nothing is fetched
until the owner/admin chooses an action. Authorization verifies the active
organisation against a runtime-pinned organisation before a provider call.
Bodies are text, returned on demand, not persisted. All provider URLs are
code-fixed; redirects are refused and responses bounded. No credentials are
returned in browser responses.

The Explee transport contains a start request that checks the pinned project,
reviewed status and campaign budget and requires a trusted durable claim for
the exact intent. The Telnyx SMS transport likewise requires a claim for the
exact sender, recipient, content and operation identity. Neither write has a
route or UI binding. There is no automatic retry or cross-provider failover.
A dropped write response is unknown, not successful or failed delivery.

The JSON-RPC framing accepts one bounded, correlated
`atlas.message.submit` invocation, preserving the exact canonical serialized
message bytes and delegating admission to the existing ledger. It is not a new
network endpoint or an authentication/replay authority. SSE/WebSocket/NATS
delivery, if later required, must carry the same envelope and receipt contract.

## Commission in this order

1. Reconcile the exact onsite-hero-app and Lovable ancestries; preserve the newer
   mailbox and ledger code and the existing safety/consent policy. Do not
   overwrite the editor with GitHub main. Review this draft, run full CI,
   and validate the final merged preview in a controlled environment.
2. Pin the active Atlas organisation using `ATLAS_COMMERCIAL_ORG_ID`. Only
   owner/admin in that organisation may read from these account connections.
3. After the owner funds Explee, locally provision `EXPLEE_API_KEY` and the
   verified actual campaign project ID as `EXPLEE_PROJECT_ID` via the protected
   secret manager. An export project ID is not proof of campaign ownership.
   The documented API can return payment-required even for read operations.
   Make one manual read; verify returned project and campaign, record receipt.
4. Optional alternatives: scoped `APOLLO_API_KEY` for authentication
   preflight only; `BREVO_API_KEY` for campaign lookup; `TELNYX_API_KEY` for
   account preflight. Verify account ownership separately before commissioning.
   Telnyx SMS transport is not voice, MMS, inbound webhooks or WhatsApp parity.
5. Outlook canary only: temporarily inject a delegated access token with
   minimal User.Read/Mail.Read access as `ATLAS_OUTLOOK_CANARY_ACCESS_TOKEN`
   and the independently verified Microsoft account object ID as
   `ATLAS_OUTLOOK_PRINCIPAL_ID`. Never put either token or provider key in
   source code, browser storage, or logs. Delete the canary token after the
   acceptance test. Production must replace this supplier with the managed
   delegated OAuth connection and refresh lifecycle, with consent and role
   checks unchanged. Read twenty messages and open selected text on demand.
   The existing Gmail native reader/reply UI must be promoted from the
   newer live ancestry, not recreated here.
6. Before Explee dispatch: display target audience, copy, reviewed consent/
   suppression basis, approved project-wide and campaign budgets, and
   current provider settings including autopilot. Bind a short-lived owner
   confirmation to a durable claim and trusted project/campaign refs. Review
   the provider's automatic sending and approval behavior. Never turn on
   autopilot implicitly, retry an ambiguous start, or submit real recipients
   in automated tests. Provide a verified stop control and view delivery,
   replies and spend from provider evidence; only then authorize one canary.
7. Before Telnyx send: verify registered sender and recipient authorization,
   then use the same durable claim/evidence mechanism. A successful provider
   request is not delivery; signed delivery webhooks belong in the existing
   communications ingress. Keep Twilio as a distinct provider.
8. Bind RPC framing behind the existing authenticated gateway and durable
   receipt ledger. Confirm a replay after restart is refused with the same
   receipt, not another dispatch. Do not expose an unauthenticated RPC route.

## Evidence and boundaries

Local tests: 11 synthetic checks, using Node 24 and the same assertions as
the added Vitest tests (temporary runner-import adaptation only). No provider
API requests, credentials, paid operations, outbound messages, live database
writes, runtime promotion, or privilege changes. Full TypeScript, lint,
Vitest and build checks require repository CI. No Witness-spine receipt is
claimed for a simulated provider result.

Provider references:

- https://api.explee.com/public/api/docs
- https://explee.com/agents/api
- https://developers.brevo.com/reference/get-email-campaigns
- https://docs.apollo.io/docs/test-api-key
- https://developers.telnyx.com/docs/messaging/messages/send-message
- https://learn.microsoft.com/graph/api/user-list-messages
- https://learn.microsoft.com/graph/api/message-get
