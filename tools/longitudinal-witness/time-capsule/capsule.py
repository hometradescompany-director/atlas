#!/usr/bin/env python3
"""Atlas Millennium Capsule v1: offline, dependency-free, explicit file recovery."""
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
import shutil

VERSION = "atlas-millennium-capsule/1"
DATA = 4
VOLUMES = 5
BLOCK = 1024 * 1024

def sha(data):
    return hashlib.sha256(data).hexdigest()

def xor_blocks(blocks):
    value = 0
    for block in blocks:
        value ^= int.from_bytes(block, "big")
    return value.to_bytes(BLOCK, "big")

def shard_path(root, volume, stripe):
    return root / f"volume-{volume}" / f"stripe-{stripe:08d}.bin"

def canonical(value):
    return (json.dumps(value, ensure_ascii=True, sort_keys=True, separators=(",", ":")) + "\n").encode("ascii")

def pack(source, root, source_ref="unspecified"):
    source, root = Path(source), Path(root)
    if not source.is_file() or source.is_symlink():
        raise ValueError("Select one regular, reviewed input file; no automatic directory crawl.")
    if root.exists():
        raise FileExistsError("Capsule destination already exists")
    if source.resolve().is_relative_to(root.resolve()):
        raise ValueError("Source cannot be inside capsule destination")
    root.mkdir()
    for v in range(VOLUMES):
        (root / f"volume-{v}").mkdir()
    stripes, digest, size = [], hashlib.sha256(), 0
    with source.open("rb") as stream:
        while True:
            raw = [stream.read(BLOCK) for _ in range(DATA)]
            if not any(raw):
                break
            for part in raw:
                digest.update(part)
                size += len(part)
            blocks = [part.ljust(BLOCK, b"\0") for part in raw]
            blocks.append(xor_blocks(blocks))
            stripe = len(stripes)
            for v, block in enumerate(blocks):
                shard_path(root, v, stripe).write_bytes(block)
            stripes.append([sha(b) for b in blocks])
    manifest = {
        "format": VERSION, "data_shards": DATA, "volumes": VOLUMES,
        "block_bytes": BLOCK, "source_bytes": size, "source_sha256": digest.hexdigest(),
        "source_ref": source_ref, "created_at": datetime.now(timezone.utc).isoformat(),
        "stripes": stripes, "standing": "local_custody_only",
    }
    raw_manifest = canonical(manifest)
    here = Path(__file__).resolve().parent
    for v in range(VOLUMES):
        folder = root / f"volume-{v}"
        (folder / "manifest.json").write_bytes(raw_manifest)
        shutil.copyfile(here / "capsule.py", folder / "capsule.py")
        shutil.copyfile(here / "README.md", folder / "README.md")
    return {"format": VERSION, "manifest_sha256": sha(raw_manifest),
            "source_sha256": digest.hexdigest(), "source_bytes": size,
            "stripes": len(stripes), "standing": "local_custody_only"}

def valid_hex(value):
    return isinstance(value, str) and len(value) == 64 and all(c in "0123456789abcdef" for c in value)

def manifest_at(root, expected=None):
    if expected is not None and not valid_hex(expected):
        raise ValueError("Expected manifest digest must be lowercase SHA-256")
    copies = []
    for v in range(VOLUMES):
        path = root / f"volume-{v}" / "manifest.json"
        if path.is_file():
            try:
                raw = path.read_bytes()
                m = json.loads(raw)
                if expected is None or sha(raw) == expected:
                    copies.append((raw, m))
            except (OSError, ValueError):
                continue
    if not copies:
        raise ValueError("NOT_LOCATED: no readable matching manifest")
    if any(raw != copies[0][0] for raw, _ in copies):
        raise ValueError("STATUS_UNKNOWN: conflicting manifests; provide independently retained digest")
    raw, m = copies[0]
    if not isinstance(m, dict) or (m.get("format"), m.get("data_shards"), m.get("volumes"), m.get("block_bytes")) != (VERSION, DATA, VOLUMES, BLOCK):
        raise ValueError("Unsupported manifest layout")
    size, stripes = m.get("source_bytes"), m.get("stripes")
    if type(size) is not int or size < 0 or not isinstance(stripes, list) or len(stripes) != (size + DATA * BLOCK - 1) // (DATA * BLOCK):
        raise ValueError("Invalid source length or stripe count")
    if not valid_hex(m.get("source_sha256")) or any(not isinstance(s, list) or len(s) != VOLUMES or not all(valid_hex(h) for h in s) for s in stripes):
        raise ValueError("Invalid shard digests")
    return m, sha(raw)

