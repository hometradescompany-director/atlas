# Federated Control Evidence Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Atlas's deterministic, repository-local `AtlasControlEvidence/v0.1` producer, validator and read-only GitHub Actions artifact.

**Architecture:** One Node-compatible ESM contract is the source of truth for validation and canonical JSON; Bun executes the same modules. A repository-local generator scans committed Atlas configuration, combines it with a closed declarative control profile, emits typed gaps, and never queries external systems or reads secret values.

**Tech Stack:** Node.js ESM, Bun-compatible JavaScript, Vitest, GitHub Actions, SHA-256 via `node:crypto`.

**Spec:** `docs/superpowers/specs/2026-12-21-federated-control-evidence-design.md`

## Global Constraints

- Wire schema is exactly `AtlasControlEvidence/v0.1`.
- Atlas-owned control IDs use `atlas.tsc.*` and are not represented as official AICPA identifiers.
- Generated assertions always set certification, auditor opinion and management attestation claims to `false`.
- No network calls, secret-value reads, external mutations, DNS changes, deployments, Azure provisioning or MTP activation.
- Runtime modules are Node-compatible `.mjs`; Bun invokes the same files.
- Repository paths are normalised relative paths; network locators are HTTPS without userinfo.
- Output is recursively key-sorted, collection-sorted, two-space UTF-8 JSON with one trailing newline.
- Workflow permissions remain `contents: read`; retention is 90 days.

## Review Focus

- Pull-request synthetic merge SHA versus head/base SHA: record the tested checkout separately and preserve optional source context.
- Workflow files that exist but have never completed: report `configured`, never `observed_pass`.
- Environment variables containing secrets: accept only explicit non-secret identity inputs and never enumerate or serialise values.
- Expired observations: preserve the evidence as `expired` and emit a typed gap rather than refreshing or dropping it.
- Repository-derived summary text: escape it and never print complete manifests or arbitrary exception payloads.

---

### Task 1: Canonical v0.1 contract and validator

**Files:**
- Create: `scripts/control-evidence/contract.mjs`
- Test: `scripts/control-evidence/contract.test.ts`

**Interfaces:**
- Produces: `CONTROL_EVIDENCE_SCHEMA`, closed enum constants, `validateControlEvidence(input: unknown): { valid: boolean; errors: readonly { code: string; path: string; message: string }[] }`, `canonicalControlEvidence(input: unknown): string`, and `sha256Text(text: string): string`.

- [ ] **Step 1: Write failing contract tests**

Cover one valid minimal manifest and refusals for an unknown key, non-`atlas.tsc.*` control ID, unknown enum member, duplicate IDs, unsafe path, HTTP/userinfo URL, malformed digest, a true compliance assertion, an expired observation without an `expired_evidence` gap, and nondeterministic input ordering.

- [ ] **Step 2: Verify RED**

Run: `npx vitest run scripts/control-evidence/contract.test.ts`  
Expected: FAIL because `contract.mjs` does not exist.

- [ ] **Step 3: Implement the contract**

Pin category values `security`, `availability`, `confidentiality`, `processing_integrity`, `privacy`; standings from the spec; evidence types `workflow_configuration`, `test_result`, `security_scan`, `migration_check`, `provenance_record`, `environment_capability`, `external_observation`, `manual_attestation`; gap reasons `missing_evidence`, `skipped_check`, `inaccessible_source`, `expired_evidence`, `manual_attestation_required`, `paused_integration`, `unverified_external_owner`; owner classes `repository`, `platform`, `operator`, `management`, `auditor`, `external_provider`; trigger classes `pull_request`, `push_main`, `workflow_dispatch`, `schedule`, `unknown`; collection methods `repository_scan`, `generated_test`, `imported_receipt`, `manual_reference`.

- [ ] **Step 4: Verify GREEN**

