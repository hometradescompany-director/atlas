"""Dual-Lineage Observatory v0.1 — offline, read-only reporting, append-only ledger."""
import argparse
import hashlib
import json
from collections import Counter
from datetime import date, datetime, timezone
from pathlib import Path

ZERO = "0" * 64
CLOCKS = {"github_pr": "github_service", "github_ci": "github_service",
          "mailbox": "gmail_internal_date", "wayback_snapshot": "archive_capture",
          "wayback_attempt": "unavailable", "first_party_doc": "author_claim"}
SCOPES = {"github_pr": {"PR existence only"}, "github_ci": {"CI status only"},
          "mailbox": {"sender mailbox record", "mailbox receipt"},
          "wayback_snapshot": {"archived content"}, "wayback_attempt": {"lookup failure"},
          "first_party_doc": {"documented claim only"}}

def canonical(data):
    return json.dumps(data, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()

def digest(data):
    return hashlib.sha256(canonical(data)).hexdigest()

def validate(record):
    required = {"id", "stream", "feature", "kind", "source", "clock", "scope",
                "claimed_at", "witnessed_at", "summary", "metadata", "limitation"}
    if not required <= record.keys():
        raise ValueError("missing fields")
    if record["stream"] not in {"atlas", "openai"}:
        raise ValueError("unknown stream")
    k = record["kind"]
    if k not in CLOCKS or record["clock"] != CLOCKS[k] or record["scope"] not in SCOPES[k]:
        raise ValueError("invalid source clock/scope")
    if not isinstance(record["metadata"], dict):
        raise ValueError("metadata must be object")
    for field in ("id", "feature", "source", "summary", "limitation"):
        if not isinstance(record[field], str) or not record[field].strip():
            raise ValueError("blank field")
    if record["claimed_at"] is not None:
        date.fromisoformat(record["claimed_at"])
    witness = record["witnessed_at"]
    if witness is not None:
        if k in {"first_party_doc", "wayback_attempt"}:
            raise ValueError("unwitnessed source cannot supply independent date")
        if not isinstance(witness, str) or not witness.endswith("Z"):
            raise ValueError("witness must be UTC instant")
        datetime.fromisoformat(witness.replace("Z", "+00:00"))
        meta = record["metadata"]
        if k == "github_pr" and meta.get("created_at") != witness:
            raise ValueError("PR clock mismatch")
        if k == "github_ci" and meta.get("service_timestamp") != witness:
            raise ValueError("CI service time missing")
        if k == "mailbox":
            if datetime.fromtimestamp(int(meta["internal_date"])/1000, tz=timezone.utc) != datetime.fromisoformat(witness.replace("Z","+00:00")):
                raise ValueError("mail clock mismatch")
        if k == "wayback_snapshot":
            if (meta.get("capture_at") != witness or not str(meta.get("capture_url","")).startswith("https://web.archive.org/web/")
                or len(str(meta.get("content_sha256",""))) != 64):
                raise ValueError("snapshot requires archive capture and content digest")
    elif k == "wayback_snapshot":
        raise ValueError("snapshot missing capture clock")
    if k == "wayback_attempt" and record["metadata"].get("status") != "unavailable":
        raise ValueError("attempt must explicitly record unavailability")
    # Explicit correction is an additional event, never an overwrite.
    if "supersedes" in record and not isinstance(record["supersedes"], str):
        raise ValueError("invalid correction link")

def verify(entries, expected_head=None):
    prev = ZERO
    known = {}
    for seq, entry in enumerate(entries, 1):
        record = entry["record"]
        validate(record)
        if record["id"] in known:
            raise ValueError("duplicate record")
        prior = record.get("supersedes")
        if prior is not None and (prior not in known or known[prior]["stream"] != record["stream"]):
            raise ValueError("invalid correction reference")
        payload = {"sequence": seq, "previous": prev, "record": record}
        if entry != {**payload, "sha256": digest(payload)}:
            raise ValueError("chain verification failed")
        prev = entry["sha256"]
        known[record["id"]] = record
    if expected_head is not None and prev != expected_head:
        raise ValueError("external head mismatch")
    return prev

def append(entries, records):
    prev = verify(entries)
    result = list(entries)
    for record in records:
        payload = {"sequence": len(result)+1, "previous": prev, "record": record}
        prev = digest(payload)
        result.append({**payload, "sha256": prev})
    verify(result)
    return result

def report(entries):
    head = verify(entries)
    records = [e["record"] for e in entries]
    superseded = {r["supersedes"] for r in records if "supersedes" in r}
    active = [r for r in records if r["id"] not in superseded]
    output = {"head": head, "historical_records": len(records), "active_records": len(active), "streams": {}, "features": {}}
    for stream in ("atlas", "openai"):
        rows = [r for r in active if r["stream"] == stream]
        output["streams"][stream] = {"records": len(rows), "witnessed_dates": sum(r["witnessed_at"] is not None for r in rows),
                                      "source_kinds": dict(Counter(r["kind"] for r in rows))}
    for feature in sorted({r["feature"] for r in active}):
        f = {}
        for stream in ("atlas", "openai"):
            rows = [r for r in active if r["feature"] == feature and r["stream"] == stream]
            f[stream] = [{"id": r["id"], "kind": r["kind"], "scope": r["scope"],
                          "witnessed_at": r["witnessed_at"], "claimed_at": r["claimed_at"],
                          "summary": r["summary"]} for r in rows]
        # Never compare a PR clock to a release clock or equate shared labels with homology.
        f["comparable_clock_intervals"] = []
        for a in f["atlas"]:
            for b in f["openai"]:
                if a["kind"] == b["kind"] and a["scope"] == b["scope"] and a["witnessed_at"] and b["witnessed_at"]:
                    delta = datetime.fromisoformat(b["witnessed_at"].replace("Z", "+00:00")) - datetime.fromisoformat(a["witnessed_at"].replace("Z", "+00:00"))
                    f["comparable_clock_intervals"].append({"atlas_id":a["id"],"openai_id":b["id"],"openai_minus_atlas_seconds":int(delta.total_seconds()),"scope":a["scope"],"warning":"Source-event interval only; not feature priority."})
        f["finding"] = "Candidate comparison only; no transmission or implementation priority inferred."
        output["features"][feature] = f
    return output

def read(path):
    return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("ledger", type=Path)
    sub = parser.add_subparsers(dest="command", required=True)
    add = sub.add_parser("append"); add.add_argument("records", type=Path)
    ver = sub.add_parser("verify"); ver.add_argument("--expected-head")
    sub.add_parser("report")
    args = parser.parse_args()
    existing = read(args.ledger) if args.ledger.exists() else []
    if args.command == "append":
        records = json.loads(args.records.read_text())
        result = append(existing, records)
        # One writer at a time. Existing bytes are never rewritten.
        with args.ledger.open("a", encoding="utf-8") as out:
            for e in result[len(existing):]:
                out.write(canonical(e).decode()+"\n")
        print(verify(read(args.ledger)))
    elif args.command == "verify":
        print(verify(existing, args.expected_head))
    else:
        print(json.dumps(report(existing), ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
