# Federated Control Evidence Design

Date: 21 December 2026  
Owner: Endless Technologies / Jarrod Cobb  
Standing: approved implementation design; evidence automation only

## Intent

Turn the existing Atlas ecosystem CI, local-runtime receipts and integration
records into continuously generated, reviewable control evidence. The system
reduces SOC 2 preparation work without claiming that software can certify the
organisation, replace management assertions or act as an auditor.

## Goals

- Give every participating repository one versioned, machine-readable evidence
  manifest owned by that repository.
- Preserve exact repository, commit, workflow, toolchain, test and artifact
  identities rather than converting a green badge into a broad compliance claim.
- Map observed evidence conservatively to the five SOC 2 Trust Services
  Categories: security, availability, confidentiality, processing integrity and
  privacy.
- Keep missing, skipped, expired, inaccessible and manually attested evidence
  distinguishable.
- Let Atlas aggregate repository manifests without receiving broad write access
  or becoming the runtime authority for every repository.
- Run locally under Node/npm or Bun, in WSL, and in GitHub Actions from the same
  deterministic commands.

## Non-goals

- Certification, audit opinions, legal advice, policy approval or management
  attestation.
- Enabling the paused MTP route, changing DNS, deploying Lovable applications,
  provisioning Azure resources or creating credentials.
- Reading secret values. Secret evidence is limited to declared names, configured
  controls and value-free presence/absence where an authorised runtime exposes it.
- Replacing existing test, security, migration, Witness or provenance workflows.
- Centralising private payloads from participating repositories.

## Anti-goals

The system has failed if it reports “SOC 2 compliant,” treats skipped checks as
passes, silently drops unavailable repositories, requires a high-authority
cross-repository token for ordinary operation, or publishes credentials/private
evidence in an artifact.

## Current field

- Atlas has fourteen repository workflows spanning full-suite, security,
  migrations, normalization, provenance, cohesion, cloud and browser evidence.
- Onsite Hero carries the Atlas workflow family plus federation and Android
  evidence.
- Swarm Home Hub has six workflows and a retained NewBook/WSL capability record.
- Skills Foundry has three retained-validation workflows.
- DNS linking is an existing bounded procedure; it is evidence input, not a
  control plane for this system.
- MTP is explicitly paused in current repository evidence and must remain
  reported as paused until separately authorised.
- No existing SOC 2 evidence automation or exact Azure-skill identity was found
  in the indexed default branches.

## Approaches considered

### Atlas-only report

Fastest, but it would confuse Atlas evidence with ecosystem evidence and hide
gaps in Hero, Swarm, Skills Foundry, Lovable and local environments.

### Central cross-repository collector

A single workflow could query every repository, but it would require a broad
token, create a new authority concentration and make private evidence custody
harder to reason about.

### Federated manifests with Atlas aggregation — selected

Each repository produces its own bounded manifest and artifact. Atlas validates
and aggregates received manifests while retaining source ownership, typed
absence and exact provenance. This costs several small adapters but matches the
ecosystem’s existing authority and Witness boundaries.

## Contract

The wire identity is `AtlasControlEvidence/v0.1`.

Each manifest contains:

- `schema`, `repository`, `commit`, `generatedAt`, `generator` and `toolchain`;
- `controls[]`, each with a stable control ID, Trust Services Category,
  description, standing, evidence references and observation time;
- `workflows[]`, with workflow path, trigger classes and observed/configured
  standing kept separate;
- `evidence[]`, with type, source path or URL, SHA-256 digest when locally
  available, collection method and expiry;
- `gaps[]`, with typed reason, affected control, required next evidence and
  owner class;
- `assertions`, fixed to `certificationClaimed: false`,
  `auditorOpinionClaimed: false` and `managementAttestationClaimed: false` for
  generated manifests.

Control IDs are Atlas-owned evidence mappings prefixed `atlas.tsc.*`. They are
not AICPA control identifiers or Common Criteria references. Category values are
exactly `security`, `availability`, `confidentiality`,
`processing_integrity` and `privacy`.

