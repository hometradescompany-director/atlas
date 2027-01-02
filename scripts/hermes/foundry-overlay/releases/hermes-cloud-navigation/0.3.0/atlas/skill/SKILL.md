---
name: hermes-cloud-navigation
description: Map cloud CLI intentions to scoped upstream references and teach DNS, networking, storage, databases and serverless across Cloudflare, Google Cloud, Azure and AWS. Use for local planning, inspection preflight and education.
---

# Hermes cloud navigation

## Hard rules
Never equate unlike cloud resources or claim complete inventory from a partial response. Preserve native CLI ownership, commands, source URLs and scope. This release teaches and plans only; do not install, authenticate, invoke, deploy or query live cloud services. No credentials or account data in receipts.

## Decision order
1. Determine provider, intent, intended scope and authority without collecting secrets.
2. Select the stable artifact from references/cloud-artifacts.json and inspect the upstream reference and boundary.
3. Offer the relevant lens (quick, teach, systems, agent). Show the exact native command as a reference, not an execution instruction.
4. If the user requests live commissioning, stop at the boundary of this skill and refer to an explicitly approved scoped Steward workflow.
5. Retain artifact identity and digest in any local plan receipt. Distinguish a plan from a result.

## Dependencies
Python Atlas CLI for local plan receipts if available; no cloud credentials or provider CLI needed for education. Source URLs are official documentation, not cloud account evidence.

## Worked example
For a learner who wants to understand storage, compare Cloudflare R2 buckets with Google Cloud Storage buckets, Azure storage accounts and AWS S3 general-purpose buckets. Explain their different account/project/subscription scopes. Select the teaching lens and ask which scope limits the result. Record a plan only; don't contact cloud services.

## Pressure test
If Azure storage accounts and S3 buckets appear to be the same entity, identify the difference in resource hierarchy before comparing inventories. If a Worker version is listed, do not infer that it receives traffic.

## Stop conditions
Stop if provider, scope or authority cannot be established. Stop on requests for live API calls, credentials, writes or billing changes. A missing CLI is unavailable, not successful. Never present this derived procedure as Atlas doctrine.
