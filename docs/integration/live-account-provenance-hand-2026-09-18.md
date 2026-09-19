# Live Account Provenance Hand — implementation record

**Date:** 2026-09-18  
**Branch:** `feature/live-account-provenance-hand`  
**Intent:** preserve each completed user/assistant/tool/system conversation turn as a first-class provenance event as close to source time as the source surface permits.

## System Architect gate

### What does it own?

Only the **custody boundary for one completed conversation turn**:

- exact raw text bytes;
- opaque source account / conversation / message references;
- source role;
- source event time when the source actually exposes one;
- observation/capture time;
- predecessor reference when known;
- SHA-256 content identity;
- custody-object path;
- one idempotent Atlas event receipt.

It does **not** own conversation meaning, memory summaries, semantic interpretation, identity doctrine, OpenAI account state, or the canonical ChatGPT conversation store.

### What does it know?

Only what an authorised source adapter supplies plus the result of Atlas custody:

- opaque source references;
- exact completed message bytes;
- role;
- timing standing;
- predecessor relation;
- content hash;
- private custody location;
- event emission receipt.

### What events does it emit?

`self_provenance.chat_turn_captured`

The event contains custody/provenance metadata and predecessor identity. The raw message text stays in the private raw custody zone and is not duplicated into the event payload.

### What relationships does it maintain?

`conversation -> turn -> predecessor turn`

The source message reference remains the source identity. Atlas does not invent a missing predecessor.

## Existing architecture extended

This pass deliberately extends, rather than duplicates:

- `src/modules/provenance-intake` for custody;
- `src/witness/protocol/hash` for SHA-256;
- the private Cloud Storage `raw` zone for source bytes;
- `system_events` through `adminEmitEvents` for the event spine;
- the Steward known-event registry for event-name discovery.

No new database table, event store, registry or parallel provenance system is introduced.

## Implemented

- `AtlasChatTurnCapture/v0` pure capture contract.
- Stable dedup key over source identity plus exact content hash.
- Explicit distinction between source event time and observation/capture time.
- Explicit predecessor absence instead of inferred linear continuity.
- Server-side raw custody writer with SHA-256.
- One `self_provenance.chat_turn_captured` event per accepted turn.
- Authenticated server-to-server hook:
  `POST /api/public/hooks/chatgpt-provenance`.
- Focused pure-contract tests.

## Critical operational absence

**Atlas now has a receiver, but this repository does not possess a native ChatGPT-account event hook.**

The current ChatGPT conversation surface does not automatically call Atlas merely because this endpoint exists. A separately authorised source bridge must deliver each completed turn to the hook.

Therefore the truthful state is:

- Atlas capture contract: **implemented on this branch**;
- Atlas receiver endpoint: **implemented on this branch**;
- account-wide ChatGPT automatic delivery: **unobserved / not connected**;
- claim that every future ChatGPT message is already being captured automatically: **false until a source bridge is evidenced**.

This absence must remain visible. A receiver without a source hook is not end-to-end capture.

## Required source-bridge behavior

An eventual source bridge must:

1. receive or observe a completed source turn;
2. preserve exact text without summarising;
3. carry an opaque account ref, conversation ref and stable message ref;
4. carry source event time only if the source actually exposes it;
5. carry the immediate predecessor ref only when known;
6. POST the turn once to the authenticated Atlas hook using a registered Atlas Gateway client with an active `observe:continuity.chat_turn` capability;
7. retry safely using the same source identity;
8. never silently drop a failed delivery;
9. surface backlog / last-success / last-failure as heartbeat state;
10. never treat successful transport as proof that the message claims are true.

## Security boundary

The hook is authenticated and authorized by the existing Atlas Gateway. The source bridge must use a Gateway bearer token belonging to an active client with an active `observe:continuity.chat_turn` capability. Gateway tokens are stored hashed, may expire or be revoked, and requests are audited through the existing `gateway_requests` / `gateway.*` event path. No route-local shared secret or `x-provenance-secret` bypass is permitted.

## Next integration event

The next real state transition is **source bridge connected and first live turn receipted**. Until then this is a built receiver with a typed missing source connection, not a live account-wide capture claim.
