# Dual-Lineage Observatory v0.1

Research-only registry for Atlas and OpenAI. Same clock and evidence rules for both, no production authority, no attribution verdict. Initial collection 2026-12-14 (UTC). The unit of evidence is an event, not a feature name.

## Run
From this directory with Python 3.10+:
```sh
python3 -m unittest -v
python3 observatory.py ledger.jsonl verify --expected-head 39581ed598d4b36192bf6219a5862aba7477c1bb05d9a467d3f53e17030e9d92
python3 observatory.py ledger.jsonl report
python3 observatory.py ledger.jsonl append new-observations.json
```
The last command is an operator action, where new-observations.json is an array of records matching existing entries. Single writer only. Corrections are appended with a new id and supersedes pointing to an existing same-stream record. The ledger is hash linked, not an external notarization; compare its head to an independently retained anchor to detect rewritten or truncated history. The seed digest above binds this revision only; after an append retain the new head independently. Validation checks shape and clock consistency but does not authenticate external sources automatically.

## Evidence policy
- Gmail internalDate: mailbox event, not the sender Date header. Outgoing mail is not evidence of recipient access. No correspondence body, mailbox account identifiers, or private addresses committed; owner must re-query the original mailbox to verify.
- GitHub PR created_at: existence of PR number at service event; current head/body may be later. Merge time separately recorded; use archived patch or contemporaneous CI artifact to bind historical bytes.
- GitHub CI: run linked to queried SHA; status is not test coverage. CI timestamp remains null where the connector omits it. Fetch provider run timestamp, job times, artifact digest and test scope in a later receipt.
- Wayback: actual capture URL, UTC capture timestamp and verified captured-content digest required, not merely a requested timestamp. Failed lookup is absence of evidence, not absence of snapshot. No archive captures verified in this slice; availability API inaccessible for both streams. Retry via an authorized archive reader; never replace unavailable with a publication date.
- First-party documents and author-controlled Git clocks: claimed dates only, not independently witnessed historical content. The C18 source has conflicting standing labels; preserve both.
- Functional mapping: compare input/output, state transitions, invariants, test conditions and failure modes. Shared vocabulary alone is insufficient. Track alternative explanations: shared prior art, independent convergence, possible transmission.
- Transmission: separate from chronology. T0 similarity, T1 dated source precedence for the same scoped event, T2 documented possible channel, T3 acknowledgement of specific work, T4 traceable adoption, T5 independent corroboration. No automated promotion to any grade and no attribution conclusion.

## Initial collection
20 repository/public-source records: 9 Atlas / 11 OpenAI. Four PR existence timestamps, three CI run records (undated by this connector), nine first-party claims, four failed archive lookups. Private mailbox observations are excluded from this repository and retained separately by the owner. PR #309 was opened after the stated GPT-6.3 release date. No evidence here establishes content priority or adoption. OpenAI’s Codex Action PR #206 is an earlier adjacent verification/tooling event, not evidence of the same paired-receipt method. Atlas #301 is now merged; #309 and the fork validation PR remain drafts. Source coverage is deliberately limited, not an exhaustive June onward history.

## Forecast register (2026-12-14, prospective)
Evaluate on 2027-01-13, 2027-03-14 and 2027-06-12 UTC. Preserve successes, failures, and unknowns as new observations; do not silently revise predictions. No probability estimates or causal claims.
| Deadline | Atlas candidate | OpenAI candidate | Observable criterion |
|---|---|---|---|
| 30 days | Witness interoperability / execution receipts | Persistent execution recovery | New documented implementation and passing scoped test or public release demonstrating recovery/receipt interoperability respectively |
| 90 days | Federated identity and authority handoffs | Agent delegated authority and orchestration | New independently timestamped record with an explicit delegated authority boundary and documented behavior |
| 180 days | Distributed execution markets | Persistent agent resource management | New documented operational resource accounting or exchange mechanism, not merely naming it |

Review read-only; no recurring schedule, external archiving submission, or release monitoring agent is enabled yet.