Allowed evidence standings are `observed_pass`, `observed_fail`, `configured`,
`skipped`, `missing`, `inaccessible`, `expired`, `manual_attestation_required`
and `not_applicable`. Aggregation never promotes one standing into another.
Evidence types, gap reasons, owner classes, trigger classes and collection
methods are closed enums defined by the v0.1 contract; unknown values fail
validation.

## Phase 1: Atlas reference producer and validator

Atlas will ship the canonical schema types, strict validator, deterministic
repository-local generator, tests, CLI scripts and one GitHub Actions workflow.
The generator inspects only committed repository material and explicit runtime
metadata passed through command arguments/environment names. It never reads
secret values or calls external systems.

The canonical runtime contract is one Node-compatible ESM module under
`scripts/control-evidence/`; Bun executes the same module. There is no second
TypeScript validator. `CONTROL_EVIDENCE_GENERATED_AT` and
`CONTROL_EVIDENCE_COMMIT` provide deterministic overrides; otherwise the
generator uses current ISO time and `git rev-parse HEAD`. `commit` is always the
tested checkout. Optional event, head and base identities live under
`sourceContext`, so pull-request synthetic merge commits are never confused
with their head.

The workflow runs on pull requests, pushes to `main` and manual dispatch. It uses
read-only contents permission, generates and validates the manifest, writes a
human-readable summary, and uploads the JSON as a retained artifact. It does not
gate unrelated product behavior in the first slice; its own validation failure
does fail the evidence job.

Workflow files inspected from the checkout have standing `configured`, never
`observed_pass`. Observed outcomes require a later imported run receipt. Output
is written to `test-results/control-evidence/atlas-control-evidence.json` and
uploaded as `atlas-control-evidence-${{ github.run_id }}` for 90 days.

## Later phases

1. Add repository-owned producers to Hero, Swarm and Skills Foundry.
2. Add signed or hash-pinned handoff envelopes and an Atlas aggregator.
3. Add local WSL/npm/Bun evidence import using the same contract.
4. Add bounded DNS/Lovable/Azure observations only when their exact owners and
   non-secret interfaces are verified.
5. Map policies and manual attestations without automating their approval.

Each phase is a separate reviewable plan and pull request. MTP activation remains
outside this programme.

## Security and privacy boundaries

- GitHub workflows use `contents: read`; artifact upload receives no repository
  write authority.
- Environment collection uses allowlisted names and never serialises values.
- Paths must be relative, normalised and free of traversal or NUL characters.
- URLs are evidence locators only; the Phase 1 generator performs no network
  fetches.
- Locators are repository-relative paths or HTTPS URLs without userinfo;
  control characters, non-HTTPS network schemes and unsafe relative paths are
  rejected.
- Unknown schema keys are rejected to prevent accidental claim expansion.
- Generated timestamps may vary; all other output ordering is deterministic.
- Canonical output recursively sorts object keys, sorts ID/path collections,
  serialises UTF-8 JSON with two-space indentation and ends with one newline.
- Time-sensitive observations require `expiresAt`; configured repository facts
  use `expiresAt: null`. Expired evidence is retained with standing `expired`
  and a typed gap rather than silently refreshed.
- GitHub summaries escape repository-derived text and never dump complete
  manifests or arbitrary error payloads.
- Manifest validation fails closed on duplicate IDs, unknown categories,
  unrecognised standings, malformed digests and compliance/certification claims.

## Success criteria

- One command generates a valid Atlas manifest under Node/npm and Bun-compatible
  JavaScript.
- Re-running against the same commit and fixed timestamp produces byte-identical
  JSON.
- Adversarial fixtures prove secret values, false compliance claims, silent
  skips, duplicate IDs and unsafe paths are refused.
- GitHub Actions uploads the validated manifest and summary using read-only
  repository permissions.
- The artifact states what is missing and never states that Atlas or Endless
  Technologies is SOC 2 certified or compliant.

## Rollback

Remove the new workflow, scripts, contract module, tests and package scripts.
No database, deployment, DNS, secret, repository setting or external runtime
state is mutated by Phase 1.
