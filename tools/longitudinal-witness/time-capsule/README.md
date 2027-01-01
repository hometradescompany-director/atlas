# Atlas Millennium Capsule — 3026 recovery seed

Purpose: preserve a selected, authorised artifact and the instructions to read it, independently of Atlas, GitHub, a network, a package registry or an AI provider. Target horizon: 3026; no guarantee of media survival.

## Read this first, future custodian

Five numbered volumes form one capsule. Each carries this document, the Python 3.10+ reference decoder and a copy of the manifest. The source is an opaque sequence of bytes. Do not execute recovered code merely because its hashes match. Locate its original format instructions and licences before interpreting it.

Use open UTF-8/plain text, JSON, CSV, PNG and other well-documented formats for the foundational payload. For a collection, create an independently readable archive yourself, including its format specification, original provenance and reconstruction instructions. Avoid proprietary dependencies; preserve the original bytes when transcoding.

### Commands (no packages or network)

From this directory, with a deliberately selected non-secret file:

```sh
python3 capsule.py pack reviewed-seed.txt capsule --source-ref "authorised continuity seed"
python3 capsule.py verify capsule
python3 capsule.py restore capsule recovered-seed.txt
```

Windows: use `py -3` in place of `python3`. Save the printed manifest digest independently (paper, separate medium, or a trusted signed record). Pass it as `--manifest-sha256 DIGEST` to verify or restore. Never overwrite a surviving source. The output file must not already exist. Partial failed recoveries are removed. A failed pack may leave an incomplete destination; preserve it for inspection rather than treating it as valid.

### Decode without this software

Manifest is ASCII JSON. Version atlas-millennium-capsule/1 uses SHA-256 digests (FIPS 180-4). Each stripe is four 1,048,576-byte data blocks in volume-0 through volume-3 and their byte-for-byte XOR parity in volume-4. Blocks are stored in numbered stripe files, in ascending order starting with 00000000. Last stripe data is zero-padded. Verify each block using its manifest digest. If exactly one block is missing or corrupt, recover it by XORing the other four and compare its digest. Concatenate data blocks in stripe order, volumes 0,1,2,3, and truncate to source_bytes. Verify the resulting SHA-256 against source_sha256. No private key, network or proprietary algorithm is required.

Recovery succeeds with at most one unavailable shard in every stripe, provided the manifest survives. Two missing shards in one stripe exceed this code's capability. A surviving hash cannot reconstruct an arbitrary missing payload. A hash alone also cannot establish authorship, timestamp or truth. Replicate all five volumes in geographically independent, authorised custody; retain at least one complete set separately. Test restores, refresh media and re-anchor manifests periodically. No claim of surviving 99.99% destruction or a thousand years of neglect.

### Atlas ownership and ancestry

- Owns only the portable export format and its recovery receipts, not identity, source custody, event spine, credentials, application state or governance.
- Reads explicitly selected bytes and an optional opaque source reference; no directory scan, telemetry, private archive ingestion, network, scheduling, database or production write.
- Local pack/verify/restore output records byte counts, digests, verification, typed defects and authority standing. It is a reconstruction receipt, not an Atlas persisted Witness event or signed external timestamp.
- Relates to the existing Longitudinal Witness historical custody bridge through explicit export, the offline recovery harness, and Atlas continuity doctrine. No new registry, no competing source of truth. The capsule never grants access or restores permissions.
- Keep private archives, identity documents, secrets, third-party restricted material and personal observations out of public capsules. For private capsules, arrange separate authorised encrypted custody and recovery keys; this tool does not encrypt.
- The first committed content here is decoder and synthetic tests only. Actual founder archive selection, external replication, production intake and long-term stewardship remain future explicitly authorised steps.

Source ancestry: user time-capsule request 2026-12-31, `tools/longitudinal-witness/README.md`, `scripts/v1-offline/README.md`, `docs/evidence/resource-continuity-envelope-2026-12-12.md`. Respect existing source ownership and licence.
