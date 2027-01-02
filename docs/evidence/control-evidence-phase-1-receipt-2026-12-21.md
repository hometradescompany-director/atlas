# Federated control evidence Phase 1 receipt

Date: 21 December 2026
Repository: `hometradescompany-director/atlas`
Branch base: `381ca888209d5b8e9bd253d25351e043e3cdddde`
Implementation branch: `feat/federated-control-evidence-v0-1`

## Scope

Phase 1 defines `AtlasControlEvidence/v0.1`, a deterministic Atlas-local
producer and validator, a bounded internal control profile, CLI entry points and
a read-only retained-evidence workflow. The manifest records configured
repository evidence and typed gaps. It does not claim an observed workflow pass
without an imported run receipt.

## Changed surfaces

- `scripts/control-evidence/contract.mjs` and focused contract tests;
- `control-evidence/atlas-profile.v0.1.json`;
- deterministic generator and generator tests;
- bounded validator CLI, package scripts and CLI tests;
- `.github/workflows/control-evidence.yml`;
- the Vitest include required to keep this evidence suite in normal CI.

## Local evidence

- Contract RED: missing `contract.mjs`; GREEN: 12/12 tests.
- Generator RED: missing `generate.mjs`; GREEN: 17/17 combined contract and
  generator tests.
- CLI RED: missing validator/scripts; GREEN: 20/20 control-evidence tests.
- Workflow RED: missing workflow file; GREEN: 26/26 control-evidence tests,
  including the bounded workflow contract.
- Final review hardening binds scanned paths to the checked-out commit, rejects
  unsupported standing promotion, binds expiry gaps to affected controls,
  validates strict instants and hashes evidence bytes without text conversion.
- `npm run typecheck -- --pretty false`: passed.
- Fixed-input generation, canonical validation and `git diff --check`: passed.
- Hosted GitHub Actions and Bun execution remain the pull-request gate at the
  exact pushed head.
- The unmodified full-suite baseline passed 4,040 tests and failed three
  cloud-provider timing assertions under parallel contention. The same
  performance file passed 4/4 in isolation. No unrelated cloud code was changed.

## Known gaps retained by the generated manifest

- privacy management attestation;
- independent auditor procedures and opinion;
- the explicitly paused MTP integration;
- a current repository-owned WSL receipt;
- verified owner/interfaces for later DNS, Lovable and Azure observations.

## Authority and claim boundary

No certification, compliance status, auditor opinion or management attestation
is generated. No deployment, DNS change, MTP activation, Azure provisioning,
Lovable mutation, secret read, external fetch, database change or external
observation occurred in this phase.

## Rollback

Revert the Phase 1 commits or remove the new workflow, profile, scripts, tests,
package scripts and documentation. This phase creates no external runtime state
that requires rollback.
