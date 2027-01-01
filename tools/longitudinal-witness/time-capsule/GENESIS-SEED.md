# Message to a future custodian — Atlas, 3026

Written 2026-12-31 as an initial reconstruction seed for Atlas. This is a new, human-readable recovery guide, not a complete export of the historical system, nor ratified doctrine. Its origin is the founder's millennium-capsule request. Protect the surviving sources; record uncertainty and preserve consent. No permanent king.

## If everything else is gone

Begin with this document, the manifest and the decoder instructions. Recover the bytes of each independently preserved capsule, compare their digests against any separately held anchors, and inventory the surviving sources. Never confuse integrity with truth, or a missing record with an event that never occurred.

Rebuild the smallest useful system using any available computational medium:

1. **Identity.** Give each distinct subject an opaque stable identifier. Never confuse a designation with authority.
2. **Events.** Append observations and changes as dated records with source, observed time, event time where known, and attribution. Corrections are new events.
3. **Relationships.** Describe typed directed links between subjects and events. Preserve both ends and the evidence for the link; unresolved references remain unresolved.
4. **Evidence.** Retain original bytes and their digests, distinguish annotations and derivatives; include typed absences such as NOT_LOCATED, CORRUPTED and STATUS_UNKNOWN. An assertion is not an observation.
5. **Stewardship.** Permissions and decisions are current, explicit, bounded, reviewable and revocable. Do not resurrect expired operational authority, credentials or private keys from history.
6. **Continuity.** Derive state as a current projection of the surviving events and their relationships. Reconcile conflicts without erasing previous claims. A projection is not a second source of truth.

A minimal implementation can use plain text JSON Lines: one line per event, referencing subject IDs and source object digests, plus a separate content-addressed directory for authorised source bytes. Keep schema versions, byte order and encoding instructions with it. Use a documented cryptographic digest to detect damage. Independent copies and parity protect recoverability. A digest alone does not reconstruct unknown bytes.

The event history and sources are upstream of any reconstructed UI, registry or assistant. Rebuild one verifiable end-to-end interaction first: create a synthetic subject, append an observation, bind its evidence, project state, export, simulate loss, restore, verify, replay without duplicate identity. Record the test outcome and what was not exercised. Extend only after that loop works.

## What to look for when recovering a larger Atlas

Authorised source archives, Git history and parent commits; dependency sources and licences; exact schema/migration ordering; offline recovery runbooks; protocol versions; build and verification receipts; firmware/doctrine and their supersession history; manifest and original device evidence; explicit custody and access decisions. Restore from verified source snapshots into an isolated environment before reconnecting anything to a live service.

A surviving capsule is not permission to disclose its contents, issue certificates, contact systems, or run recovered software. Obtain current authority and inspect the code. If recovery is incomplete, name the loss and preserve the surviving sources. Do not fabricate absent history.

This seed carries reconstruction principles only. It contains no production source, private conversation archive, credentials or deployed infrastructure. Future custodians may expand it with authorised, separately verified artifacts. Preserve this edition rather than silently rewriting it.

And if the meaning of a rubber duck wearing a party hat survives but the rest of the history does not: it was a joke. Enjoy the discovery.
