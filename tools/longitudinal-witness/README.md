# Atlas Longitudinal Witness — historical source bridge v0.1

Private, local-first custody and chronological inspection for exported ChatGPT
conversations. This is a source-side archive for the existing
`AtlasChatTurnCapture/v0` contract in
`src/modules/provenance-intake/chat-turn.ts`, not a replacement for Atlas's
event spine or the existing server-to-server receiver.

## Start (Windows)

Requires Python 3.10+ (no packages, account keys, cloud fees or services).

```powershell
py -3 witness.py --archive "$HOME\.atlas-witness" init
py -3 witness.py --archive "$HOME\.atlas-witness" import-export "C:\path\to\export.zip" --account personal
py -3 witness.py --archive "$HOME\.atlas-witness" verify
py -3 witness.py --archive "$HOME\.atlas-witness" serve
```

Open http://127.0.0.1:8765. Stop with Ctrl+C. Linux/macOS: use
`python3` and a path such as `"$HOME/.atlas-witness"`.
If a private starter-records JSONL accompanies this tool, import it via
`import-notes starter-records.jsonl`; it is not an official export.

## Source custody and evidence

- `import-export` accepts a conversations JSON array or a ZIP containing
  conversations.json / numbered conversations-001.json or conversations_001.json
  members. The input bytes are preserved in content-addressed private objects.
  ZIP files are read without extracting paths. Other files in the archive
  remain in the original ZIP; this version does not extract attachment bytes.
- Parsing is streaming per conversation, retaining all mapping message nodes,
  including alternate branches. A very large individual conversation can still
  need significant memory. Store one snapshot per distinct source hash.
- Stable native IDs, source times, parent message IDs when directly present,
  raw node JSON and source locators are retained. Missing source times remain
  null. Displayed text for mixed-content parts is a projection, not a byte-exact
  full message. Raw export bytes remain authoritative.
- Re-importing the same source and account is idempotent. A new export snapshot
  retains separate record versions even when some messages overlap, rather than
  silently discarding conflicting observations. Partial imports are marked and
  can be rerun; committed conversations are not duplicated in that snapshot.
- `import-notes` accepts JSON Lines with standing, title, text, optional role,
  occurred_at (ISO-8601 time with zone), opaque refs, and arbitrary additional
  provenance metadata. Allowed standing: observed_excerpt, derived_record,
  gap, annotation. This route cannot mark notes as native messages.
- Local append-only triggers prevent ordinary edits; each record contains an
  SHA-256 receipt chained to the preceding record. `verify` checks object
  hashes and the record chain. Retain a dated head externally if independent
  integrity anchoring is required; this is not immutable against an operator
  with complete disk access, nor a digital signature or proof of truth.
- Search by author, evidence standing, UTC dates or text. Unknown dates are
  explicitly undated; sequence is custody order, not inferred history.

## Example workflow

```sh
python3 witness.py import-notes starter-records.jsonl
python3 witness.py search "Heartbeat" --role user --from 2026-08-01 --before 2026-08-08
python3 witness.py search --standing gap
python3 witness.py show RECORD_ID
python3 witness.py annotate corrects "Correction, based on later evidence" --target RECORD_ID
python3 witness.py annotate evidence "Build receipt" --target RECORD_ID --link "https://github.com/owner/repo/commit/..."
python3 witness.py annotate gap "Original messages from August 1–5 not acquired"
python3 witness.py verify
python3 witness.py outbox atlas-turns.jsonl
```

`annotate` appends links rather than editing prior statements. The local viewer
is read-only and binds only to loopback. It intentionally does not expose
archive data, upload a file, load third-party resources, or call model APIs.
It is not a multi-user service. Use OS-account access controls and encrypted
storage or full-disk encryption; archive contents are **not encrypted by this tool**.
Do not place the archive, original exports, or outbox under a Git worktree,
shared/cloud-synced folder, or a public site. Protect backups and keep files
within your owner-only account. Delete local copies only according to your own
retention policy.

## Atlas handoff

`outbox` produces reviewable, private JSON Lines compatible with the current
capture input shape for **eligible native, single-text-part** messages only
(maximum 5 MiB); missing source-native IDs, unsupported roles, multimodal
messages and curated excerpts are deliberately not sent as exact originals.
It deduplicates by source account/conversation/message and text hash. It does
not call the hook, create credentials, or claim a server receipt. A separate
authorized transport must send locally reviewed records to the existing
Atlas receiver, with retries and verified receipts. Keep all secret material
server-side. No deployment/authorization changes are made by this utility.

## Scope and gaps

This implementation can parse supplied export files. It cannot enumerate
consumer ChatGPT accounts, recover absent/deleted provider records, or
subscribe to future turns by itself. Import completion means recognized
arrays in **that supplied file** were processed, never that account-wide
history is complete. It does not assess the truth of claims, prove historical
influence, or adjudicate legal disputes. It does not yet implement encrypted
multi-user storage, a live account source hook, or an automated upload.
Memory/data availability is not inferred from missing records.

## Tests

```sh
cd tools/longitudinal-witness
python3 -m unittest -v
```

For the standalone ZIP, run from the extracted directory containing witness.py.
Synthetic fixtures only; do not commit private starter data or databases.
