# Atlas operational runbook

Status: readiness baseline. Replace placeholders with measured production facts as operations mature.

## Incident classes

- SEV-1: loss of authority integrity, data exposure, destructive corruption, or broad service unavailability.
- SEV-2: major capability unavailable or contract boundary broken with bounded blast radius.
- SEV-3: degraded or incorrect non-critical behavior with a safe workaround.

## First response

1. Stop widening the incident.
2. Identify the affected release/commit and boundary.
3. Preserve logs, receipts, timestamps, and relevant external evidence.
4. Prefer disabling the affected capability or rolling back to the last known-good release.
5. Never delete contradictory evidence during recovery.
6. Record what is known, unknown, and merely suspected.

## Recovery

- verify the restored state with the same gate that should have caught the failure;
- confirm migrations/data transitions are safe before reversal;
- create a follow-up issue or PR for permanent remediation;
- write a short post-incident record for SEV-1/SEV-2 events.

## Ownership

Until a formal on-call rotation exists, the repository owner is the escalation point. This is a staffing limitation, not evidence of redundant operational coverage.