def reconstruct(root, output=None, expected=None):
    root = Path(root)
    manifest, md = manifest_at(root, expected)
    digest, remaining, defects = hashlib.sha256(), manifest["source_bytes"], []
    stream = None
    created = False
    try:
        if output is not None:
            output = Path(output)
            if output.resolve().is_relative_to(root.resolve()):
                raise ValueError("Recovery destination must be outside the capsule")
            stream = output.open("xb")
            created = True
        for i, hashes in enumerate(manifest["stripes"]):
            blocks = []
            for v, h in enumerate(hashes):
                try:
                    with shard_path(root, v, i).open("rb") as f:
                        b = f.read(BLOCK + 1)
                    good = len(b) == BLOCK and sha(b) == h
                    kind = "CORRUPTED"
                except FileNotFoundError:
                    b, good, kind = b"", False, "NOT_LOCATED"
                except OSError:
                    b, good, kind = b"", False, "STATUS_UNKNOWN"
                blocks.append(b if good else None)
                if not good:
                    defects.append({"stripe": i, "volume": v, "absence": kind})
            missing = [v for v, b in enumerate(blocks) if b is None]
            if len(missing) > 1:
                raise ValueError(f"PROVENANCE_LOST: stripe {i} has {len(missing)} unavailable shards")
            if missing:
                v = missing[0]
                recovered = xor_blocks(b for b in blocks if b is not None)
                if sha(recovered) != hashes[v]:
                    raise ValueError(f"CORRUPTED: parity recovery failed at stripe {i}")
                blocks[v] = recovered
            for b in blocks[:DATA]:
                take = b[:min(remaining, BLOCK)]
                remaining -= len(take)
                digest.update(take)
                if stream is not None:
                    stream.write(take)
        if remaining or digest.hexdigest() != manifest["source_sha256"]:
            raise ValueError("CORRUPTED: reconstructed source digest mismatch")
        if stream is not None:
            stream.close()
            stream = None
        return {"format": VERSION, "manifest_sha256": md,
                "source_sha256": digest.hexdigest(), "source_bytes": manifest["source_bytes"],
                "operation": "restore" if output is not None else "verify",
                "verification": "byte_exact", "defects": defects,
                "manifest_anchor": "caller_supplied_digest" if expected else "unanchored_local_manifest",
                "authority": "none_granted", "standing": "local_custody_only"}
    except BaseException:
        if stream is not None:
            stream.close()
        if created:
            output.unlink(missing_ok=True)
        raise

def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="command", required=True)
    create = sub.add_parser("pack")
    create.add_argument("source", type=Path)
    create.add_argument("capsule", type=Path)
    create.add_argument("--source-ref", default="unspecified")
    for name in ("verify", "restore"):
        command = sub.add_parser(name)
        command.add_argument("capsule", type=Path)
        if name == "restore":
            command.add_argument("output", type=Path)
        command.add_argument("--manifest-sha256")
    a = p.parse_args()
    try:
        result = pack(a.source, a.capsule, a.source_ref) if a.command == "pack" else reconstruct(a.capsule, getattr(a, "output", None), a.manifest_sha256)
        print(json.dumps(result, indent=2, sort_keys=True))
    except (OSError, ValueError) as e:
        p.exit(1, f"REFUSED: {e}\n")

if __name__ == "__main__":
    main()