Run: `npx vitest run scripts/control-evidence/contract.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

Commit only the contract and its tests with message `feat(control-evidence): define v0.1 contract`.

### Task 2: Atlas profile and deterministic repository generator

**Files:**
- Create: `control-evidence/atlas-profile.v0.1.json`
- Create: `scripts/control-evidence/generate.mjs`
- Test: `scripts/control-evidence/generate.test.ts`

**Interfaces:**
- Consumes: Task 1 `validateControlEvidence`, `canonicalControlEvidence`, `sha256Text`.
- Produces: `generateAtlasControlEvidence({ root, repository, commit, generatedAt, sourceContext? }): Promise<object>` and CLI output at `test-results/control-evidence/atlas-control-evidence.json`.

- [ ] **Step 1: Write failing generator tests**

Use temporary fixture repositories to prove stable output for a fixed timestamp/commit; sorted workflow inventory; pull-request checkout/head/base separation; configured-only workflow standing; SHA-256 evidence digests; paused MTP gap; missing WSL/external evidence gaps; expired observation behavior; no environment enumeration; and refusal of traversal/symlink escape.

- [ ] **Step 2: Verify RED**

Run: `npx vitest run scripts/control-evidence/generate.test.ts`  
Expected: FAIL because the generator does not exist.

- [ ] **Step 3: Add the Atlas profile**

Declare the bounded internal control mappings for existing full-suite, security, migrations, provenance/cohesion and workflow configuration evidence. Include explicit manual-attestation and paused-MTP gaps. Do not include claims about live Azure, DNS, Lovable or WSL state without an imported receipt.

- [ ] **Step 4: Implement the generator**

Scan `.github/workflows/*.yml`, the allowlisted profile paths and explicit source-context inputs. Hash local evidence bytes, validate the completed object, write canonical JSON atomically, and return the object. Do not fetch URLs, inspect arbitrary environment keys or follow paths outside `root`.

- [ ] **Step 5: Verify GREEN**

Run: `npx vitest run scripts/control-evidence/generate.test.ts scripts/control-evidence/contract.test.ts`  
Expected: PASS.

- [ ] **Step 6: Commit**

Commit the profile, generator and tests with message `feat(control-evidence): generate Atlas manifest`.

### Task 3: CLI validation and repository scripts

**Files:**
- Create: `scripts/control-evidence/validate.mjs`
- Test: `scripts/control-evidence/cli.test.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: Task 1 validator/canonicaliser and Task 2 generator CLI.
- Produces: package scripts `control-evidence:generate`, `control-evidence:validate`, `test:control-evidence`; validator exit code `0` for valid input and `1` with bounded code/path diagnostics for invalid input.

- [ ] **Step 1: Write failing CLI tests**

Spawn Node against valid and invalid fixture manifests. Assert deterministic file bytes, bounded diagnostics without full manifest/error dumps, correct exit codes, and rejection of a fixture containing a sentinel secret value in an unknown field.

- [ ] **Step 2: Verify RED**

Run: `npx vitest run scripts/control-evidence/cli.test.ts`  
Expected: FAIL because the validator CLI and package scripts do not exist.

- [ ] **Step 3: Implement CLI and scripts**

Add Node commands for generation and validation plus a Vitest command covering all control-evidence tests. Accept only `CONTROL_EVIDENCE_GENERATED_AT`, `CONTROL_EVIDENCE_COMMIT`, `GITHUB_REPOSITORY`, `GITHUB_EVENT_NAME`, `GITHUB_HEAD_SHA` and `GITHUB_BASE_SHA` as named metadata inputs; never serialise their values except the documented identity fields.

- [ ] **Step 4: Verify Node and Bun-compatible paths**

Run: `npm run test:control-evidence && npm run control-evidence:generate && npm run control-evidence:validate`  
Expected: all commands exit `0`; generated manifest validates. If Bun is available, run the same three package scripts with Bun and require byte-identical output for fixed inputs.

- [ ] **Step 5: Commit**

Commit the CLI, tests and package scripts with message `feat(control-evidence): add evidence CLI`.

### Task 4: Read-only retained evidence workflow and handoff

**Files:**
- Create: `.github/workflows/control-evidence.yml`
- Create: `docs/evidence/control-evidence-phase-1-receipt-2026-12-21.md`

**Interfaces:**
- Consumes: Task 3 package scripts and output path.
- Produces: workflow artifact `atlas-control-evidence-${{ github.run_id }}` containing the validated JSON; escaped step summary; 90-day retention.

- [ ] **Step 1: Add a workflow-structure test to `scripts/control-evidence/cli.test.ts`**

Assert pull-request, main-push and manual triggers; `contents: read`; locked install; generate then validate order; upload only after validation; exact artifact path/name expression; and 90-day retention. Assert no write permission, secrets, external calls or scheduled trigger.

- [ ] **Step 2: Verify RED**

Run: `npx vitest run scripts/control-evidence/cli.test.ts`  
Expected: FAIL because the workflow does not exist.

- [ ] **Step 3: Implement the workflow**

Use checkout and the repository's Bun setup/locked install pattern. Generate with exact GitHub checkout/event/head/base metadata, validate, write a bounded escaped summary of counts/typed gaps, then upload only the JSON artifact.

- [ ] **Step 4: Write the phase receipt**

Record the base/head SHA, files, commands, local outcomes, known evidence gaps, rollback and the fact that no certification, deployment, DNS/MTP/Azure/Lovable mutation or external observation occurred.

- [ ] **Step 5: Run repository verification**

Run: `npm run test:control-evidence`, `npm run typecheck -- --pretty false`, `npm run control-evidence:generate`, `npm run control-evidence:validate`, `git diff --check`.  
Expected: all exit `0`.

- [ ] **Step 6: Commit**

Commit the workflow, test and receipt with message `ci(control-evidence): retain validated manifest`.

- [ ] **Step 7: Open the Phase 1 pull request**

Open against the exact refreshed `main`; include local evidence, boundaries and rollback. Keep it draft until hosted checks, including the new control-evidence workflow, complete successfully.
