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

## CI verification triage

Treat CI state as evidence about verification, not automatically as evidence about the code.

- **verification failed**: a runner was allocated, steps executed, and a test/build/control reported failure.
- **verification unavailable**: the provider did not execute the gate far enough to test the change. Examples include no runner allocation, an empty step list, provider outage, exhausted quota, or permission/billing refusal.
- **verification pending**: execution has not reached a terminal state.

When a required gate is unavailable:

1. Preserve the workflow run ID, job ID, timestamps, runner allocation, and step count.
2. Compare at least one unrelated change when practical. The same pre-execution signature across unrelated PRs is evidence of shared CI infrastructure failure, not proof of a shared code defect.
3. Do not guess the provider-side root cause from the symptom alone.
4. Do not spam reruns when the failure is clearly pre-execution; first restore the execution path.
5. Keep the PR unmerged until required verification can actually execute and pass.

An unavailable gate is a typed absence of verification. It blocks release/merge where the gate is required, but it must not be reported as a failed test suite.

## Recovery

- verify the restored state with the same gate that should have caught the failure;
- confirm migrations/data transitions are safe before reversal;
- create a follow-up issue or PR for permanent remediation;
- write a short post-incident record for SEV-1/SEV-2 events.

## Ownership

Until a formal on-call rotation exists, the repository owner is the escalation point. This is a staffing limitation, not evidence of redundant operational coverage.
