# Atlas security merge readiness, 2026-10-16

Status: **review evidence only; no merge authorization**. Canonical source remains `main`. No production migrations or deployment authorized.

## Dependency collision

Verified by fetching `package.json` from `main`, PR #220 branch `copilot/patch-proxy-addr-critical-advisory` and PR #221 branch `copilot/upgrade-oauth-dependency` on 2026-10-16:

| Ref | shell-quote | proxy-addr | @modelcontextprotocol/sdk |
| --- | --- | --- | --- |
| main | 1.11.0 | absent | absent |
| #220 | **absent** | 2.0.8 | absent |
| #221 | **absent** | absent | 1.32.1 |

**Invariant:** Keep all existing main overrides, including `shell-quote: 1.11.0`, and add both security pins. Neither branch's package.json is safe to merge unchanged. Do not manually patch lockfiles: use a free, approved runtime to regenerate `bun.lock` and `package-lock.json`, then prove frozen installs and dependency resolution. Inspect security implications of the combined dependency tree.

## Merge gates

1. **#224 P1 approval boundary:** branch commits `0545a7f` and `37e87a3` add pending-only INSERT RLS and negative pgTAP cases. **Not database-tested**. Execute PostgreSQL/Supabase tests including legitimate pending inserts, forged approved inserts, cross-tenant attempts, independent decisions, and concurrent/repeated decisions. No production migration until verified.
2. **#220 / #221 MCP dependencies and OAuth:** reconcile both pins and current main, regenerate lockfiles, test dependency resolution and OAuth origin behind a trusted reverse proxy with hostile Host and X-Forwarded-Host. Current PR #220 non-mergeable, #221 mergeable only mechanically.
3. **#222 Guardian replay:** rebase non-mergeable draft and test authenticated caller/tenant binding for replay receipts.
4. **#223 gateway resource scope:** test missing, mismatched and cross-tenant scopes for every changed public route.
5. **#234 Lovable reconciliation:** hold 99-file change set until migration ownership, Codex document RLS, durable event-before-dispatch and schema validation issues are resolved; preserve provenance.
6. **#236 docs-only economic proposal:** human architecture review; no ledger activation. **#237:** empty child draft, not evidence.

## Zero-budget execution boundary

Use existing GitHub source review and only already-available free runners. No paid Codespaces, Lovable credits, new cloud services, production writes or automatic merges. If tests cannot run, mark them **unverified**, not green.

## Next owner decisions

Approve a single dependency reconciliation PR only after both lockfiles and origin tests pass; approve #224 only after DB/RLS proof. This document does not supersede review threads or grant merge authority.
